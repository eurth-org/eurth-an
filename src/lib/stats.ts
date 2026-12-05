// ANSO statistics from D1 (HANDOFF.md §4–5): the master table of nations, topics and indicators.
// Every value is a row in `figures`; the live value for a nation and indicator is its latest approved row.

export const INDICATORS = ['population', 'area_km2', 'gdp_per_capita'] as const;
export type Indicator = (typeof INDICATORS)[number];

export const INDICATOR_LABEL: Record<string, string> = {
  population: 'Population',
  area_km2: 'Land area',
  gdp_per_capita: 'GDP per capita',
  capital: 'Capital',
};

export type Kind = 'number' | 'money' | 'percent' | 'text';
export type Value = number | string;

export interface Topic {
  id: string;
  label: string;
  icon: string;
  description: string | null;
  ooc: number;
}

export interface IndicatorDef {
  id: string;
  topic_id: string;
  label: string;
  kind: Kind;
  unit: string | null;
}

export interface Registry {
  topics: Topic[];
  indicators: IndicatorDef[];
}

export interface Nation {
  id: string;
  name: string;
  status: 'member' | 'npc' | 'unverified' | 'former';
  capital: string | null;
  contributor: string | null;
  iiwiki: string; // IIWiki page title
  facts: Record<string, Value>;
  population: number | null;
  area_km2: number | null;
  gdp_per_capita: number | null;
}
export type Member = Nation;

export interface DataRequest {
  ref: string;
  nation_id: string;
  nation: string;
  kind: 'missing' | 'confirm';
  indicators: string[];
  note: string | null;
  contributor: string | null;
  iiwiki: string;
  opened_at: string;
}

export async function getRegistry(db: D1Database): Promise<Registry> {
  const [topics, indicators] = await db.batch([
    db.prepare('SELECT id, label, icon, description, ooc FROM topics ORDER BY sort'),
    db.prepare('SELECT id, topic_id, label, kind, unit FROM indicators ORDER BY sort'),
  ]);
  return { topics: topics.results as unknown as Topic[], indicators: indicators.results as unknown as IndicatorDef[] };
}

/** Nations with their live values. Members only unless `all` is set. */
export async function getNations(db: D1Database, all = false): Promise<Nation[]> {
  const [nations, figs] = await db.batch([
    db.prepare(
      `SELECT id, name, status, capital, contributor, COALESCE(iiwiki_title, name) AS iiwiki FROM nations
       ${all ? '' : "WHERE status = 'member'"}`,
    ),
    db.prepare(
      `SELECT f.nation_id, f.indicator, f.value, f.value_text FROM figures f
       WHERE f.id = (SELECT f2.id FROM figures f2 WHERE f2.nation_id = f.nation_id AND f2.indicator = f.indicator
                     ORDER BY f2.approved_at DESC, f2.id DESC LIMIT 1)`,
    ),
  ]);
  const live = new Map<string, Record<string, Value>>();
  for (const f of figs.results as { nation_id: string; indicator: string; value: number | null; value_text: string | null }[]) {
    const row = live.get(f.nation_id) ?? {};
    row[f.indicator] = (f.value_text ?? f.value) as Value;
    live.set(f.nation_id, row);
  }
  const num = (v: Value | undefined) => (typeof v === 'number' ? v : null);
  return (nations.results as Omit<Nation, 'facts' | 'population' | 'area_km2' | 'gdp_per_capita'>[])
    .map((n) => {
      const facts = live.get(n.id) ?? {};
      return {
        ...n,
        facts,
        population: num(facts.population),
        area_km2: num(facts.area_km2),
        gdp_per_capita: num(facts.gdp_per_capita),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

export const getMembers = (db: D1Database) => getNations(db, false);

export async function getOpenRequests(db: D1Database): Promise<DataRequest[]> {
  const { results } = await db
    .prepare(
      `SELECT r.ref, r.nation_id, n.name AS nation, r.kind, r.indicators, r.note, n.contributor,
              COALESCE(n.iiwiki_title, n.name) AS iiwiki, r.opened_at
       FROM data_requests r JOIN nations n ON n.id = r.nation_id
       WHERE r.closed_at IS NULL ORDER BY r.ref`,
    )
    .all<Omit<DataRequest, 'indicators'> & { indicators: string }>();
  return results.map((r) => ({ ...r, indicators: r.indicators.split(',') }));
}

export const isComplete = (m: Nation) => INDICATORS.every((i) => m[i] != null);

export const iiwikiUrl = (title: string) => `https://iiwiki.com/w/${encodeURIComponent(title.replace(/ /g, '_'))}`;

/**
 * One record of the open data (JSON and CSV). The core fields come first and keep their names for the Eurth map;
 * every other indicator follows as its own field. null means no data.
 */
export function toOpenRecord(n: Nation, reg: Registry, opts: { topic?: string; withStatus?: boolean } = {}) {
  const inds = reg.indicators.filter((i) => !opts.topic || i.topic_id === opts.topic);
  const rec: Record<string, Value | null> = { id: n.id, name: n.name };
  if (opts.withStatus) rec.status = n.status;
  if (!opts.topic) {
    rec.capital = n.capital;
    rec.population = n.population;
    rec.area_km2 = n.area_km2;
    rec.gdp_per_capita = n.gdp_per_capita;
    rec.currency = 'A$';
    rec.contributor = n.contributor;
    rec.source = 'ANSO, national returns';
  }
  for (const i of inds) if (!(i.id in rec)) rec[i.id] = n.facts[i.id] ?? null;
  return rec;
}

/** Shared query options of /stats/data.json and .csv: ?topic=<id> and ?status=all. */
export async function openData(db: D1Database, url: URL) {
  const reg = await getRegistry(db);
  const topic = url.searchParams.get('topic') ?? undefined;
  if (topic && !reg.topics.some((t) => t.id === topic)) return { error: `Unknown topic "${topic}". Topics: ${reg.topics.map((t) => t.id).join(', ')}.` };
  const all = url.searchParams.get('status') === 'all';
  const nations = await getNations(db, all);
  return { records: nations.map((n) => toOpenRecord(n, reg, { topic, withStatus: all })) };
}

/** Response headers for the open data: cacheable for five minutes, usable from other sites (the Eurth map). */
export const OPEN_DATA_HEADERS = {
  'Cache-Control': 'public, max-age=300',
  'Access-Control-Allow-Origin': '*',
};
