// GET /account.json: what waits for whoever is logged in, for the account menu in the header (src/lib/desk.ts).
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { currentUser } from '../lib/auth';
import { deskFor } from '../lib/desk';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' };
  const me = await currentUser(request, env);
  if (!me) return new Response('{"error":"login"}', { status: 401, headers });
  return new Response(JSON.stringify(await deskFor(env.DB, me)), { headers });
};
