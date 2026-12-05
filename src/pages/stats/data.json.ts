// GET /stats/data.json: the open dataset, one record per Member State (HANDOFF.md §5). null means no data.
// ?topic=<id> keeps one topic's fields; ?status=all adds every nation in the master table with its status.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { openData, OPEN_DATA_HEADERS } from '../../lib/stats';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const data = await openData(env.DB, url);
  if ('error' in data) return new Response(JSON.stringify({ error: data.error }), { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8', ...OPEN_DATA_HEADERS } });
  return new Response(JSON.stringify(data.records, null, 1) + '\n', {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...OPEN_DATA_HEADERS,
      ...(data.updated ? { 'Last-Modified': new Date(`${data.updated}T00:00:00Z`).toUTCString() } : {}),
    },
  });
};
