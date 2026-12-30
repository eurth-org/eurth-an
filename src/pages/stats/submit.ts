// POST /stats/submit: changes to a country profile, sent from the editor on /stats after the sender has reviewed them.
// Only for people logged in with their eurth.org account. The changes are worked out again here against the live
// values and stored as a pending submission (ANSO/SUB/<year>/<nnnn>), with a card on the AN board on eurth.org.
// Nothing goes live until two staff members have checked it (src/lib/review.ts).
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { currentUser } from '../../lib/auth';
import { getNationsWithContext, getOpenRequests, getRegistry, toConfirm } from '../../lib/stats';
import { calcChanges, confirmations, diff, editableFields, shown, type Change } from '../../lib/profile';
import { createCard, md, moveCard, quote, utcStamp } from '../../lib/discourse';
import { getSubmission, type Payload } from '../../lib/review';

export const prerender = false;

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

function card(o: { nation: string; review: string; ref: string; username: string; source: string; changes: Change[]; calc: Change[] }, now: Date) {
  const cell = (c: Change, v: Change['from']) => md(shown(c.field, v) ?? 'No data');
  const changed = o.changes.filter((c) => !c.confirmed).length;
  const confirmed = o.changes.length - changed;
  const what = [changed && `${changed} ${changed === 1 ? 'change' : 'changes'}`, confirmed && `${confirmed} confirmed`].filter(Boolean).join(', ');
  return {
    title: `Figures for ${o.nation}: ${what} from ${o.username}`.slice(0, 200) + ` (${o.ref})`,
    raw: [
      `**Decide on an.eurth.org:** ${o.review}`,
      '',
      `**Submission:** ${o.ref}`,
      `**Nation:** ${md(o.nation)}`,
      `**From:** ${md(o.username)}`,
      `**Sent:** ${utcStamp(now)} from the country profile on an.eurth.org`,
      '',
      '| Field | Current value | Proposed value |',
      '| --- | --- | --- |',
      ...o.changes.map((c) => `| ${md(c.field.label)} | ${cell(c, c.from)} | ${c.confirmed ? 'Confirmed as correct' : `${cell(c, c.to)}${c.to == null ? ' (remove)' : ''}`} |`),
      '',
      ...(o.calc.length
        ? [
            'Calculated values that follow (they change by themselves once the figures above are approved):',
            '',
            '| Field | Current value | After approval |',
            '| --- | --- | --- |',
            ...o.calc.map((c) => `| ${md(c.field.label)} | ${cell(c, c.from)} | ${cell(c, c.to)} |`),
            '',
          ]
        : []),
      '**Source and notes**',
      quote(o.source),
      '',
      '---',
      'Created automatically by an.eurth.org. One staff member recommends the figures, a second approves them, both on the page linked above. The site then moves this card. Moving it by hand approves nothing.',
      'If the sender corrects the figures later, the page above shows the new ones; this post does not change.',
    ].join('\n'),
  };
}

export const POST: APIRoute = async ({ request, url }) => {
  // The session cookie is SameSite=Lax; this also refuses scripts on other eurth.org sites.
  if (request.headers.get('origin') !== url.origin) return json(403, { error: 'This submission did not come from an.eurth.org.' });
  const me = await currentUser(request, env);
  if (!me) return json(401, { error: 'Log in with your eurth.org account to send figures.' });
  const { success } = await env.CONTACT_LIMITER.limit({ key: `profile:${me.id}` });
  if (!success) return json(429, { error: 'You have sent several submissions in a short time. Please wait a minute and try again.' });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json(400, { error: 'The submission could not be read.' });
  }
  const source = String(body.source ?? '').trim().slice(0, 2000);
  if (!source) return json(400, { error: 'Please say where the figures come from.' });

  // Sending a returned submission again: same reference, same card.
  const old = Number.isInteger(body.replaces) ? (await getSubmission(env.DB, body.replaces as number))?.submission : undefined;
  if (body.replaces != null && (!old || old.submitter_id !== me.id || old.status !== 'returned' || old.nation_id !== body.nation)) {
    return json(409, { error: 'This submission can no longer be changed. Send your figures as a new submission.' });
  }

  const reg = await getRegistry(env.DB);
  const { nations, ctx } = await getNationsWithContext(env.DB);
  const nation = nations.find((n) => n.id === body.nation);
  if (!nation) return json(400, { error: 'This nation is not a reporting Member State.' });
  const fields = editableFields(reg);
  const values = { c: nation.capital, f: nation.facts };
  const draft = body.changes && typeof body.changes === 'object' ? (body.changes as Record<string, unknown>) : {};
  const typed = Object.fromEntries(
    Object.entries(draft)
      .filter(([k, v]) => fields.some((f) => f.id === k) && typeof v === 'string')
      .map(([k, v]) => [k, (v as string).slice(0, 400)]),
  );
  const { changes: edited, errors } = diff(fields, values, typed);
  const bad = Object.keys(errors);
  if (bad.length) return json(400, { error: `Please check ${bad.length === 1 ? 'one field' : `${bad.length} fields`}.`, errors });
  const ticked = Array.isArray(body.confirm) ? body.confirm.map(String) : [];
  const changes = [...edited, ...confirmations(fields, values, ticked, toConfirm(await getOpenRequests(env.DB), nation.id), edited)];
  if (!changes.length) return json(400, { error: 'Nothing has changed. Edit at least one field.' });

  const now = new Date();
  const at = now.toISOString();
  const payload = JSON.stringify(Object.fromEntries(changes.map((c) => [c.field.id, { from: c.from, to: c.to }])) as Payload);
  let id: number;
  let ref: string;
  if (old) {
    ({ id, ref } = old);
    const [updated] = await env.DB.batch([
      env.DB.prepare(
        `UPDATE submissions SET payload = ?, source = ?, submitted_by = ?, submitted_at = ?, status = 'pending', note = NULL,
         recommended_by = NULL, recommended_by_id = NULL, recommended_at = NULL, reviewer = NULL, reviewer_id = NULL, reviewed_at = NULL
         WHERE id = ? AND submitter_id = ? AND status = 'returned'`,
      ).bind(payload, source, me.username, at, id, me.id),
      env.DB.prepare(
        `INSERT INTO submission_events (submission_id, at, actor, actor_id, action)
         SELECT ?, ?, ?, ?, 'resubmitted' WHERE EXISTS (SELECT 1 FROM submissions WHERE id = ? AND submitted_at = ? AND status = 'pending')`,
      ).bind(id, at, me.username, me.id, id, at),
    ]);
    if (updated.meta.changes !== 1) return json(409, { error: 'This submission can no longer be changed. Send your figures as a new submission.' });
  } else {
    const prefix = `ANSO/SUB/${now.getUTCFullYear()}/`;
    const row = await env.DB.prepare(
      `INSERT INTO submissions (ref, nation_id, payload, source, submitted_by, submitter_id, submitted_at, status)
       SELECT ?1 || printf('%04d', COALESCE(MAX(CAST(substr(ref, ?2) AS INTEGER)), 0) + 1), ?3, ?4, ?5, ?6, ?7, ?8, 'pending'
       FROM submissions WHERE ref LIKE ?1 || '%' RETURNING id, ref`,
    )
      .bind(prefix, prefix.length + 1, nation.id, payload, source, me.username, me.id, at)
      .first<{ id: number; ref: string }>();
    if (!row) return json(500, { error: 'Your submission could not be stored. Please try again later.' });
    ({ id, ref } = row);
    await env.DB.prepare(`INSERT INTO submission_events (submission_id, at, actor, actor_id, action) VALUES (?, ?, ?, ?, 'submitted')`)
      .bind(id, at, me.username, me.id)
      .run();
  }

  // The submission is safe in D1 and in the review queue. Without its card, staff still see it there.
  try {
    if (old?.topic_id) await moveCard(env, old.topic_id, 'pending');
    else {
      const calc = calcChanges(reg, values, typed, ctx);
      const topic = await createCard(env, card({ nation: nation.name, review: `${url.origin}/submissions/${id}`, ref, username: me.username, source, changes, calc }, now));
      await env.DB.prepare('UPDATE submissions SET topic_id = ? WHERE id = ?').bind(topic.topic_id, id).run();
    }
  } catch (e) {
    console.error(`card for ${ref}:`, e instanceof Error ? e.message : e);
  }
  return json(200, { ok: true, id, ref });
};
