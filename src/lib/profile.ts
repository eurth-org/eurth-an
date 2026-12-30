// The country profile on /stats: every field of a nation in panels (key figures, then one panel per topic), shown
// read-only or as an editor. Shared by the server render, the page script and the submit endpoint (no DOM, no D1),
// so the markup, the parsing of what people type and the list of changes never differ between them.
import { icons, type IconName } from './icons';
import type { Kind, Registry, Value } from './stats';
import { CORE, displayValue, facts, type Row } from './stats-view';
import { RULES, calculate, isCalculated, type Context } from './derive';

export interface Field {
  id: string;
  label: string;
  kind: Kind;
  unit: string | null;
}
export interface Panel {
  id: string;
  label: string;
  icon: IconName;
  ooc: boolean;
  fields: Field[];
}
/** What the profile needs of a nation: its capital and its live values by indicator. */
export type Values = Pick<Row, 'c' | 'f'>;
export interface Change {
  field: Field;
  from: Value | null;
  to: Value | null;
  /** The value stays as it is: the person confirms it for a data request. */
  confirmed?: boolean;
}

export const MAX_TEXT = 200;
const CAPITAL: Field = { id: 'capital', label: 'Capital', kind: 'text', unit: null };
/** Read-only fields that come from elsewhere, with the note shown in the editor. */
export const IMPORTED: Record<string, string> = {
  measured_area_km2: 'Measured from the borders on the Eurth map. It changes when the borders on the map change.',
};
const MEASURED = 'measured_area_km2';
/** Share by which the entered land area differs from the measured one: 0.12 = 12% more. null without both. */
export function areaGap(f: Record<string, Value | null | undefined>) {
  const entered = f.area_km2, measured = f[MEASURED];
  return typeof entered === 'number' && typeof measured === 'number' && measured > 0 ? (entered - measured) / measured : null;
}
export const gapText = (g: number) =>
  Math.abs(g) < 0.0005 ? 'same as entered' : `entered figure is ${Math.abs(g * 100).toLocaleString('en-GB', { maximumFractionDigits: 1 })}% ${g > 0 ? 'larger' : 'smaller'}`;

export const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** A Font Awesome icon as inline SVG, for markup built as a string (the Icon component does the same in .astro). */
export function iconSvg(name: IconName, size = 18) {
  const [w, h, , , path] = icons[name].icon;
  const d = Array.isArray(path) ? path.join(' ') : path;
  return `<svg viewBox="0 0 ${w} ${h}" width="${size}" height="${size}" fill="currentColor" class="an-icon" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
}

/** Key figures first (capital, population, land area, GDP per capita), then every topic with its other indicators. */
export function panels(reg: Registry): Panel[] {
  const toField = (i: Registry['indicators'][number]): Field => ({ id: i.id, label: i.label, kind: i.kind, unit: i.unit });
  // Key figures: capital, population, land area with the measured land area right after it, GDP per capita.
  const core = [...CORE.slice(0, 2), MEASURED, ...CORE.slice(2)].map((id) => reg.indicators.find((i) => i.id === id)).filter((i) => i != null).map(toField);
  return [
    { id: 'key', label: 'Key figures', icon: 'chart-column' as IconName, ooc: false, fields: [CAPITAL, ...core] },
    ...reg.topics.map((t) => ({
      id: t.id,
      label: t.label,
      icon: t.icon as IconName,
      ooc: !!t.ooc,
      fields: reg.indicators.filter((i) => i.topic_id === t.id && !CORE.includes(i.id) && i.id !== MEASURED).map(toField),
    })),
  ].filter((p) => p.fields.length);
}

/** Out-of-character topics (player bookkeeping) are kept by staff and are not edited from the profile. */
export const editablePanels = (reg: Registry) => panels(reg).filter((p) => !p.ooc);
/** Fields people can type in: calculated ones (derive.ts) are left out. */
export const editableFields = (reg: Registry) => editablePanels(reg).flatMap((p) => p.fields).filter((f) => !isCalculated(f.id) && !(f.id in IMPORTED));

export const current = (n: Values, id: string): Value | null => (id === 'capital' ? n.c : (n.f[id] ?? null));

/** Unit shown next to a label: "(A$)", "(km²)", "(% of GDP)". */
const unitOf = (f: Field) => (f.kind === 'money' ? 'A$' : f.unit ?? (f.kind === 'percent' ? '%' : null));

/** A value as text, or null for no data. */
export const shown = (f: Field, v: Value | null): string | null => (f.id === 'capital' ? (v == null ? null : String(v)) : displayValue(f, v));

/** What a person typed, as a value: '' means no data. Numbers may carry spaces, commas, "A$" or "%". */
export function parseField(f: Field, raw: string): { ok: true; value: Value | null } | { ok: false; error: string } {
  const t = raw.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  if (!t) return { ok: true, value: null };
  if (f.kind === 'text') {
    return t.length > MAX_TEXT ? { ok: false, error: `Keep this under ${MAX_TEXT} characters.` } : { ok: true, value: t };
  }
  const n = Number(t.replace(/A\$|%|[\s,_]/g, ''));
  if (!Number.isFinite(n) || n < 0 || n > 1e16) {
    return { ok: false, error: `Enter a number, for example ${f.kind === 'percent' ? '12.5' : '1250000'}.` };
  }
  return { ok: true, value: n };
}

const same = (a: Value | null, b: Value | null) => (a == null ? b == null : b != null && String(a).trim() === String(b).trim());

/** One field: has the person changed it, and is what they typed valid? */
export function fieldState(f: Field, n: Values, raw: string): { error: string | null; change: Change | null } {
  const from = current(n, f.id);
  // Untouched stays untouched, even where the record holds text in a number field ("about 2 million").
  if (from != null && raw.trim() === String(from).trim()) return { error: null, change: null };
  const p = parseField(f, raw);
  return p.ok ? { error: null, change: same(from, p.value) ? null : { field: f, from, to: p.value } } : { error: p.error, change: null };
}

/** All changes in a draft (field id → typed text). Fields left out of the draft are unchanged. */
export function diff(fields: Field[], n: Values, draft: Record<string, string>) {
  const changes: Change[] = [];
  const errors: Record<string, string> = {};
  for (const f of fields) {
    if (!(f.id in draft)) continue;
    const s = fieldState(f, n, draft[f.id]);
    if (s.error) errors[f.id] = s.error;
    else if (s.change) changes.push(s.change);
  }
  return { changes, errors };
}

/** Values the person confirms as correct: only fields a data request asks about, with a value they did not change. */
export function confirmations(fields: Field[], n: Values, ids: string[], asked: string[], changes: Change[]): Change[] {
  return fields
    .filter((f) => ids.includes(f.id) && asked.includes(f.id) && !changes.some((c) => c.field.id === f.id) && current(n, f.id) != null)
    .map((f) => ({ field: f, from: current(n, f.id), to: current(n, f.id), confirmed: true }));
}

/** Calculated values as they would be with the draft: changed inputs count, invalid ones are ignored. */
export function preview(reg: Registry, n: Values, draft: Record<string, string>, ctx: Context): Record<string, Value | null> {
  const f: Record<string, Value | null | undefined> = { ...n.f, capital: n.c };
  for (const field of editableFields(reg)) {
    if (!(field.id in draft)) continue;
    const p = parseField(field, draft[field.id]);
    if (p.ok) f[field.id] = p.value;
  }
  return Object.fromEntries(Object.keys(RULES).map((id) => [id, calculate(id, f, ctx) ?? n.f[id] ?? null]));
}

/** Calculated values that a draft would change, for the review step and the staff card. */
export function calcChanges(reg: Registry, n: Values, draft: Record<string, string>, ctx: Context): Change[] {
  const after = preview(reg, n, draft, ctx);
  return panels(reg)
    .flatMap((p) => p.fields)
    .filter((f) => isCalculated(f.id) && !same(n.f[f.id] ?? null, after[f.id]))
    .map((f) => ({ field: f, from: n.f[f.id] ?? null, to: after[f.id] }));
}

const ND = '<span class="an-nodata">No data</span>';

/** The state line under an input: what it was, or what is wrong. */
export function stateHtml(st: ReturnType<typeof fieldState>) {
  if (st.error) return `${iconSvg('circle-info', 13)}<span>${esc(st.error)}</span>`;
  if (st.change) {
    const was = shown(st.change.field, st.change.from);
    return `${iconSvg('pen-to-square', 13)}<span>Changed. Was: ${was == null ? 'no data' : esc(was)}</span>`;
  }
  return '';
}

function viewPanel(p: Panel, n: Values, rows: Row[], r: Row | null, ctx: Context) {
  let items: string[];
  let empty = 0;
  if (p.id === 'key' && r) {
    // Key figures keep their ranks, plus density and GDP, which ANSO derives from them.
    items = [
      `<div><dt>Capital</dt><dd><span class="an-pf-v">${r.c == null ? ND : esc(r.c)}</span></dd></div>`,
      ...facts(rows, r).flatMap((f) => {
        const row = `<div><dt>${esc(f.label)}</dt><dd><span class="an-pf-v">${f.value == null ? ND : esc(f.value)}</span><span class="an-pf-rank">${esc(f.rank)}</span></dd></div>`;
        const m = r.f[MEASURED];
        if (f.label !== 'Land area' || typeof m !== 'number') return [row];
        const g = areaGap(r.f);
        return [row, `<div class="an-pf-measured"><dt>Measured on the map</dt><dd><span class="an-pf-v">${esc(`${m.toLocaleString('en-GB')} km²`)}</span><span class="an-pf-rank">${g == null ? 'no land area entered' : esc(gapText(g))}</span></dd></div>`];
      }),
    ];
  } else {
    items = p.fields.flatMap((f) => {
      const t = shown(f, current(n, f.id));
      if (t == null) {
        empty++;
        return [];
      }
      const calc = isCalculated(f.id) && calculate(f.id, n.f, ctx) != null ? `<span class="an-pf-rank">calculated</span>` : '';
      return [`<div><dt>${esc(f.label)}</dt><dd><span class="an-pf-v">${esc(t)}</span>${calc}</dd></div>`];
    });
  }
  if (!items.length) return '';
  const more = empty ? `<p class="an-pf-more">${empty} more ${empty === 1 ? 'field has' : 'fields have'} no data.</p>` : '';
  return `<section class="an-st-card an-pf-panel"><h3 class="an-pf-h">${iconSvg(p.icon)}<span>${esc(p.label)}${p.ooc ? ' <span class="an-pf-ooc">(out of character)</span>' : ''}</span></h3><dl class="an-pf-list">${items.join('')}</dl>${more}</section>`;
}

/** A calculated field in the editor: its value (updated while the person types) and the rule behind it. */
export const calcValueHtml = (f: Field, v: Value | null) => {
  const t = shown(f, v);
  return t == null ? ND : esc(t);
};
function calcField(f: Field, n: Values) {
  const unit = unitOf(f);
  return `<div class="an-pf-field is-calc" data-calc="${f.id}">
<span class="an-label"><span class="an-label-text">${esc(f.label)}${unit ? ` <span class="an-pf-unit">(${esc(unit)})</span>` : ''}</span></span>
<output class="an-pf-calc" id="pf-${f.id}" aria-describedby="pf-${f.id}-s">${calcValueHtml(f, current(n, f.id))}</output>
<span id="pf-${f.id}-s" class="an-pf-state">${iconSvg('calculator', 13)}<span>${esc(RULES[f.id].note)}</span></span>
</div>`;
}

function importedField(f: Field, n: Values) {
  const unit = unitOf(f);
  return `<div class="an-pf-field is-calc">
<span class="an-label"><span class="an-label-text">${esc(f.label)}${unit ? ` <span class="an-pf-unit">(${esc(unit)})</span>` : ''}</span></span>
<output class="an-pf-calc" id="pf-${f.id}" aria-describedby="pf-${f.id}-s">${calcValueHtml(f, current(n, f.id))}</output>
<span id="pf-${f.id}-s" class="an-pf-state">${iconSvg('map', 13)}<span>${esc(IMPORTED[f.id])}</span></span>
</div>`;
}

function editPanel(p: Panel, n: Values, draft: Record<string, string>, asked: string[]) {
  const fields = p.fields.map((f) => {
    if (isCalculated(f.id)) return calcField(f, n);
    if (f.id in IMPORTED) return importedField(f, n);
    const from = current(n, f.id);
    const raw = f.id in draft ? draft[f.id] : from == null ? '' : String(from);
    const st = fieldState(f, n, raw);
    const unit = unitOf(f);
    const id = `pf-${f.id}`;
    return `<div class="an-pf-field${st.change ? ' is-changed' : ''}${st.error ? ' is-invalid' : ''}" data-field="${f.id}">
<label class="an-label" for="${id}"><span class="an-label-text">${esc(f.label)}${unit ? ` <span class="an-pf-unit">(${esc(unit)})</span>` : ''}</span>${from == null ? ND : ''}</label>
<input id="${id}" name="${f.id}" class="an-field" value="${esc(raw)}"${f.kind === 'text' ? ` maxlength="${MAX_TEXT}"` : ' inputmode="decimal"'} autocomplete="off" placeholder="${from == null ? 'Add a value' : ''}" aria-describedby="${id}-s"${st.error ? ' aria-invalid="true"' : ''} />
<span id="${id}-s" class="an-pf-state" aria-live="polite">${stateHtml(st)}</span>${
      asked.includes(f.id) && from != null
        ? `\n<label class="an-pf-confirm"><input type="checkbox" value="${f.id}" data-confirm${st.change || st.error ? ' disabled' : ''} /><span>ANSO asks: this value is correct</span></label>`
        : ''
    }
</div>`;
  });
  return `<fieldset class="an-st-card an-pf-panel"><legend class="an-pf-h">${iconSvg(p.icon)}<span>${esc(p.label)}</span></legend>${fields.join('')}</fieldset>`;
}

/** The panels of a nation's profile. View: values only, topics without data listed after. Edit: every field. */
export function profileHtml(reg: Registry, rows: Row[], r: Row, mode: 'view' | 'edit', ctx: Context, draft: Record<string, string> = {}, asked: string[] = []) {
  if (mode === 'edit') return { grid: editablePanels(reg).map((p) => editPanel(p, r, draft, asked)).join(''), empty: '' };
  const ps = panels(reg);
  const html = ps.map((p) => ({ p, h: viewPanel(p, r, rows, r, ctx) }));
  const missing = html.filter((x) => !x.h).map((x) => x.p.label);
  return {
    grid: html.map((x) => x.h).join(''),
    empty: missing.length ? `No data yet on ${missing.join(', ')}. Select “Edit this profile” to add what you know.` : '',
  };
}

/** The changes as the sender sees them before confirming. */
export function changesHtml(changes: Change[], decided = false) {
  const now = decided ? 'Before' : 'Now';
  return changes
    .map((c) => {
      const from = shown(c.field, c.from);
      const to = shown(c.field, c.to);
      if (c.confirmed) return `<li><span class="an-pf-cl">${esc(c.field.label)}</span><span class="an-pf-from"><span class="an-pf-tag">${now}</span>${esc(from ?? '')}</span><span class="an-pf-arrow" aria-hidden="true">=</span><span class="an-pf-to">${iconSvg('circle-check', 14)} Confirmed as correct</span></li>`;
      return `<li><span class="an-pf-cl">${esc(c.field.label)}</span><span class="an-pf-from"><span class="an-pf-tag">${now}</span>${from == null ? ND : esc(from)}</span><span class="an-pf-arrow" aria-hidden="true">→</span><span class="an-pf-to"><span class="an-pf-tag">New</span>${to == null ? `${ND} <span class="an-pf-remove">(remove)</span>` : esc(to)}</span></li>`;
    })
    .join('');
}
