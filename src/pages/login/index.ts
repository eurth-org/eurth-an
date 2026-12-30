// GET /login?return=<path on this site>: log in with a eurth.org account.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { startLogin } from '../../lib/auth';

export const prerender = false;
export const GET: APIRoute = ({ url }) => startLogin(url, env);
