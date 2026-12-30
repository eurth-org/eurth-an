// Login with a eurth.org account (DiscourseConnect provider) and a signed session cookie. Every forum member can log
// in; members of the forum group `staff` can also review submissions. Same approach as the eurth-quiz Worker.
// One secret does both jobs; the "session" and "login" labels keep the signatures apart.

export interface User {
  id: number; // eurth.org user id: stays the same when a username changes
  username: string;
  staff: boolean;
  admin?: boolean; // administrator on the forum; missing in sessions from before 2026-12-31
  iat: number; // when they logged in (seconds)
  exp: number;
}
interface Ticket {
  nonce: string;
  back: string;
  exp: number;
}

const SESSION = '__Host-an';
const LOGIN = '__Host-an-login';
/** Readable by the page scripts, for display only ("logged in as …"). It proves nothing: the server never reads it. */
export const HINT = 'an-user';
const DAY = 86400;
const SESSION_DAYS = 30;
const LOGIN_SECONDS = 1800;

const enc = new TextEncoder();
const seconds = () => Math.floor(Date.now() / 1000);
const hmacKey = (secret: string) => crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) =>
  /^([0-9a-f]{2})+$/i.test(hex) ? Uint8Array.from(hex.match(/../g) as string[], (h) => parseInt(h, 16)) : new Uint8Array();
const b64 = (s: string) => btoa(String.fromCharCode(...enc.encode(s)));
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

const sign = async (secret: string, text: string) => toHex(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(text)));
const verify = async (secret: string, text: string, sig: string) => crypto.subtle.verify('HMAC', await hmacKey(secret), fromHex(sig), enc.encode(text));

async function seal(secret: string, label: string, data: object) {
  const body = b64(JSON.stringify(data));
  return `${body}.${await sign(secret, `${label}:${body}`)}`;
}
async function open<T extends { exp: number }>(secret: string, label: string, value: string | undefined): Promise<T | null> {
  const [body, sig] = (value ?? '').split('.');
  if (!body || !sig || !(await verify(secret, `${label}:${body}`, sig))) return null;
  try {
    const data = JSON.parse(unb64(body)) as T;
    return data.exp > seconds() ? data : null;
  } catch {
    return null;
  }
}

function readCookie(request: Request, name: string) {
  for (const c of (request.headers.get('cookie') ?? '').split(/;\s*/)) {
    const i = c.indexOf('=');
    if (c.slice(0, i) === name) return c.slice(i + 1);
  }
  return undefined;
}
const cookie = (name: string, value: string, age: number, httpOnly = true) =>
  `${name}=${value}; Path=/; Secure; ${httpOnly ? 'HttpOnly; ' : ''}SameSite=Lax; Max-Age=${age}`;

function redirect(to: string, cookies: string[] = []) {
  const headers = new Headers({ Location: to, 'Cache-Control': 'no-store' });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
}

/** Who sent this request, or null when nobody is logged in. */
export const currentUser = (request: Request, env: Cloudflare.Env) =>
  env.DISCOURSE_CONNECT_SECRET ? open<User>(env.DISCOURSE_CONNECT_SECRET, 'session', readCookie(request, SESSION)) : Promise.resolve(null);

/** Staff rights are read from the forum at login, so they count for a day only. After that, log in again. */
export const isFreshStaff = (me: User | null) => !!me?.staff && me.admin !== undefined && seconds() - me.iat < DAY;

/** The way back after login: a path on this site, never another site. */
export function safeReturn(value: string | null, origin: string) {
  try {
    const u = new URL(value ?? '/', origin);
    if (u.origin === origin) return u.pathname + u.search + u.hash;
  } catch {
    /* not an address */
  }
  return '/';
}
export const loginUrl = (back: string) => `/login?return=${encodeURIComponent(back)}`;

/** GET /login: off to eurth.org, with a signed ticket to recognise the answer. */
export async function startLogin(url: URL, env: Cloudflare.Env) {
  const secret = env.DISCOURSE_CONNECT_SECRET;
  if (!secret) return redirect('/login/failed?reason=setup');
  const nonce = crypto.randomUUID();
  const payload = b64(new URLSearchParams({ nonce, return_sso_url: `${url.origin}/login/callback` }).toString());
  const to = new URL('/session/sso_provider', env.DISCOURSE_URL);
  to.searchParams.set('sso', payload);
  to.searchParams.set('sig', await sign(secret, payload));
  const ticket: Ticket = { nonce, back: safeReturn(url.searchParams.get('return'), url.origin), exp: seconds() + LOGIN_SECONDS };
  return redirect(to.href, [cookie(LOGIN, await seal(secret, 'login', ticket), LOGIN_SECONDS)]);
}

/** GET /login/callback: eurth.org says who it is. Anything that does not add up ends on the "failed" page. */
export async function finishLogin(request: Request, url: URL, env: Cloudflare.Env) {
  const secret = env.DISCOURSE_CONNECT_SECRET;
  const failed = () => redirect('/login/failed', [cookie(LOGIN, '', 0)]);
  if (!secret) return redirect('/login/failed?reason=setup');
  const sso = url.searchParams.get('sso') ?? '';
  const ticket = await open<Ticket>(secret, 'login', readCookie(request, LOGIN));
  if (!ticket || !(await verify(secret, sso, url.searchParams.get('sig') ?? ''))) return failed();
  const answer = new URLSearchParams(unb64(sso));
  const id = Number(answer.get('external_id'));
  const username = answer.get('username') ?? '';
  if (answer.get('nonce') !== ticket.nonce || !Number.isInteger(id) || id <= 0 || !username) return failed();
  const groups = (answer.get('groups') ?? '').split(',');
  const admin = answer.get('admin') === 'true';
  const user: User = {
    id,
    username,
    staff: groups.includes('staff') || admin || answer.get('moderator') === 'true',
    admin,
    iat: seconds(),
    exp: seconds() + SESSION_DAYS * DAY,
  };
  return redirect(ticket.back, [
    cookie(SESSION, await seal(secret, 'session', user), SESSION_DAYS * DAY),
    cookie(HINT, encodeURIComponent(username), SESSION_DAYS * DAY, false),
    cookie(LOGIN, '', 0),
  ]);
}

/** Log out of this site only; the person stays logged in on the forum. */
export const logout = () => redirect('/', [cookie(SESSION, '', 0), cookie(HINT, '', 0, false)]);
