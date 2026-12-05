// GET /stats/wikitext/<topic>.txt: one topic as a sortable MediaWiki table for IIWiki (paste it into the page).
// Nations without any value for the topic are left out; a missing value is {{No|N/A}}, as in the old sheet.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getNations, getRegistry, OPEN_DATA_HEADERS } from '../../../lib/stats';
import { wikitext } from '../../../lib/stats-view';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const reg = await getRegistry(env.DB);
  const topic = reg.topics.find((t) => t.id === params.topic);
  if (!topic) return new Response(`Unknown topic. Topics: ${reg.topics.map((t) => t.id).join(', ')}.\n`, { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const nations = await getNations(env.DB);
  const text = wikitext(topic, reg.indicators.filter((i) => i.topic_id === topic.id), nations);
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8', ...OPEN_DATA_HEADERS } });
};
