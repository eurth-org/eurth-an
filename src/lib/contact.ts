// Contact form: validation, anti-spam checks and delivery to Discourse.
// Each message becomes a topic in the private AN tasks category on eurth.org, tagged "an-received"
// and unassigned, so it shows up as a card in the Received column of the Assembled Nations board.

export const TOPICS = ['General question', 'Statistics and data', 'Press', 'Membership'] as const;
export const MAX_WORDS = 300;
const MAX_CHARS = 4000;
const MIN_SECONDS = 3; // a human needs at least this long to fill the form

export interface ContactInput {
  name: string;
  email: string;
  topic: string;
  message: string;
}

export interface ContactConfig {
  baseUrl: string;
  apiKey?: string;
  apiUsername: string;
  categoryId?: string;
  tag: string;
}

export const countWords = (s: string) => (s.trim().match(/\S+/g) ?? []).length;

/** Read and check the posted form. Returns the clean values, or a message for the sender. */
export function parseContactForm(form: FormData, now = Date.now()):
  | { ok: true; value: ContactInput; spam: boolean }
  | { ok: false; error: string; value: ContactInput } {
  const get = (k: string) => String(form.get(k) ?? '').trim();
  const value: ContactInput = {
    name: get('name').slice(0, 100),
    email: get('email').slice(0, 200),
    topic: get('topic'),
    message: get('message').slice(0, MAX_CHARS + 1),
  };

  // Spam traps: a hidden field people never fill, and a minimum time on the page.
  const started = Number(get('t'));
  const spam = get('website') !== '' || !Number.isFinite(started) || now - started < MIN_SECONDS * 1000;

  if (!value.name) return { ok: false, error: 'Please enter your name or nation.', value };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) return { ok: false, error: 'Please enter a valid email address.', value };
  if (!(TOPICS as readonly string[]).includes(value.topic)) return { ok: false, error: 'Please choose a topic.', value };
  if (!value.message) return { ok: false, error: 'Please write a message.', value };
  if (countWords(value.message) > MAX_WORDS || value.message.length > MAX_CHARS) {
    return { ok: false, error: `Your message is too long. Shorten it to ${MAX_WORDS} words or fewer.`, value };
  }
  return { ok: true, value, spam };
}

/** Escape Markdown so a message cannot mention people, embed images or inject HTML. */
export function md(s: string) {
  return s
    .replace(/[\\`*_{}[\]()#+!|<>~]/g, (c) => `\\${c}`)
    // A mention starts with @ after a space or at the start; break those, keep email addresses intact.
    .replace(/(^|\s)@/g, '$1@​');
}

export function utcStamp(d: Date) {
  return d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
}

export function buildTopic(v: ContactInput, now = new Date()) {
  const title = `Contact form: ${v.topic} from ${v.name}`.slice(0, 200) + ` (${utcStamp(now)})`;
  const quoted = v.message
    .split(/\r?\n/)
    .map((line) => `> ${md(line)}`)
    .join('\n');
  const raw = [
    `**From:** ${md(v.name)}`,
    `**Email:** ${md(v.email)}`,
    `**Topic:** ${md(v.topic)}`,
    `**Sent:** ${utcStamp(now)} via the contact form on an.eurth.org`,
    '',
    quoted,
    '',
    '---',
    'Created automatically by an.eurth.org. The sender cannot see this topic: reply to them by email.',
  ].join('\n');
  return { title, raw };
}

export class ContactNotConfigured extends Error {}

/** Create the staff task for a contact message on Discourse. Throws on any failure. */
export const postToDiscourse = (v: ContactInput, cfg: ContactConfig) => postTopic(buildTopic(v), cfg);

/** Create a topic in the AN tasks category (a card in the Received column of the AN board). Throws on any failure. */
export async function postTopic({ title, raw }: { title: string; raw: string }, cfg: ContactConfig) {
  if (!cfg.apiKey || !cfg.categoryId) {
    throw new ContactNotConfigured('DISCOURSE_API_KEY or DISCOURSE_CONTACT_CATEGORY_ID is not set');
  }
  const res = await fetch(`${cfg.baseUrl.replace(/\/$/, '')}/posts.json`, {
    method: 'POST',
    headers: {
      'Api-Key': cfg.apiKey,
      'Api-Username': cfg.apiUsername,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      title,
      raw,
      category: Number(cfg.categoryId),
      tags: [cfg.tag],
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Discourse answered ${res.status}: ${body.slice(0, 500)}`);
  }
  return (await res.json()) as { topic_id: number; topic_slug: string };
}
