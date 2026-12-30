// GET /login/callback: eurth.org sends people back here after login.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { finishLogin } from '../../lib/auth';

export const prerender = false;
export const GET: APIRoute = ({ request, url }) => finishLogin(request, url, env);
