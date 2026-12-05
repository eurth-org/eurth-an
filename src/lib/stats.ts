// ANSO statistics from D1 (HANDOFF.md §4–5): the members with their live figures, and the open data requests.
// The live figure for a nation and indicator is its latest approved row in `figures`.

export const INDICATORS = ['population', 'area_km2', 'gdp_per_capita'] as const;
export type Indicator = (typeof INDICATORS)[number];

export const INDICATOR_LABEL: Record<Indicator | 'capital', string> = {
  population: 'Population',
  area_km2: 'Land area',
  gdp_per_capita: 'GDP per capita',
  capital: 'Capital',
};

export interface Member {
  id: string;
  name: string;
  capital: string | null;
  contributor: string | null;
  iiwiki: string; // IIWiki page title
  population: number | null;
  area_km2: number | null;
  gdp_per_capita: number | null;
}

export interface DataRequest {
  ref: string;
  nation_id: string;
  nation: string;
  kind: 'missing' | 'confirm';
  indicators: (Indicator | 'capital')[];
  note: string | null;
  contributor: string | null;
  iiwiki: string;
  opened_at: string;
}

/** One record of /stats/data.json (null means no data). */
export interface OpenRecord {
  id: string;
  name: string;
  capital: string | null;
  population: number | null;
  area_km2: number | null;
  gdp_per_capita: number | null;
  currency: 'A$';
  contributor: string | null;
  source: string;
}

export async function getMembers(db: D1Database): Promise<Member[]> {
  const { results: nations } = await db
    .prepare(
      `SELECT id, name, capital, contributor, COALESCE(iiwiki_title, name) AS iiwiki
       FROM nations WHERE status = 'member' ORDER BY name COLLATE NOCASE`,
    )
    .all<{ id: string; name: string; capital: string | null; contributor: string | null; iiwiki: string }>();
  const { results: figs } = await db
    .prepare(
      `SELECT f.nation_id, f.indicator, f.value FROM figures f
       WHERE f.id = (SELECT f2.id FROM figures f2 WHERE f2.nation_id = f.nation_id AND f2.indicator = f.indicator
                     ORDER BY f2.approved_at DESC, f2.id DESC LIMIT 1)`,
    )
    .all<{ nation_id: string; indicator: Indicator; value: number }>();
  const live = new Map<string, Partial<Record<Indicator, number>>>();
  for (const f of figs) {
    const row = live.get(f.nation_id) ?? {};
    row[f.indicator] = f.value;
    live.set(f.nation_id, row);
  }
  return nations
    .map((n) => {
      const v = live.get(n.id) ?? {};
      return {
        ...n,
        population: v.population ?? null,
        area_km2: v.area_km2 ?? null,
        gdp_per_capita: v.gdp_per_capita ?? null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

export async function getOpenRequests(db: D1Database): Promise<DataRequest[]> {
  const { results } = await db
    .prepare(
      `SELECT r.ref, r.nation_id, n.name AS nation, r.kind, r.indicators, r.note, n.contributor,
              COALESCE(n.iiwiki_title, n.name) AS iiwiki, r.opened_at
       FROM data_requests r JOIN nations n ON n.id = r.nation_id
       WHERE r.closed_at IS NULL ORDER BY r.ref`,
    )
    .all<Omit<DataRequest, 'indicators'> & { indicators: string }>();
  return results.map((r) => ({ ...r, indicators: r.indicators.split(',') as DataRequest['indicators'] }));
}

export const isComplete = (m: Member) => INDICATORS.every((i) => m[i] != null);

export const toOpenRecord = (m: Member): OpenRecord => ({
  id: m.id,
  name: m.name,
  capital: m.capital,
  population: m.population,
  area_km2: m.area_km2,
  gdp_per_capita: m.gdp_per_capita,
  currency: 'A$',
  contributor: m.contributor,
  source: 'ANSO, national returns',
});

export const iiwikiUrl = (title: string) => `https://iiwiki.com/w/${encodeURIComponent(title.replace(/ /g, '_'))}`;

/** Response headers for the open data: cacheable for five minutes, usable from other sites (the Eurth map). */
export const OPEN_DATA_HEADERS = {
  'Cache-Control': 'public, max-age=300',
  'Access-Control-Allow-Origin': '*',
};
