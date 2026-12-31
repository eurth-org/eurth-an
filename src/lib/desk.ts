// What waits for one person: the numbers in the account menu. The pages behind the links decide with the same rules.
import type { User } from './auth';
import { approveBlocked, listNations, focalPoint, openChanges, readyToApprove } from './nations';
import { blocked, isListed, needsOther, openSubmissions } from './review';

export interface Desk {
  name: string;
  role: 'member' | 'staff' | 'admin';
  /** Waiting for this person: they add up to the red counter. */
  todo: { review: number; nations: number; returned: number };
  /** Good to know, but nobody waits for it: a quiet number. */
  info: { requests: number; nobody: number };
  /** The country profiles this person looks after. */
  own: { id: string; name: string }[];
  /** Their Member States with an open data request. */
  asked: string[];
}

export async function deskFor(db: D1Database, user: User): Promise<Desk> {
  // Staff rights are checked with the forum again before anyone opens a staff page. Numbers alone may be a day older,
  // or the counter would vanish every 24 hours.
  const me: User = { ...user, admin: user.admin ?? false, iat: Math.floor(Date.now() / 1000) };
  const [nations, subs, changes, returned, requests] = await Promise.all([
    listNations(db),
    me.staff ? openSubmissions(db) : [],
    me.staff ? openChanges(db) : [],
    db.prepare(`SELECT COUNT(*) AS n FROM submissions WHERE submitter_id = ? AND status = 'returned'`).bind(me.id).first<{ n: number }>(),
    db.prepare('SELECT DISTINCT nation_id FROM data_requests WHERE closed_at IS NULL').all<{ nation_id: string }>(),
  ]);
  const byId = new Map(nations.map((n) => [n.id, n]));
  const members = nations.filter((n) => n.status === 'member');
  const own = members.filter((n) => focalPoint(n.contributor) && isListed(n.contributor, me));
  const open = new Set(requests.results.map((r) => r.nation_id));
  const asked = own.filter((n) => open.has(n.id)).map((n) => n.id);
  return {
    name: me.username,
    role: me.staff ? (me.admin ? 'admin' : 'staff') : 'member',
    todo: {
      review: subs.filter((s) => !blocked(s, me) && !needsOther(s, me)).length,
      nations: changes.filter((c) => readyToApprove(c) && !approveBlocked(c, byId.get(c.nation_id) ?? null, me)).length,
      returned: returned?.n ?? 0,
    },
    info: { requests: asked.length, nobody: me.staff ? members.filter((n) => !focalPoint(n.contributor)).length : 0 },
    own: own.map((n) => ({ id: n.id, name: n.name })),
    asked,
  };
}
