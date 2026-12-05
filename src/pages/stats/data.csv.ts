// GET /stats/data.csv: the open dataset as CSV, for spreadsheets (=IMPORTDATA). An empty cell means no data.
// Same options as data.json: ?topic=<id> and ?status=all.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { openData, OPEN_DATA_HEADERS } from '../../lib/stats';

export const prerender = false;

const cell = (v: unknown) => {
  if (v == null) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const GET: APIRoute = async ({ url }) => {
  const data = await openData(env.DB, url);
  if ('error' in data) return new Response(data.error + '\n', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...OPEN_DATA_HEADERS } });
  const cols = Object.keys(data.records[0] ?? {});
  const csv = [cols.join(','), ...data.records.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n') + '\r\n';
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'inline; filename="anso-member-states.csv"',
      ...OPEN_DATA_HEADERS,
      ...(data.updated ? { 'Last-Modified': new Date(`${data.updated}T00:00:00Z`).toUTCString() } : {}),
    },
  });
};
