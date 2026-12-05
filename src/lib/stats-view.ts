// Display logic for /stats, shared by the server render and the page script (no DOM, no D1).
import type { IconName } from './icons';

export type MetricKey = 'p' | 'a' | 'd' | 'g';

/** Compact record sent to the page script. */
export interface Row {
  id: string;
  n: string; // name
  c: string | null; // capital
  p: number | null; // population
  a: number | null; // land area, km²
  d: number | null; // density, people per km²
  g: number | null; // GDP per capita, A$
  by: string | null; // main contributor
  wiki: string; // IIWiki URL
}

export const METRICS: Record<MetricKey, { label: string; title: string; icon: IconName; abbr?: string }> = {
  p: { label: 'Population', title: 'Population by nation', icon: 'people-group' },
  a: { label: 'Land area', title: 'Land area by nation (km²)', icon: 'ruler-combined' },
  d: { label: 'Density', title: 'Population density (people per km²)', icon: 'users' },
  g: { label: 'GDP per capita', title: 'GDP per capita by nation (A$, Adapton Solidus)', icon: 'money-bill-wave' },
};

export const STEPS = 5; // map scale --an-map-1 … --an-map-5 (CLAUDE.md)

export const fmt = (v: number | null, dec = 0) =>
  v == null ? null : v.toLocaleString('en-GB', { maximumFractionDigits: dec, minimumFractionDigits: 0 });
export const money = (v: number | null) => (v == null ? null : `A$${fmt(v)}`);
export const short = (v: number) =>
  v >= 1e9 ? `${(v / 1e9).toFixed(1)} bn` : v >= 1e6 ? `${(v / 1e6).toFixed(1)} m` : v >= 1e3 ? `${Math.round(v / 1e3)}k` : `${Math.round(v)}`;

export const valueText = (k: MetricKey, v: number | null) =>
  v == null ? null : k === 'g' ? money(v) : k === 'd' ? `${fmt(v, 1)} per km²` : k === 'a' ? `${fmt(v)} km²` : fmt(v);

/** Quintile cut points for a metric: 4 cuts give 5 colour steps. */
export function cuts(rows: Row[], k: MetricKey): number[] {
  const vals = rows.map((r) => r[k]).filter((v): v is number => v != null).sort((x, y) => x - y);
  if (!vals.length) return [];
  const q = (f: number) => vals[Math.min(vals.length - 1, Math.floor(f * vals.length))];
  return [q(0.2), q(0.4), q(0.6), q(0.8)];
}

/** 0–4 for a value, -1 for no data. */
export const stepOf = (c: number[], v: number | null) => (v == null ? -1 : c.filter((x) => v >= x).length);

export function legend(c: number[], k: MetricKey): string[] {
  if (c.length < 4) return [];
  const cur = k === 'g' ? 'A$' : '';
  return [
    `under ${cur}${short(c[0])}`,
    `${cur}${short(c[0])} to ${cur}${short(c[1])}`,
    `${cur}${short(c[1])} to ${cur}${short(c[2])}`,
    `${cur}${short(c[2])} to ${cur}${short(c[3])}`,
    `${cur}${short(c[3])} and more`,
  ];
}

/** "rank 3 of 96" among nations with a value, highest first. */
export function rank(rows: Row[], id: string, k: MetricKey): string {
  const list = rows.filter((r) => r[k] != null).sort((x, y) => (y[k] as number) - (x[k] as number));
  const i = list.findIndex((r) => r.id === id);
  return i < 0 ? 'not ranked' : `rank ${i + 1} of ${list.length}`;
}

/** Tile label: "Islands" shortened, one long word cut at 10 letters so it fits a 96px tile. */
export const tileLabel = (name: string) => {
  const s = name.replace(/\bIslands\b/, 'Is.');
  return !s.includes(' ') && s.length > 11 ? `${s.slice(0, 10)}.` : s;
};

/** Profile rows: label, value (null = No data), rank or note. */
export function facts(rows: Row[], r: Row) {
  return [
    { label: 'Population', value: fmt(r.p), rank: rank(rows, r.id, 'p') },
    { label: 'Land area', value: r.a == null ? null : `${fmt(r.a)} km²`, rank: rank(rows, r.id, 'a') },
    { label: 'Density', value: r.d == null ? null : `${fmt(r.d, 1)} per km²`, rank: rank(rows, r.id, 'd') },
    { label: 'GDP per capita', value: money(r.g), rank: rank(rows, r.id, 'g') },
    {
      label: 'GDP (nominal)',
      value: r.p != null && r.g != null ? money(r.p * r.g) : null,
      rank: r.p != null && r.g != null ? 'population × GDP per capita' : 'needs GDP per capita',
    },
  ];
}

/** The record as it appears in /stats/data.json. */
export const record = (r: Row) => ({
  id: r.id,
  name: r.n,
  capital: r.c,
  population: r.p,
  area_km2: r.a,
  gdp_per_capita: r.g,
  currency: 'A$',
  contributor: r.by,
  source: 'ANSO, national returns',
});

/** Contact form link that asks ANSO staff to update or confirm figures (until login arrives in phase 4). */
export const suggestUrl = (name: string, fields?: string[]) =>
  `/contact?${new URLSearchParams({ topic: 'Statistics and data', about: name, ...(fields?.length ? { fields: fields.join(', ') } : {}) })}`;
