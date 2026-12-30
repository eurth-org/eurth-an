// POST /logout: end the session on this site. (Astro refuses form posts from other sites.)
import type { APIRoute } from 'astro';
import { logout } from '../lib/auth';

export const prerender = false;
export const POST: APIRoute = () => logout();
