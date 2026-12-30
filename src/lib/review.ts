// Submissions and their two-step review (HANDOFF.md §6, staff decisions of 2026-12-21).
//   pending → (first staff member recommends) → recommended → (a second one approves) → approved, figures live
// Either step can return it with a question or decline it. A returned submission can be corrected and sent again.
// Nobody reviews their own nation, and the same person never recommends and approves.
import type { User } from './auth';
import { isFreshStaff } from './auth';
import type { IconName } from './icons';
import { editableFields, type Change, type Field } from './profile';
import type { Registry, Value } from './stats';

export type Status = 'pending' | 'recommended' | 'approved' | 'returned' | 'rejected';
export const STATUS: Record<Status, { label: string; icon: IconName; variant: 'solid' | 'muted' | 'tag' | 'alert' }> = {
  pending: { label: 'Pending review', icon: 'hourglass-half', variant: 'tag' },
  recommended: { label: 'Recommended, in clearance', icon: 'clipboard-check', variant: 'tag' },
  approved: { label: 'Approved', icon: 'circle-check', variant: 'solid' },
  returned: { label: 'Returned with a question', icon: 'circle-question', variant: 'alert' },
  rejected: { label: 'Not accepted', icon: 'ban', variant: 'muted' },
};
export const MAX_NOTE = 1000;

/** What a submission changes: field id → value when it was sent, and the proposed value. The same twice = confirmed. */
export type Payload = Record<string, { from: Value | null; to: Value | null }>;

export interface Submission {
  id: number;
  ref: string;
  nation_id: string;
  nation: string;
  contributor: string | null;
  payload: Payload;
  source: string | null;
  submitted_by: string;
  submitter_id: number | null;
  submitted_at: string;
  status: Status;
  recommended_by: string | null;
  recommended_by_id: number | null;
  recommended_at: string | null;
  reviewer: string | null;
  reviewed_at: string | null;
  note: string | null;
  topic_id: number | null;
}
export interface ReviewEvent {
  at: string;
  actor: string;
  action: 'submitted' | 'resubmitted' | Exclude<Status, 'pending'>;
  note: string | null;
}
export const isOpen = (s: Status) => s === 'pending' || s === 'recommended';

const SELECT = `SELECT s.id, s.ref, s.nation_id, n.name AS nation, n.contributor, s.payload, s.source, s.submitted_by, s.submitter_id,
  s.submitted_at, s.status, s.recommended_by, s.recommended_by_id, s.recommended_at, s.reviewer, s.reviewed_at, s.note, s.topic_id
  FROM submissions s JOIN nations n ON n.id = s.nation_id`;
type Raw = Omit<Submission, 'payload'> & { payload: string };
const parse = (r: Raw): Submission => ({ ...r, payload: JSON.parse(r.payload) as Payload });

export async function getSubmission(db: D1Database, id: number) {
  const [sub, events] = await db.batch([
    db.prepare(`${SELECT} WHERE s.id = ?`).bind(id),
    db.prepare('SELECT at, actor, action, note FROM submission_events WHERE submission_id = ? ORDER BY id').bind(id),
  ]);
  const row = sub.results[0] as Raw | undefined;
  return row ? { submission: parse(row), events: events.results as unknown as ReviewEvent[] } : null;
}
/** Newest first. Pass a user id for one person's own submissions. */
export async function listSubmissions(db: D1Database, opts: { submitterId?: number; limit: number }) {
  const own = opts.submitterId != null;
  const q = db.prepare(`${SELECT} ${own ? 'WHERE s.submitter_id = ?' : ''} ORDER BY s.submitted_at DESC, s.id DESC LIMIT ?`);
  const { results } = await (own ? q.bind(opts.submitterId, opts.limit) : q.bind(opts.limit)).all<Raw>();
  return results.map(parse);
}
/** Every submission that waits for a staff member, oldest first. */
export async function openSubmissions(db: D1Database) {
  const { results } = await db.prepare(`${SELECT} WHERE s.status IN ('pending', 'recommended') ORDER BY s.submitted_at, s.id`).all<Raw>();
  return results.map(parse);
}

/** Submissions of one nation without a final decision, returned ones included. */
export async function listOpenFor(db: D1Database, nationId: string) {
  const { results } = await db.prepare(`${SELECT} WHERE s.nation_id = ? AND s.status IN ('pending', 'recommended', 'returned') ORDER BY s.id`).bind(nationId).all<Raw>();
  return results.map(parse);
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** Sent by this person. Submissions from before login existed only carry a name. */
export const isSubmitter = (s: Submission, me: User) => (s.submitter_id != null ? s.submitter_id === me.id : sameName(s.submitted_by, me.username));
/** Is this person listed as a nation's focal point (`nations.contributor`, one or more usernames)? */
export const isListed = (contributor: string | null | undefined, me: User) => (contributor ?? '').split(/[,;/&]/).some((c) => sameName(c, me.username));
const isFocalPoint = (s: Submission, me: User) => isListed(s.contributor, me);

/** Why this person cannot take the next step, or null when they can. */
export function blocked(s: Submission, me: User): string | null {
  if (!isFreshStaff(me)) return 'Only ANSO staff can review submissions.';
  if (!isOpen(s.status)) return 'This submission is not waiting for a review.';
  if (isSubmitter(s, me)) return 'You sent this submission, so another staff member has to review it.';
  if (isFocalPoint(s, me)) return `You are the focal point of ${s.nation}, so another staff member has to review it.`;
  return null;
}
/** The recommender can still return or decline a submission, but someone else has to approve it. */
export const needsOther = (s: Submission, me: User) => s.status === 'recommended' && s.recommended_by_id === me.id;

/** The changes of a submission, with the live value next to the one it was sent against. */
export function submissionChanges(s: Submission, reg: Registry, live: (id: string) => Value | null) {
  const fields = new Map<string, Field>(editableFields(reg).map((f) => [f.id, f]));
  return Object.entries(s.payload).flatMap(([id, v]) => {
    const field = fields.get(id);
    if (!field) return [];
    const now = live(id);
    const change: Change = { field, from: v.from, to: v.to, confirmed: v.from != null && v.from === v.to };
    return [{ ...change, live: now, moved: (now ?? null) !== (v.from ?? null) }];
  });
}

export type Action = 'recommend' | 'approve' | 'return' | 'decline';
const RESULT: Record<Action, Exclude<Status, 'pending'>> = { recommend: 'recommended', approve: 'approved', return: 'returned', decline: 'rejected' };
export const isAction = (a: string): a is Action => a in RESULT;

export type Outcome = { ok: true; status: Exclude<Status, 'pending'> } | { ok: false; error: string };
const STALE = 'Someone else changed this submission while you had it open. Check it again before you decide.';

/**
 * Take one step. `seen` is the submitted_at of the version the reviewer looked at, so nobody approves figures that
 * were replaced in the meantime. The status, the figures and the history change together or not at all.
 */
export async function review(db: D1Database, s: Submission, me: User, action: Action, note: string, seen: string, now = new Date()): Promise<Outcome> {
  const no = blocked(s, me);
  if (no) return { ok: false, error: no };
  if (s.submitted_at !== seen) return { ok: false, error: STALE };
  if (action === 'recommend' && s.status !== 'pending') return { ok: false, error: STALE };
  if (action === 'approve' && s.status !== 'recommended') return { ok: false, error: 'A first staff member has to recommend this submission before it can be approved.' };
  if (action === 'approve' && needsOther(s, me)) return { ok: false, error: 'You recommended this submission, so another staff member has to approve it.' };
  if (action === 'return' && !note) return { ok: false, error: 'Write a question, so the sender knows what to change.' };
  if (action === 'decline' && !note) return { ok: false, error: 'Write a reason, so the sender knows why.' };

  const at = now.toISOString();
  const status = RESULT[action];
  const said = action === 'return' || action === 'decline' ? note : null;
  const update =
    action === 'recommend'
      ? db
          .prepare(`UPDATE submissions SET status = 'recommended', recommended_by = ?, recommended_by_id = ?, recommended_at = ? WHERE id = ? AND status = 'pending' AND submitted_at = ?`)
          .bind(me.username, me.id, at, s.id, seen)
      : db
          .prepare(
            `UPDATE submissions SET status = ?, reviewer = ?, reviewer_id = ?, reviewed_at = ?, note = ? WHERE id = ? AND status = ? AND submitted_at = ?
             ${action === 'approve' ? 'AND recommended_by_id IS NOT NULL AND recommended_by_id != ?' : ''}`,
          )
          .bind(...[status, me.username, me.id, at, said, s.id, s.status, seen, ...(action === 'approve' ? [me.id] : [])]);

  // Everything after the first statement runs only if that one took effect: this step, by this person, at this time.
  const col = action === 'recommend' ? ['recommended_by_id', 'recommended_at'] : ['reviewer_id', 'reviewed_at'];
  const won = `EXISTS (SELECT 1 FROM submissions WHERE id = ? AND status = '${status}' AND ${col[0]} = ? AND ${col[1]} = ?)`;
  const key = [s.id, me.id, at];
  const steps = [
    update,
    db
      .prepare(`INSERT INTO submission_events (submission_id, at, actor, actor_id, action, note) SELECT ?, ?, ?, ?, ?, ? WHERE ${won}`)
      .bind(s.id, at, me.username, me.id, status, said, ...key),
  ];
  if (action === 'approve') {
    for (const [id, { to }] of Object.entries(s.payload)) {
      if (id === 'capital') {
        steps.push(db.prepare(`UPDATE nations SET capital = ? WHERE id = ? AND ${won}`).bind(to, s.nation_id, ...key));
      } else {
        // The latest row is live. Removed figures get a row of their own, so the earlier values stay in the history.
        steps.push(
          db
            .prepare(`INSERT INTO figures (nation_id, indicator, value, value_text, removed, source, submission_id, approved_at) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE ${won}`)
            .bind(s.nation_id, id, typeof to === 'number' ? to : null, to == null ? '' : typeof to === 'string' ? to : null, to == null ? 1 : 0, s.source, s.id, at, ...key),
        );
      }
    }
    // Data requests: what this submission supplies or confirms is no longer asked. Close a request with nothing left.
    const { results } = await db
      .prepare('SELECT id, indicators FROM data_requests WHERE nation_id = ? AND closed_at IS NULL')
      .bind(s.nation_id)
      .all<{ id: number; indicators: string }>();
    for (const r of results) {
      const asked = r.indicators.split(',');
      const left = asked.filter((i) => s.payload[i]?.to == null);
      if (left.length === asked.length) continue;
      steps.push(
        left.length
          ? db.prepare(`UPDATE data_requests SET indicators = ? WHERE id = ? AND ${won}`).bind(left.join(','), r.id, ...key)
          : db.prepare(`UPDATE data_requests SET closed_at = ?, submission_id = ? WHERE id = ? AND ${won}`).bind(at, s.id, r.id, ...key),
      );
    }
  }
  const [first] = await db.batch(steps);
  return first.meta.changes === 1 ? { ok: true, status } : { ok: false, error: STALE };
}
