// Managing nations (HANDOFF.md §6): add a nation, remove it, make it an NPC, bring it back, change its focal point.
//   proposed → (a second staff member) → approved, the nation changes at once; or declined with a reason
// Nobody approves the version they wrote, or a change to their own nation. Removing a nation and making it an NPC
// need an administrator, as the forum rules ask (https://eurth.org/t/18475). A nation is never deleted: only its status
// changes, so its figures and history stay and every change can be undone.
import type { User } from './auth';
import { isFreshStaff } from './auth';
import { createCard, findUsername, md, quote, tagCard, utcStamp } from './discourse';
import type { IconName } from './icons';
import { announce } from './notify';
import { parseField } from './profile';
import { isListed, listOpenFor } from './review';

export type NationStatus = 'member' | 'npc' | 'unverified' | 'former';
export type ChangeKind = 'add' | 'remove' | 'npc' | 'restore' | 'focal';
export type ChangeStatus = 'proposed' | 'approved' | 'declined';
type BadgeLook = { label: string; icon: IconName; variant: 'solid' | 'muted' | 'tag' | 'alert' };

export const NATION_STATUS: Record<NationStatus, BadgeLook> = {
  member: { label: 'Member State', icon: 'flag', variant: 'solid' },
  npc: { label: 'NPC', icon: 'people-group', variant: 'tag' },
  former: { label: 'Former', icon: 'door-open', variant: 'muted' },
  unverified: { label: 'Unverified', icon: 'circle-question', variant: 'alert' },
};
export const CHANGE_STATUS: Record<ChangeStatus, BadgeLook> = {
  proposed: { label: 'Waiting for approval', icon: 'hourglass-half', variant: 'tag' },
  approved: { label: 'Approved', icon: 'circle-check', variant: 'solid' },
  declined: { label: 'Declined', icon: 'ban', variant: 'muted' },
};
export const KINDS: Record<ChangeKind, { label: string; icon: IconName; title: (nation: string) => string; help: string; done: string }> = {
  add: {
    label: 'Add', icon: 'user-plus', title: (n) => `Add ${n}`,
    help: 'Propose the nation when its player graduates from the Academy. It becomes a Member State when it is on the Eurth map and a second staff member approves.',
    done: 'is now a Member State.',
  },
  remove: {
    label: 'Remove', icon: 'door-open', title: (n) => `Remove ${n}`,
    help: 'The nation leaves the lists, totals and rankings. Its figures and history are kept, so you can bring it back. Its open data requests and submissions are closed.',
    done: 'is no longer a Member State.',
  },
  npc: {
    label: 'Make NPC', icon: 'people-group', title: (n) => `Make ${n} an NPC`,
    help: 'For a nation that other stories depend on. It leaves the lists, totals and rankings, and its open data requests and submissions are closed. Give it a new name if the player did not agree.',
    done: 'is now a non-player country (NPC).',
  },
  restore: {
    label: 'Make Member State', icon: 'rotate-left', title: (n) => `Make ${n} a Member State`,
    help: 'The nation returns to the lists with the figures it had. The data requests that were closed when it left open again.',
    done: 'is a Member State.',
  },
  focal: {
    label: 'Change focal point', icon: 'user', title: (n) => `Change the focal point of ${n}`,
    help: 'The focal point is the player of the nation. The site uses this name to stop staff from reviewing their own nation.',
    done: 'has a new focal point.',
  },
};
/** What staff can propose for a nation, by its status. */
export const OPTIONS: Record<NationStatus, ChangeKind[]> = {
  member: ['focal', 'npc', 'remove'],
  npc: ['restore', 'remove'],
  former: ['restore', 'npc'],
  unverified: ['restore', 'npc', 'remove'],
};
export const isKind = (k: string): k is ChangeKind => k in KINDS;
/** The forum rules leave these to an administrator. */
export const needsAdmin = (k: ChangeKind) => k === 'remove' || k === 'npc';
export const CONTINENTS = ['Alharu', 'Antargis', 'Argis', 'Aurelia', 'Europa', 'Marenesia', 'Thalassa'];
export const MAX_REASON = 1000;

/** The new values. Fields that do not apply to a kind are left out. */
export interface Details {
  name?: string;
  capital?: string;
  continent?: string;
  subcontinent?: string | null;
  population?: number | null;
  gdp_per_capita?: number | null;
  area_km2?: number | null;
  /** Focal point: eurth.org username(s), null for nobody. */
  contributor?: string | null;
  /** The focal point at the time of the proposal. */
  was_contributor?: string | null;
}
export interface NationRow {
  id: string;
  name: string;
  status: NationStatus;
  capital: string | null;
  contributor: string | null;
}
export interface NationChange {
  id: number;
  ref: string;
  kind: ChangeKind;
  nation_id: string;
  nation: string;
  was_status: NationStatus | null;
  payload: Details;
  reason: string;
  link: string | null;
  proposed_by: string;
  proposer_id: number;
  proposed_at: string;
  edited_by: string;
  editor_id: number;
  edited_at: string;
  status: ChangeStatus;
  reviewer: string | null;
  reviewed_at: string | null;
  note: string | null;
  topic_id: number | null;
}
export interface ChangeEvent {
  at: string;
  actor: string;
  action: 'proposed' | 'edited' | 'approved' | 'declined';
  note: string | null;
}

/** "User" is a placeholder from the old sheet, not a person. */
export const focalPoint = (contributor: string | null) => (!contributor || contributor.trim().toLowerCase() === 'user' ? null : contributor);
/** The same id as scripts/build-master-list.py gives: "Kíziáuke (Eurth)" → "kiziauke". */
export const slug = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[^\x00-\x7f]/g, '')
    .toLowerCase()
    .replace(/\s*\((eurth|country)\)\s*$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const SELECT = `SELECT id, ref, kind, nation_id, nation, was_status, payload, reason, link, proposed_by, proposer_id, proposed_at,
  edited_by, editor_id, edited_at, status, reviewer, reviewed_at, note, topic_id FROM nation_changes`;
type Raw = Omit<NationChange, 'payload'> & { payload: string };
const parse = (r: Raw): NationChange => ({ ...r, payload: JSON.parse(r.payload) as Details });

export async function listNations(db: D1Database) {
  const { results } = await db.prepare('SELECT id, name, status, capital, contributor FROM nations').all<NationRow>();
  return results.sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
export const getNation = (db: D1Database, id: string) =>
  db.prepare('SELECT id, name, status, capital, contributor FROM nations WHERE id = ?').bind(id).first<NationRow>();

export async function getChange(db: D1Database, id: number) {
  const [change, events] = await db.batch([
    db.prepare(`${SELECT} WHERE id = ?`).bind(id),
    db.prepare('SELECT at, actor, action, note FROM nation_change_events WHERE change_id = ? ORDER BY id').bind(id),
  ]);
  const row = change.results[0] as Raw | undefined;
  return row ? { change: parse(row), events: events.results as unknown as ChangeEvent[] } : null;
}
/** Every proposal that waits for a decision, oldest first. */
export async function openChanges(db: D1Database) {
  const { results } = await db.prepare(`${SELECT} WHERE status = 'proposed' ORDER BY proposed_at, id`).all<Raw>();
  return results.map(parse);
}
/** A new nation waits until it is on the map: then staff fill in its land area. */
export const readyToApprove = (c: NationChange) => c.kind !== 'add' || c.payload.area_km2 != null;
/** Every open proposal (oldest first), and the latest decided ones. */
export async function listChanges(db: D1Database, decided = 50) {
  const [open, done] = await db.batch([
    db.prepare(`${SELECT} WHERE status = 'proposed' ORDER BY proposed_at, id`),
    db.prepare(`${SELECT} WHERE status != 'proposed' ORDER BY reviewed_at DESC, id DESC LIMIT ?`).bind(decided),
  ]);
  return { open: (open.results as unknown as Raw[]).map(parse), decided: (done.results as unknown as Raw[]).map(parse) };
}
/** Who played the nation before it left, to fill in the form when it returns. */
export async function lastFocalPoint(db: D1Database, nationId: string) {
  const row = await db
    .prepare(`SELECT payload FROM nation_changes WHERE nation_id = ? AND status = 'approved' AND kind IN ('remove', 'npc') ORDER BY id DESC LIMIT 1`)
    .bind(nationId)
    .first<{ payload: string }>();
  return row ? focalPoint((JSON.parse(row.payload) as Details).was_contributor ?? null) : null;
}

/* ---------- The form ---------- */

export type Form = Record<string, string>;
export const FORM_FIELDS = ['name', 'capital', 'continent', 'subcontinent', 'population', 'gdp_per_capita', 'area_km2', 'contributor', 'reason', 'link'];
export type Checked = { ok: true; id: string; nation: string; payload: Details; reason: string; link: string | null } | { ok: false; errors: Record<string, string> };

const clean = (s: string | undefined, max: number) => (s ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
const sameText = (a: string, b: string) => a.localeCompare(b, 'en', { sensitivity: 'base' }) === 0;

/** Check what staff typed. `nation` is null when they add one. */
export async function checkForm(env: Cloudflare.Env, kind: ChangeKind, nation: NationRow | null, form: Form): Promise<Checked> {
  const errors: Record<string, string> = {};
  const payload: Details = {};
  const all = await listNations(env.DB);

  if (kind === 'add' || kind === 'npc' || kind === 'restore') {
    const name = clean(form.name, 80).replace(/\s+/g, ' ');
    const other = all.find((n) => n.id !== nation?.id && (sameText(n.name, name) || (kind === 'add' && n.id === slug(name))));
    if (!name || !slug(name)) errors.name = 'Enter the name of the nation.';
    else if (other) {
      errors.name = other.status === 'member' ? `${other.name} is already a Member State.` : `${other.name} is already on the list (${NATION_STATUS[other.status].label}).${kind === 'add' ? ' Open it in the list and choose “Make Member State”.' : ''}`;
    }
    payload.name = name;
  }
  if (kind === 'add') {
    payload.capital = clean(form.capital, 80);
    if (!payload.capital) errors.capital = 'Enter the capital.';
    payload.continent = clean(form.continent, 40);
    if (!CONTINENTS.includes(payload.continent)) errors.continent = 'Choose a continent.';
    payload.subcontinent = clean(form.subcontinent, 60) || null;
    for (const [id, label] of [['population', 'Population'], ['gdp_per_capita', 'GDP per capita'], ['area_km2', 'Land area']] as const) {
      const p = parseField({ id, label, kind: 'number', unit: null }, clean(form[id], 40));
      if (!p.ok) errors[id] = p.error;
      else payload[id] = p.value as number | null;
    }
  }
  if (kind === 'add' || kind === 'restore' || kind === 'focal') {
    const names = clean(form.contributor, 200).split(/[,;/&]/).map((n) => n.trim().replace(/^@/, '')).filter(Boolean);
    const found = await Promise.all(names.map(async (n) => ({ n, real: /^[\p{L}\p{N}_.-]{1,60}$/u.test(n) && focalPoint(n) ? await findUsername(env, n) : null })));
    const unknown = found.filter((f) => !f.real).map((f) => f.n);
    if (unknown.length) errors.contributor = `eurth.org has no account named ${unknown.map((n) => `“${n}”`).join(' or ')}.`;
    else if (!names.length && kind !== 'focal') errors.contributor = 'Enter the username of the player.';
    payload.contributor = found.map((f) => f.real).join(', ') || null;
    if (kind === 'focal' && !errors.contributor && (payload.contributor ?? '') === (nation?.contributor ?? '')) errors.contributor = 'This is already the focal point. Enter another username.';
  }
  if (nation) payload.was_contributor = nation.contributor;

  const reason = clean(form.reason, MAX_REASON);
  if (!reason) errors.reason = 'Say why, so the second staff member can check it.';
  const link = clean(form.link, 300) || null;
  if (link && !/^https:\/\/eurth\.org\/\S+$/.test(link)) errors.link = 'Use a link that starts with https://eurth.org/.';
  else if (!link && kind === 'add') errors.link = 'Add the link to the vision statement or the map application.';

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, id: nation?.id ?? slug(payload.name!), nation: nation?.name ?? payload.name!, payload, reason, link };
}

/* ---------- The steps ---------- */

export type Result = { ok: true; id: number } | { ok: false; error: string };
const STALE = 'Someone else changed this proposal while you had it open. Check it again before you decide.';
const isTaken = (e: unknown) => /UNIQUE constraint failed: nation_changes\.nation_id/.test(e instanceof Error ? e.message : '');

/** Propose a change. One open proposal per nation: the database refuses a second one. */
export async function propose(db: D1Database, me: User, kind: ChangeKind, nation: NationRow | null, c: Extract<Checked, { ok: true }>, now = new Date()): Promise<Result> {
  if (!isFreshStaff(me)) return { ok: false, error: 'Only ANSO staff can propose this.' };
  const at = now.toISOString();
  const prefix = `ANSO/MEM/${now.getUTCFullYear()}/`;
  try {
    const row = await db
      .prepare(
        `INSERT INTO nation_changes (ref, kind, nation_id, nation, was_status, payload, reason, link, proposed_by, proposer_id, proposed_at, edited_by, editor_id, edited_at, status)
         SELECT ?1 || printf('%04d', COALESCE(MAX(CAST(substr(ref, ?2) AS INTEGER)), 0) + 1), ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?10, ?11, ?12, 'proposed'
         FROM nation_changes WHERE ref LIKE ?1 || '%' RETURNING id`,
      )
      .bind(prefix, prefix.length + 1, kind, c.id, c.nation, nation?.status ?? null, JSON.stringify(c.payload), c.reason, c.link, me.username, me.id, at)
      .first<{ id: number }>();
    if (!row) return { ok: false, error: 'The proposal could not be stored. Please try again later.' };
    await db.prepare(`INSERT INTO nation_change_events (change_id, at, actor, actor_id, action) VALUES (?, ?, ?, ?, 'proposed')`).bind(row.id, at, me.username, me.id).run();
    return { ok: true, id: row.id };
  } catch (e) {
    if (isTaken(e)) return { ok: false, error: `There is already an open proposal for ${c.nation}. Decide on that one first.` };
    throw e;
  }
}

/** Correct an open proposal, for example to add the land area. Whoever edits it wrote this version, so someone else approves. */
export async function edit(db: D1Database, me: User, old: NationChange, c: Extract<Checked, { ok: true }>, seen: string, now = new Date()): Promise<Result> {
  if (!isFreshStaff(me)) return { ok: false, error: 'Only ANSO staff can change this.' };
  const at = now.toISOString();
  try {
    const [updated] = await db.batch([
      db
        .prepare(`UPDATE nation_changes SET nation_id = ?, nation = ?, payload = ?, reason = ?, link = ?, edited_by = ?, editor_id = ?, edited_at = ? WHERE id = ? AND status = 'proposed' AND edited_at = ?`)
        .bind(c.id, c.nation, JSON.stringify(c.payload), c.reason, c.link, me.username, me.id, at, old.id, seen),
      db
        .prepare(`INSERT INTO nation_change_events (change_id, at, actor, actor_id, action) SELECT ?, ?, ?, ?, 'edited' WHERE EXISTS (SELECT 1 FROM nation_changes WHERE id = ? AND edited_at = ? AND editor_id = ?)`)
        .bind(old.id, at, me.username, me.id, old.id, at, me.id),
    ]);
    return updated.meta.changes === 1 ? { ok: true, id: old.id } : { ok: false, error: STALE };
  } catch (e) {
    if (isTaken(e)) return { ok: false, error: `There is already an open proposal for ${c.nation}.` };
    throw e;
  }
}

/** Is this the person's own nation, now or after the change? */
const isOwn = (c: NationChange, nation: NationRow | null, me: User) => isListed(nation?.contributor, me) || isListed(c.payload.contributor, me);

/** Why this person cannot approve the proposal, or null when they can. */
export function approveBlocked(c: NationChange, nation: NationRow | null, me: User): string | null {
  if (!isFreshStaff(me)) return 'Only ANSO staff can approve this.';
  if (c.status !== 'proposed') return 'This proposal is already decided.';
  if (c.editor_id === me.id) return `You ${c.proposer_id === me.id ? 'made this proposal' : 'made the last change to this proposal'}, so ${needsAdmin(c.kind) ? 'an administrator other than you' : 'another staff member'} has to approve it.`;
  if (isOwn(c, nation, me)) return `This is your own nation, so ${needsAdmin(c.kind) ? 'another administrator' : 'another staff member'} has to approve it.`;
  if (needsAdmin(c.kind) && !me.admin) return 'The forum rules ask for an administrator to approve this.';
  if ((nation?.status ?? null) !== c.was_status) return `The status of ${c.nation} has changed since this was proposed. Decline this proposal and make a new one.`;
  return null;
}
/** The proposer can always withdraw it. Nobody else declines a change to their own nation. */
export function declineBlocked(c: NationChange, nation: NationRow | null, me: User): string | null {
  if (!isFreshStaff(me)) return 'Only ANSO staff can decline this.';
  if (c.status !== 'proposed') return 'This proposal is already decided.';
  return c.proposer_id !== me.id && isOwn(c, nation, me) ? 'This is your own nation, so another staff member has to decide.' : null;
}

export async function decline(db: D1Database, c: NationChange, nation: NationRow | null, me: User, note: string, seen: string, now = new Date()): Promise<Result> {
  const no = declineBlocked(c, nation, me);
  if (no) return { ok: false, error: no };
  if (!note) return { ok: false, error: 'Write a reason, so the others know why.' };
  const at = now.toISOString();
  const [first] = await db.batch([
    db.prepare(`UPDATE nation_changes SET status = 'declined', reviewer = ?, reviewer_id = ?, reviewed_at = ?, note = ? WHERE id = ? AND status = 'proposed' AND edited_at = ?`).bind(me.username, me.id, at, note, c.id, seen),
    db
      .prepare(`INSERT INTO nation_change_events (change_id, at, actor, actor_id, action, note) SELECT ?, ?, ?, ?, 'declined', ? WHERE EXISTS (SELECT 1 FROM nation_changes WHERE id = ? AND status = 'declined' AND reviewed_at = ? AND reviewer_id = ?)`)
      .bind(c.id, at, me.username, me.id, note, c.id, at, me.id),
  ]);
  return first.meta.changes === 1 ? { ok: true, id: c.id } : { ok: false, error: STALE };
}

const CORE = ['capital', 'population', 'area_km2', 'gdp_per_capita'] as const;
/** The reason the senders of open submissions get when their nation leaves. */
export const closedNote = (c: NationChange) => `${c.nation} is no longer a Member State (${c.ref}), so its open submissions are closed.`;

/**
 * Approve: the nation, its figures, its data requests and its open submissions change together or not at all.
 * `seen` is the version the approver looked at.
 */
export async function approve(db: D1Database, c: NationChange, nation: NationRow | null, me: User, seen: string, onMap: boolean, now = new Date()): Promise<Result> {
  const no = approveBlocked(c, nation, me);
  if (no) return { ok: false, error: no };
  if (c.edited_at !== seen) return { ok: false, error: STALE };
  if (c.kind === 'add' && !onMap) return { ok: false, error: 'Check that the nation is on the Eurth map, and tick the box.' };

  const at = now.toISOString();
  const p = c.payload;
  // Everything after the first statement runs only if that one took effect: this approval, by this person, now.
  const won = `EXISTS (SELECT 1 FROM nation_changes WHERE id = ? AND status = 'approved' AND reviewer_id = ? AND reviewed_at = ?)`;
  const key = [c.id, me.id, at];
  const run = (sql: string, ...values: unknown[]) => db.prepare(`${sql} ${won}`).bind(...values, ...key);

  const steps = [
    db
      .prepare(
        `UPDATE nation_changes SET status = 'approved', reviewer = ?, reviewer_id = ?, reviewed_at = ? WHERE id = ? AND status = 'proposed' AND edited_at = ?
         AND ${c.kind === 'add' ? 'NOT EXISTS (SELECT 1 FROM nations WHERE id = ?)' : 'EXISTS (SELECT 1 FROM nations WHERE id = ? AND status = ?)'}`,
      )
      .bind(me.username, me.id, at, c.id, seen, c.nation_id, ...(c.kind === 'add' ? [] : [c.was_status])),
    run(`INSERT INTO nation_change_events (change_id, at, actor, actor_id, action) SELECT ?, ?, ?, ?, 'approved' WHERE`, c.id, at, me.username, me.id),
  ];

  if (c.kind === 'add') {
    steps.push(
      run(
        `INSERT INTO nations (id, name, status, capital, continent, subcontinent, contributor) SELECT ?, ?, 'member', ?, ?, ?, ? WHERE`,
        c.nation_id, p.name, p.capital, p.continent, p.subcontinent ?? null, p.contributor ?? null,
      ),
    );
    const source = `New Member State, ${c.ref}${c.link ? `: ${c.link}` : ''}`;
    for (const id of ['population', 'gdp_per_capita', 'area_km2', 'continent', 'subcontinent'] as const) {
      const v = p[id];
      if (v == null) continue;
      steps.push(run('INSERT INTO figures (nation_id, indicator, value, value_text, source, approved_at) SELECT ?, ?, ?, ?, ?, ? WHERE', c.nation_id, id, typeof v === 'number' ? v : null, typeof v === 'string' ? v : null, source, at));
    }
  } else if (c.kind === 'focal') {
    steps.push(run('UPDATE nations SET contributor = ? WHERE id = ? AND', p.contributor ?? null, c.nation_id));
  } else {
    const status: NationStatus = c.kind === 'remove' ? 'former' : c.kind === 'npc' ? 'npc' : 'member';
    steps.push(run('UPDATE nations SET status = ?, contributor = ? WHERE id = ? AND', status, c.kind === 'restore' ? (p.contributor ?? null) : null, c.nation_id));
    if (p.name && p.name !== nation!.name) {
      // The old name stays findable among the other names; the new one has no IIWiki page of its own title yet.
      steps.push(run(`UPDATE nations SET aliases = json_insert(COALESCE(aliases, '[]'), '$[#]', name), name = ?, iiwiki_title = NULL WHERE id = ? AND`, p.name, c.nation_id));
    }
  }

  if (c.kind === 'remove' || c.kind === 'npc') {
    const open = `nation_id = ? AND status IN ('pending', 'recommended', 'returned')`;
    steps.push(
      run('UPDATE data_requests SET closed_at = ? WHERE nation_id = ? AND closed_at IS NULL AND', at, c.nation_id),
      run(`INSERT INTO submission_events (submission_id, at, actor, actor_id, action, note) SELECT id, ?, ?, ?, 'rejected', ? FROM submissions WHERE ${open} AND`, at, me.username, me.id, closedNote(c), c.nation_id),
      run(`UPDATE submissions SET status = 'rejected', reviewer = ?, reviewer_id = ?, reviewed_at = ?, note = ? WHERE ${open} AND`, me.username, me.id, at, closedNote(c), c.nation_id),
    );
  }
  if (c.kind === 'restore') {
    // Open again what closed when it left.
    steps.push(
      run(
        `UPDATE data_requests SET closed_at = NULL WHERE nation_id = ? AND submission_id IS NULL AND closed_at IN
         (SELECT reviewed_at FROM nation_changes WHERE nation_id = ? AND status = 'approved' AND kind IN ('remove', 'npc')) AND`,
        c.nation_id, c.nation_id,
      ),
    );
  }
  if (c.kind === 'add' || c.kind === 'restore') {
    // Ask for the key figures that are still missing.
    const missing = c.kind === 'add' ? CORE.filter((i) => p[i] == null || p[i] === '') : await missingCore(db, nation!);
    const prefix = `ANSO/DR/${now.getUTCFullYear()}/`;
    if (missing.length) {
      steps.push(
        run(
          `INSERT INTO data_requests (ref, nation_id, kind, indicators, opened_at)
           SELECT ? || printf('%03d', (SELECT COALESCE(MAX(CAST(substr(ref, ?) AS INTEGER)), 0) + 1 FROM data_requests WHERE ref LIKE ?)), ?, 'missing', ?, ?
           WHERE NOT EXISTS (SELECT 1 FROM data_requests WHERE nation_id = ? AND kind = 'missing' AND closed_at IS NULL) AND`,
          prefix, prefix.length + 1, `${prefix}%`, c.nation_id, missing.join(','), at.slice(0, 10), c.nation_id,
        ),
      );
    }
  }
  const [first] = await db.batch(steps);
  return first.meta.changes === 1 ? { ok: true, id: c.id } : { ok: false, error: STALE };
}

async function missingCore(db: D1Database, nation: NationRow) {
  const { results } = await db
    .prepare(
      `SELECT f.indicator FROM figures f WHERE f.nation_id = ?1 AND f.removed = 0 AND f.indicator IN ('population', 'area_km2', 'gdp_per_capita')
       AND f.id = (SELECT f2.id FROM figures f2 WHERE f2.nation_id = ?1 AND f2.indicator = f.indicator ORDER BY f2.approved_at DESC, f2.id DESC LIMIT 1)`,
    )
    .bind(nation.id)
    .all<{ indicator: string }>();
  const have = new Set(results.map((r) => r.indicator));
  if (nation.capital) have.add('capital');
  return CORE.filter((i) => !have.has(i));
}

/* ---------- The board ---------- */

/** The new values as label and text, for the page and the card. */
export function details(c: NationChange): { label: string; value: string | null }[] {
  const p = c.payload;
  const n = (v: number | null | undefined, before = '', after = '') => (v == null ? null : `${before}${v.toLocaleString('en-GB')}${after}`);
  if (c.kind === 'add') {
    return [
      { label: 'Capital', value: p.capital ?? null },
      { label: 'Continent', value: [p.continent, p.subcontinent].filter(Boolean).join(', ') || null },
      { label: 'Population', value: n(p.population) },
      { label: 'GDP per capita', value: n(p.gdp_per_capita, 'A$') },
      { label: 'Land area', value: n(p.area_km2, '', ' km²') },
      { label: 'Focal point', value: p.contributor ?? null },
    ];
  }
  const was = focalPoint(p.was_contributor ?? null) ?? 'Nobody';
  const rows = [{ label: 'Status', value: `${NATION_STATUS[c.was_status!].label} → ${{ remove: 'Former', npc: 'NPC', restore: 'Member State', focal: '' }[c.kind]}` }];
  if (c.kind === 'focal') rows.length = 0;
  if (p.name && p.name !== c.nation) rows.push({ label: 'Name', value: `${c.nation} → ${p.name}` });
  const to = c.kind === 'focal' || c.kind === 'restore' ? (p.contributor ?? 'Nobody') : 'Nobody';
  rows.push({ label: 'Focal point', value: was === to ? to : `${was} → ${to}` });
  return rows;
}

/** A change of focal point touches nothing outside this site, so it gets no card. */
const hasCard = (k: ChangeKind) => k !== 'focal';
/** A new nation without a land area waits for the cartographer; everything else waits for the second staff member. */
const column = (c: NationChange) => (c.kind === 'add' && c.payload.area_km2 == null ? 'an-awaiting-reply' : 'an-clearance');

function card(c: NationChange, origin: string) {
  const byHand: Record<Exclude<ChangeKind, 'focal'>, string[]> = {
    add: [`The nation is on the Eurth map, with the id \`${c.nation_id}\` (the map finds its figures by this id)`, 'IIWiki: add it to Template:Countries of Eurth and the table on the page “Eurth”'],
    remove: ['Take the nation off the Eurth map', 'IIWiki: move it out of Template:Countries of Eurth and the current tables'],
    npc: ['Mark the nation as an NPC on the Eurth map (and change its name and flag, if needed)', 'IIWiki: move it out of Template:Countries of Eurth and the current tables'],
    restore: ['Put the nation back on the Eurth map', 'IIWiki: add it to Template:Countries of Eurth and the table on the page “Eurth”'],
  };
  return {
    title: `${KINDS[c.kind].title(c.nation)} (${c.ref})`,
    raw: [
      `**Decide on an.eurth.org:** ${origin}/members/manage/${c.id}`,
      '',
      `**Proposal:** ${c.ref}`,
      `**Proposed by:** ${md(c.proposed_by)}, ${utcStamp(new Date(c.proposed_at))}`,
      ...(c.link ? [`**Forum topic:** ${c.link}`] : []),
      '',
      '| | |',
      '| --- | --- |',
      ...details(c).map((d) => `| ${md(d.label)} | ${md(d.value ?? 'Not known yet')} |`),
      '',
      '**Reason**',
      quote(c.reason),
      '',
      '**To do by hand**',
      ...byHand[c.kind as Exclude<ChangeKind, 'focal'>].map((t) => `- [ ] ${t}`),
      '',
      '---',
      `Created automatically by an.eurth.org. ${needsAdmin(c.kind) ? 'An administrator' : 'A second staff member'} approves this on the page linked above. The site then moves this card to In progress; drag it to Completed when the list above is done. Moving the card approves nothing.`,
      'If staff correct the proposal later, the page above shows the new version; this post does not change.',
    ].join('\n'),
  };
}

/** Create the card, or move it to the column that fits. Returns false when the forum did not take it. */
export async function updateCard(env: Cloudflare.Env, c: NationChange, origin: string): Promise<boolean> {
  if (!hasCard(c.kind)) return true;
  try {
    if (c.topic_id) {
      const tag = c.status === 'approved' ? 'an-in-progress' : c.status === 'declined' ? 'an-declined' : column(c);
      await tagCard(env, c.topic_id, tag, c.status === 'declined');
    } else if (c.status === 'proposed') {
      const topic = await createCard(env, { ...card(c, origin), tag: column(c) });
      await env.DB.prepare('UPDATE nation_changes SET topic_id = ? WHERE id = ?').bind(topic.topic_id, c.id).run();
    }
    return true;
  } catch (e) {
    console.error(`card for ${c.ref}:`, e instanceof Error ? e.message : e);
    return false;
  }
}

/** Approve, then tell the forum: the nation's card, and the cards and senders of the submissions that closed with it. */
export async function approveAndTell(env: Cloudflare.Env, c: NationChange, nation: NationRow | null, me: User, seen: string, onMap: boolean, origin: string) {
  const leaves = c.kind === 'remove' || c.kind === 'npc';
  const open = leaves ? await listOpenFor(env.DB, c.nation_id) : [];
  const out = await approve(env.DB, c, nation, me, seen, onMap);
  if (!out.ok) return { out, failed: [] as string[] };
  const card = await updateCard(env, { ...c, status: 'approved' }, origin);
  const told = await Promise.all(open.map((s) => announce(env, s, 'rejected', closedNote(c), origin, true)));
  return { out, failed: [...(card ? [] : ['card']), ...(told.some((f) => f.length) ? ['submissions'] : []), ...(open.some((s) => !s.submitter_id) ? ['senders'] : [])] };
}
