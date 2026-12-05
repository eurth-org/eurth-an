// GET /stats/data.csv: the open dataset as CSV, for spreadsheets (=IMPORTDATA). An empty cell means no data.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getMembers, toOpenRecord, OPEN_DATA_HEADERS, type OpenRecord } from '../../lib/stats';

export const prerender = false;

const COLUMNS: (keyof OpenRecord)[] = ['id', 'name', 'capital', 'population', 'area_km2', 'gdp_per_capita', 'currency', 'contributor', 'source'];
const cell = (v: unknown) => {
  if (v == null) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const GET: APIRoute = async () => {
  const rows = (await getMembers(env.DB)).map(toOpenRecord);
  const csv = [COLUMNS.join(','), ...rows.map((r) => COLUMNS.map((c) => cell(r[c])).join(','))].join('\r\n') + '\r\n';
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'inline; filename="anso-member-states.csv"',
      ...OPEN_DATA_HEADERS,
    },
  });
};
