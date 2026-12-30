// GET /submissions/<id>.json: a returned submission as a draft for the editor on /stats. Only for the person who sent it.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { currentUser } from '../../lib/auth';
import { getSubmission } from '../../lib/review';

export const prerender = false;

export const GET: APIRoute = async ({ request, params }) => {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' };
  const me = await currentUser(request, env);
  if (!me) return new Response('{"error":"login"}', { status: 401, headers });
  const s = (await getSubmission(env.DB, Number(params.id)))?.submission;
  if (!s || s.submitter_id !== me.id || s.status !== 'returned') return new Response('{"error":"not found"}', { status: 404, headers });
  const entries = Object.entries(s.payload);
  return new Response(
    JSON.stringify({
      id: s.id,
      nation: s.nation_id,
      source: s.source ?? '',
      draft: Object.fromEntries(entries.map(([k, v]) => [k, v.to == null ? '' : String(v.to)])),
      confirm: entries.filter(([, v]) => v.from != null && v.from === v.to).map(([k]) => k),
    }),
    { headers },
  );
};
