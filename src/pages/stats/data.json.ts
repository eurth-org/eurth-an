// GET /stats/data.json: the open dataset, one record per Member State (HANDOFF.md §5). null means no data.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getMembers, toOpenRecord, OPEN_DATA_HEADERS } from '../../lib/stats';

export const prerender = false;

export const GET: APIRoute = async () => {
  const members = await getMembers(env.DB);
  return new Response(JSON.stringify(members.map(toOpenRecord), null, 1) + '\n', {
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...OPEN_DATA_HEADERS },
  });
};
