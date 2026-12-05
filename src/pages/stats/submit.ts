// POST /stats/submit: changes to a country profile, sent from the editor on /stats after the sender has reviewed them.
// The changes are worked out again here against the live values, stored as a pending submission
// (ANSO/SUB/<year>/<nnnn>) and posted to the AN tasks category on eurth.org, where staff review them on the AN board.
// Nothing goes live until staff approve it.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getNationsWithContext, getRegistry } from '../../lib/stats';
import { calcChanges, diff, editableFields, shown, type Change } from '../../lib/profile';
import { md, postTopic, utcStamp, ContactNotConfigured } from '../../lib/contact';

export const prerender = false;

const MIN_SECONDS = 3;
const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

function topicBody(o: { nation: string; url: string; ref: string; name: string; email: string; source: string; changes: Change[]; calc: Change[] }, now: Date) {
  const cell = (c: Change, v: Change['from']) => md(shown(c.field, v) ?? 'No data');
  return {
    title: `Figures for ${o.nation}: ${o.changes.length} ${o.changes.length === 1 ? 'change' : 'changes'} from ${o.name}`.slice(0, 200) + ` (${o.ref})`,
    raw: [
      `**Submission:** ${o.ref}`,
      `**Nation:** ${md(o.nation)} (${o.url})`,
      `**From:** ${md(o.name)}`,
      `**Email:** ${md(o.email)}`,
      `**Sent:** ${utcStamp(now)} from the country profile on an.eurth.org. The sender reviewed and confirmed these changes.`,
      '',
      '| Field | Current value | Proposed value |',
      '| --- | --- | --- |',
      ...o.changes.map((c) => `| ${md(c.field.label)} | ${cell(c, c.from)} | ${cell(c, c.to)}${c.to == null ? ' (remove)' : ''} |`),
      '',
      ...(o.calc.length
        ? [
            'Calculated values that follow (ANSO works these out; they change by themselves once the figures above are approved):',
            '',
            '| Field | Current value | After approval |',
            '| --- | --- | --- |',
            ...o.calc.map((c) => `| ${md(c.field.label)} | ${cell(c, c.from)} | ${cell(c, c.to)} |`),
            '',
          ]
        : []),
      '**Source and notes**',
      ...o.source.split(/\r?\n/).map((l) => `> ${md(l)}`),
      '',
      '---',
      'Created automatically by an.eurth.org. Nothing is live yet: approve the figures in the ANSO master table, then move this card.',
      'The sender cannot see this topic: reply to them by email.',
    ].join('\n'),
  };
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = request.headers.get('cf-connecting-ip') ?? clientAddress ?? 'unknown';
  const { success } = await env.CONTACT_LIMITER.limit({ key: `profile:${ip}` });
  if (!success) return json(429, { error: 'You have sent several submissions in a short time. Please wait a minute and try again.' });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json(400, { error: 'The submission could not be read.' });
  }
  const str = (k: string, max: number) => String(body[k] ?? '').trim().slice(0, max);
  const name = str('name', 100);
  const email = str('email', 200);
  const source = str('source', 2000);
  const nationId = str('nation', 80);
  const draft = body.changes && typeof body.changes === 'object' ? (body.changes as Record<string, unknown>) : {};

  // Spam traps: a hidden field people never fill, and a minimum time in the editor. Answer as if it worked.
  const started = Number(body.t);
  if (str('website', 200) || !Number.isFinite(started) || Date.now() - started < MIN_SECONDS * 1000) return json(200, { ok: true, ref: null });

  if (!name) return json(400, { error: 'Please enter your name or nation.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: 'Please enter a valid email address.' });
  if (!source) return json(400, { error: 'Please say where the figures come from.' });

  const reg = await getRegistry(env.DB);
  const { nations, ctx } = await getNationsWithContext(env.DB);
  const nation = nations.find((n) => n.id === nationId);
  if (!nation) return json(400, { error: 'This nation is not a reporting Member State.' });
  const fields = editableFields(reg);
  const typed = Object.fromEntries(
    Object.entries(draft)
      .filter(([k, v]) => fields.some((f) => f.id === k) && typeof v === 'string')
      .map(([k, v]) => [k, (v as string).slice(0, 400)]),
  );
  const { changes, errors } = diff(fields, { c: nation.capital, f: nation.facts }, typed);
  const bad = Object.keys(errors);
  if (bad.length) return json(400, { error: `Please check ${bad.length === 1 ? 'one field' : `${bad.length} fields`}.`, errors });
  if (!changes.length) return json(400, { error: 'Nothing has changed. Edit at least one field.' });

  const now = new Date();
  const year = now.getUTCFullYear();
  const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM submissions WHERE ref LIKE ?').bind(`ANSO/SUB/${year}/%`).first<number>('n');
  const ref = `ANSO/SUB/${year}/${String((count ?? 0) + 1).padStart(4, '0')}`;
  const payload = Object.fromEntries(changes.map((c) => [c.field.id, { from: c.from, to: c.to }]));
  const row = await env.DB.prepare(
    `INSERT INTO submissions (ref, nation_id, payload, source, submitted_by, submitted_at, status) VALUES (?, ?, ?, ?, ?, ?, 'pending') RETURNING id`,
  )
    .bind(ref, nation.id, JSON.stringify(payload), source, name, now.toISOString())
    .first<number>('id');

  try {
    const url = `${new URL(request.url).origin}/stats?nation=${encodeURIComponent(nation.id)}#an-profile`;
    const calc = calcChanges(reg, { c: nation.capital, f: nation.facts }, typed, ctx);
    const topic = await postTopic(topicBody({ nation: nation.name, url, ref, name, email, source, changes, calc }, now), {
      baseUrl: env.DISCOURSE_URL,
      apiKey: env.DISCOURSE_API_KEY,
      apiUsername: env.DISCOURSE_API_USERNAME,
      categoryId: env.DISCOURSE_CONTACT_CATEGORY_ID,
      tag: env.DISCOURSE_CONTACT_TAG,
    });
    await env.DB.prepare('UPDATE submissions SET topic_id = ? WHERE id = ?').bind(topic.topic_id, row).run();
    return json(200, { ok: true, ref });
  } catch (e) {
    // Staff would never see it: take the submission back out and tell the sender.
    await env.DB.prepare('DELETE FROM submissions WHERE id = ?').bind(row).run();
    console.error('profile submission:', e instanceof Error ? e.message : e);
    return e instanceof ContactNotConfigured
      ? json(503, { error: 'ANSO cannot receive submissions here yet. Please post your figures on the eurth.org forum instead.' })
      : json(502, { error: 'Your submission could not be delivered. Please try again later, or post on the eurth.org forum.' });
  }
};
