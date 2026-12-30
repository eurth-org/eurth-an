// Everything the site sends to the forum (eurth.org), as user `system`: cards on the AN board, moving those cards,
// and private messages to members. Needs the secret DISCOURSE_API_KEY with the scopes topics → write and → update.

export class ForumNotConfigured extends Error {}

const base = (env: Cloudflare.Env) => env.DISCOURSE_URL.replace(/\/$/, '');

async function call(env: Cloudflare.Env, method: 'POST' | 'PUT', path: string, body: object) {
  if (!env.DISCOURSE_API_KEY) throw new ForumNotConfigured('DISCOURSE_API_KEY is not set');
  const res = await fetch(`${base(env)}${path}`, {
    method,
    headers: {
      'Api-Key': env.DISCOURSE_API_KEY,
      'Api-Username': env.DISCOURSE_API_USERNAME,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Discourse answered ${res.status} to ${method} ${path}: ${(await res.text()).slice(0, 300)}`);
  return res;
}

/** Create a card: a topic in the private AN tasks category, in the Received column of the AN board unless `tag` says so. */
export async function createCard(env: Cloudflare.Env, { title, raw, tag }: { title: string; raw: string; tag?: string }) {
  if (!env.DISCOURSE_CONTACT_CATEGORY_ID) throw new ForumNotConfigured('DISCOURSE_CONTACT_CATEGORY_ID is not set');
  const res = await call(env, 'POST', '/posts.json', {
    title,
    raw,
    category: Number(env.DISCOURSE_CONTACT_CATEGORY_ID),
    tags: [tag ?? env.DISCOURSE_CONTACT_TAG],
  });
  return (await res.json()) as { topic_id: number; topic_slug: string };
}

/** Columns of the AN board that the site moves a submission's card to. The last two close the topic. */
export const COLUMN = {
  pending: 'an-received',
  recommended: 'an-clearance',
  returned: 'an-awaiting-reply',
  approved: 'an-completed',
  rejected: 'an-declined',
} as const;

/** Put a card in the column of this tag, and close its topic if nothing is left to do. */
export async function tagCard(env: Cloudflare.Env, topicId: number, tag: string, close = false) {
  await call(env, 'PUT', `/t/-/${topicId}.json`, { tags: [tag] });
  if (close) await call(env, 'PUT', `/t/${topicId}/status.json`, { status: 'closed', enabled: 'true' });
}
export const moveCard = (env: Cloudflare.Env, topicId: number, status: keyof typeof COLUMN) =>
  tagCard(env, topicId, COLUMN[status], status === 'approved' || status === 'rejected');

/**
 * The exact spelling of a eurth.org username. null: no such account. When the forum does not answer, or hides the
 * profile, the name comes back as typed: that must not stop staff.
 */
export async function findUsername(env: Cloudflare.Env, name: string): Promise<string | null> {
  try {
    const res = await fetch(`${base(env)}/u/${encodeURIComponent(name)}.json`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(5000) });
    if (res.status === 404) return null;
    if (!res.ok) return name;
    return ((await res.json()) as { user?: { username?: string } }).user?.username ?? name;
  } catch {
    return name;
  }
}

export const sendMessage = (env: Cloudflare.Env, username: string, { title, raw }: { title: string; raw: string }) =>
  call(env, 'POST', '/posts.json', { title, raw, target_recipients: username, archetype: 'private_message' });

/** Escape Markdown so a text cannot mention people, embed images or inject HTML. */
export function md(s: string) {
  return s
    .replace(/[\\`*_{}[\]()#+!|<>~]/g, (c) => `\\${c}`)
    // A mention starts with @ after a space or at the start; break those, keep email addresses intact.
    .replace(/(^|\s)@/g, '$1@\u200b');
}
export const quote = (s: string) => s.split(/\r?\n/).map((l) => `> ${md(l)}`).join('\n');
export const utcStamp = (d: Date) => d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
