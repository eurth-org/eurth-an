// Calculated indicators: values ANSO works out from other figures instead of asking for them (owner, 2026-12-06).
// Applied when nations are read from D1, so /stats, the topic tables, the wikitext and the open data all show the
// same result. A calculated value replaces any stored one once its inputs are known; until then the stored value
// (if any) stays. People never type a calculated value: the profile editor shows it read-only and recalculates it
// while they edit the inputs. No DOM, no D1.
import type { Value } from './stats';

type Facts = Record<string, Value | null | undefined>;
export interface Rule {
  /** Indicators the value is calculated from (all required unless listed in `optional`). */
  inputs: string[];
  optional?: string[];
  /** Plain-language rule, shown in the editor: "Calculated from …". */
  note: string;
  calc: (f: Facts, ctx: Context) => Value | null;
}
export interface Context {
  /** Sub-continent → its continent, where every nation that names both agrees. */
  continentOf: Map<string, string>;
}

const num = (v: Value | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const round = (v: number, dec: number) => Math.round(v * 10 ** dec) / 10 ** dec;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** UNDP Human Development Index (2010 method): geometric mean of the health, education and income indices.
 *  GDP per capita in A$ stands in for gross national income per head. */
export function hdi(lifeExpectancy: number, expectedSchooling: number, meanSchooling: number, gdpPerCapita: number) {
  const health = clamp01((lifeExpectancy - 20) / (85 - 20));
  const education = (clamp01(meanSchooling / 15) + clamp01(expectedSchooling / 18)) / 2;
  const income = clamp01((Math.log(Math.max(gdpPerCapita, 100)) - Math.log(100)) / (Math.log(75000) - Math.log(100)));
  return round(Math.cbrt(health * education * income), 3);
}

/** "16.67 CMY = A$1": how many units of the currency buy one Adapton Solidus. */
function rateText(value: number, code: string | null) {
  const units = 1 / value;
  const shown = units >= 100 ? Math.round(units).toLocaleString('en-GB') : units.toLocaleString('en-GB', { maximumSignificantDigits: 4 });
  return `${shown} ${code ?? (shown === '1' ? 'unit' : 'units')} = A$1`;
}

export const RULES: Record<string, Rule> = {
  total_area_km2: {
    inputs: ['area_km2', 'water_area_km2'],
    note: 'Calculated: land area + water area.',
    calc: (f) => num(f.area_km2)! + num(f.water_area_km2)!,
  },
  water_pct: {
    inputs: ['area_km2', 'water_area_km2'],
    note: 'Calculated: water area ÷ (land area + water area).',
    calc: (f) => {
      const total = num(f.area_km2)! + num(f.water_area_km2)!;
      return total > 0 ? round((num(f.water_area_km2)! / total) * 100, 2) : null;
    },
  },
  hdi: {
    inputs: ['life_expectancy', 'expected_schooling', 'mean_schooling', 'gdp_per_capita'],
    note: 'Calculated (UN method) from life expectancy, expected and mean years of schooling, and GDP per capita.',
    calc: (f) => hdi(num(f.life_expectancy)!, num(f.expected_schooling)!, num(f.mean_schooling)!, num(f.gdp_per_capita)!),
  },
  armed_forces_personnel: {
    inputs: ['military_active', 'military_reserve', 'military_paramilitary'],
    optional: ['military_paramilitary'],
    note: 'Calculated: active + reserve + paramilitary.',
    calc: (f) => num(f.military_active)! + num(f.military_reserve)! + (num(f.military_paramilitary) ?? 0),
  },
  defence_pct_budget: {
    inputs: ['defence_pct_gdp', 'budget_pct_gdp'],
    note: 'Calculated: defence spending (% of GDP) ÷ government budget (% of GDP).',
    calc: (f) => (num(f.budget_pct_gdp)! > 0 ? round((num(f.defence_pct_gdp)! / num(f.budget_pct_gdp)!) * 100, 2) : null),
  },
  continent: {
    inputs: ['subcontinent'],
    note: 'Calculated from the sub-continent.',
    calc: (f, ctx) => (typeof f.subcontinent === 'string' ? (ctx.continentOf.get(f.subcontinent.trim()) ?? null) : null),
  },
  currency_rate: {
    inputs: ['currency_value_as', 'currency_code'],
    optional: ['currency_code'],
    note: 'Calculated from the value of one unit in A$.',
    calc: (f) => (num(f.currency_value_as)! > 0 ? rateText(num(f.currency_value_as)!, typeof f.currency_code === 'string' ? f.currency_code : null) : null),
  },
};

export const isCalculated = (id: string) => id in RULES;

/** Sub-continents that belong to one continent only, learnt from every nation that names both. */
export function continentMap(all: Facts[]): Map<string, string> {
  const seen = new Map<string, Set<string>>();
  for (const f of all) {
    if (typeof f.subcontinent !== 'string' || typeof f.continent !== 'string') continue;
    const k = f.subcontinent.trim();
    if (!seen.has(k)) seen.set(k, new Set());
    seen.get(k)!.add(f.continent.trim());
  }
  return new Map([...seen].filter(([, s]) => s.size === 1).map(([k, s]) => [k, [...s][0]]));
}

/** The value a rule gives for these facts, or null if an input is missing. */
export function calculate(id: string, f: Facts, ctx: Context): Value | null {
  const r = RULES[id];
  if (!r || r.inputs.some((i) => !r.optional?.includes(i) && (f[i] == null || f[i] === ''))) return null;
  return r.calc(f, ctx);
}

/** Apply every rule to a nation's facts: calculated values replace stored ones. Returns the ids it calculated. */
export function applyRules(f: Facts, ctx: Context): string[] {
  const done: string[] = [];
  for (const id of Object.keys(RULES)) {
    const v = calculate(id, f, ctx);
    if (v != null) {
      f[id] = v;
      done.push(id);
    }
  }
  return done;
}
