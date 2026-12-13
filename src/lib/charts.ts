// Charts for /stats: horizontal bars, pie, treemap, and the tile grid as a picture. Every function returns an SVG string,
// so the chart on the page and the downloaded file come from the same code (see chart-export.ts). Colours are literal
// hex values, because a downloaded SVG has no access to the page's custom properties.
import { METRICS, cuts, fmt, legend, money, short, stepOf, tileLabel, valueText, type MetricKey, type Row } from './stats-view';

export type ChartView = 'tiles' | 'bar' | 'pie' | 'treemap';
/** The figures on the switch, plus 't': total GDP, which stands in for GDP per capita where parts of a whole are shown. */
export type FigureKey = MetricKey | 't';

/** Categorical colours for the eight largest nations, in fixed order. Checked for colour blindness (neighbours at least
 *  ΔE 11 apart) and never the only cue: slices carry a number, tiles a name. A ninth colour is not allowed: see TOP. */
export const PALETTE = ['#5165E7', '#E8752A', '#0E9C9C', '#E0A100', '#B8468F', '#3D4DB0', '#4FA3E0', '#B5452F'];
export const TOP = PALETTE.length;
const INK = { text: '#1B2430', muted: '#4A5468', navy: '#1E2766', blue: '#5165E7', line: '#D5DAEC', soft: '#E3E7F5' };
const OTHERS = '#CDD2DE';
const REST = '#DDE2FA'; // treemap tiles outside the top eight
const MAP = ['#E6E9FC', '#BCC4F6', '#8C99EF', '#5165E7', '#26318F'];
const NODATA = { bg: '#FCE4DF', fg: '#8A2C1F', line: '#B5452F' };
const SANS = "'Public Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
const SERIF = "'Source Serif 4', Georgia, 'Times New Roman', serif";

export interface Item {
  id: string;
  name: string;
  value: number;
  /** Place among all nations with a value, highest first. */
  rank: number;
  /** Part of the total, 0–1. Only meaningful when the figure is additive. */
  share: number;
  color?: string;
  /** Set on "Others": the nations it stands for. */
  group?: Item[];
}
export interface Data {
  figure: FigureKey;
  items: Item[]; // highest first
  total: number;
  none: string[]; // names of nations without a value
}

// --- Data -------------------------------------------------------------------------------------------------------------
export const OTHERS_ID = '_others';
export const additive = (k: FigureKey) => k === 'p' || k === 'a' || k === 't';
/** Pie and treemap show parts of a whole. GDP per capita has no whole, so they use total GDP; density has no stand-in. */
export const figureFor = (view: ChartView, k: MetricKey): FigureKey | null =>
  view !== 'pie' && view !== 'treemap' ? k : k === 'g' ? 't' : k === 'd' ? null : k;

export const figureTitle = (k: FigureKey) => (k === 't' ? 'GDP by nation (A$, Adapton Solidus)' : METRICS[k].title);
export const figureName = (k: FigureKey) => (k === 't' ? 'GDP (nominal)' : METRICS[k].label);
const valueOf = (r: Row, k: FigureKey) => (k === 't' ? (r.p != null && r.g != null ? r.p * r.g : null) : r[k]);
export const full = (k: FigureKey, v: number) => (k === 't' ? money(Math.round(v)) : valueText(k, v)) as string;
export const compact = (k: FigureKey, v: number) =>
  k === 'd' ? (fmt(v, v < 100 ? 1 : 0) as string) : k === 'g' ? (money(v) as string) : k === 't' ? `A$${short(v)}` : short(v);
export const percent = (share: number) => (share > 0 && share < 0.001 ? 'under 0.1%' : `${(share * 100).toFixed(1)}%`);

export function dataFor(rows: Row[], figure: FigureKey): Data {
  const known = rows.flatMap((r) => {
    const value = valueOf(r, figure);
    return value == null ? [] : [{ id: r.id, name: r.n, value }];
  });
  known.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'en'));
  const total = known.reduce((s, x) => s + x.value, 0);
  return {
    figure,
    total,
    items: known.map((x, i) => ({ ...x, rank: i + 1, share: total ? x.value / total : 0, color: PALETTE[i] })),
    none: rows.filter((r) => valueOf(r, figure) == null).map((r) => r.n).sort((a, b) => a.localeCompare(b, 'en')),
  };
}

/** The first `keep` nations, and one "Others" for the rest (never an "Others" of a single nation). */
export function grouped(d: Data, keep: number): Item[] {
  if (d.items.length <= keep + 1) return d.items;
  const group = d.items.slice(keep);
  const value = group.reduce((s, x) => s + x.value, 0);
  return [...d.items.slice(0, keep), { id: OTHERS_ID, name: `Others (${group.length})`, value, rank: 0, share: value / d.total, color: OTHERS, group }];
}

// --- Drawing helpers --------------------------------------------------------------------------------------------------
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
const n = (v: number) => String(Math.round(v * 100) / 100);

let pen: CanvasRenderingContext2D | null = null;
function width(text: string, size: number, weight: number): number {
  pen ??= document.createElement('canvas').getContext('2d');
  if (!pen) return text.length * size * 0.6;
  pen.font = `${weight} ${size}px ${SANS}`;
  return pen.measureText(text).width;
}
/** The text, shortened with "…" until it fits; '' when not even three letters fit. */
function fit(text: string, max: number, size: number, weight: number): string {
  if (width(text, size, weight) <= max) return text;
  for (let i = text.length - 1; i >= 3; i--) {
    const t = `${text.slice(0, i).trimEnd()}…`;
    if (width(t, size, weight) <= max) return t;
  }
  return '';
}

interface TextOpts { size?: number; weight?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; serif?: boolean }
const text = (x: number, y: number, s: string, { size = 13, weight = 400, fill = INK.text, anchor = 'start', serif = false }: TextOpts = {}) =>
  `<text x="${n(x)}" y="${n(y)}" font-family="${serif ? SERIF : SANS}" font-size="${size}" font-weight="${weight}" fill="${fill}"${anchor === 'start' ? '' : ` text-anchor="${anchor}"`}>${esc(s)}</text>`;

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** White or near-black text, whichever has more contrast on the fill. */
export const inkOn = (hex: string) => (1.05 / (luminance(hex) + 0.05) >= (luminance(hex) + 0.05) / (luminance(INK.text) + 0.05) ? '#FFFFFF' : INK.text);

export const describe = (d: Data, x: Item) =>
  `${x.name}: ${full(d.figure, x.value)}${additive(d.figure) ? `, ${percent(x.share)} of the total` : ''}${x.group ? '' : `, rank ${x.rank} of ${d.items.length}`}`;

/** One hoverable, focusable shape. "Others" opens nothing, so it is an image, not a button. */
const mark = (d: Data, x: Item, inner: string) =>
  `<g class="an-ch-mark" data-id="${esc(x.id)}" tabindex="0" role="${x.group ? 'img' : 'button'}" aria-label="${esc(describe(d, x))}">${inner}</g>`;

export interface Drawing { w: number; h: number; body: string }

// --- Horizontal bars --------------------------------------------------------------------------------------------------
export function bars(d: Data, items: Item[], w: number): Drawing {
  const row = 28, bar = 16;
  const nameW = Math.min(w * 0.36, Math.max(0, ...items.map((x) => width(x.name, 13, 400)))) + 10;
  const valueW = Math.max(0, ...items.map((x) => width(compact(d.figure, x.value), 13, 600))) + 8;
  const max = Math.max(...items.map((x) => x.value), 0) || 1;
  const plot = Math.max(20, w - nameW - valueW);
  const body = items
    .map((x, i) => {
      const y = i * row, len = Math.max(2, (x.value / max) * plot), r = Math.min(4, len / 2), top = y + (row - bar) / 2;
      const path = `M${n(nameW)} ${top}h${n(len - r)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r)}v${n(bar - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(r)}h${n(r - len)}z`;
      return mark(d, x,
        `<rect class="an-ch-hit" x="0" y="${y}" width="${n(w)}" height="${row}" rx="4" fill="#FFFFFF" fill-opacity="0"/>` +
        text(nameW - 10, y + 18.5, fit(x.name, nameW - 10, 13, 400), { anchor: 'end' }) +
        `<path class="an-ch-fill" d="${path}" fill="${INK.blue}"/>` +
        text(nameW + len + 8, y + 18.5, compact(d.figure, x.value), { weight: 600 }));
    })
    .join('');
  return { w, h: items.length * row, body };
}

// --- Pie (a ring, with the total in the middle) -----------------------------------------------------------------------
export function pie(d: Data, items: Item[], size: number): Drawing {
  const c = size / 2, R = c - 4, r = R * 0.56;
  const pt = (rad: number, a: number) => `${n(c + rad * Math.sin(a))} ${n(c - rad * Math.cos(a))}`;
  let a0 = 0;
  const body = items
    .map((x, i) => {
      const a1 = a0 + Math.min(x.share, 0.9999) * 2 * Math.PI;
      const big = a1 - a0 > Math.PI ? 1 : 0;
      const path = `M${pt(R, a0)}A${n(R)} ${n(R)} 0 ${big} 1 ${pt(R, a1)}L${pt(r, a1)}A${n(r)} ${n(r)} 0 ${big} 0 ${pt(r, a0)}Z`;
      const mid = (a0 + a1) / 2, lr = (R + r) / 2, lx = c + lr * Math.sin(mid), ly = c - lr * Math.cos(mid);
      const label = x.group ? 'Others' : String(i + 1);
      const fits = (a1 - a0) * lr > width(label, 14, 600) + 4;
      a0 = a1;
      const fill = x.color ?? OTHERS;
      return mark(d, x,
        `<path class="an-ch-fill" d="${path}" fill="${fill}" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>` +
        (fits ? text(lx, ly + 5, label, { size: 14, weight: 600, fill: inkOn(fill), anchor: 'middle' }) : ''));
    })
    .join('');
  const unit = d.figure === 'p' ? 'people' : d.figure === 'a' ? 'km²' : 'GDP, nominal';
  const center =
    text(c, c + 2, compact(d.figure, d.total), { size: Math.round(size / 13), weight: 600, fill: INK.navy, anchor: 'middle' }) +
    text(c, c + 22, unit, { size: 13, fill: INK.muted, anchor: 'middle' });
  return { w: size, h: size, body: body + center };
}

// --- Treemap (squarified) ---------------------------------------------------------------------------------------------
interface Box { x: number; y: number; w: number; h: number }
function squarify(values: number[], box: Box): Box[] {
  const sum = values.reduce((s, v) => s + v, 0);
  const scale = sum ? (box.w * box.h) / sum : 0;
  const areas = values.map((v) => v * scale);
  const out: Box[] = [];
  let { x, y, w, h } = box, i = 0;
  while (i < areas.length) {
    const side = Math.min(w, h);
    const worst = (a: number, min: number, max: number) => Math.max((side * side * max) / (a * a), (a * a) / (side * side * min));
    let a = areas[i], min = a, max = a, j = i + 1;
    for (; j < areas.length; j++) {
      const v = areas[j];
      if (worst(a + v, Math.min(min, v), Math.max(max, v)) > worst(a, min, max)) break;
      a += v; min = Math.min(min, v); max = Math.max(max, v);
    }
    const thick = side ? a / side : 0;
    let at = 0;
    for (let k = i; k < j; k++) {
      const len = thick ? areas[k] / thick : 0;
      out.push(w >= h ? { x, y: y + at, w: thick, h: len } : { x: x + at, y, w: len, h: thick });
      at += len;
    }
    if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
    i = j;
  }
  return out;
}

function place(items: Item[], w: number, h: number): Box[] {
  // A large "Others" gets its own strip, so it does not squeeze the last nations into slivers.
  const others = items[items.length - 1];
  const strip = others?.group && others.share > 0.25 ? others.share : 0;
  const area = { x: 0, y: 0, w: w >= h ? w * (1 - strip) : w, h: w >= h ? h : h * (1 - strip) };
  const boxes = squarify(items.slice(0, strip ? -1 : undefined).map((x) => x.value), area);
  if (strip) boxes.push(w >= h ? { x: area.w, y: 0, w: w - area.w, h } : { x: 0, y: area.h, w, h: h - area.h });
  return boxes;
}
/** Gap, padding and type size of one tile, and the name as far as it fits ('' when there is no room). */
function tileText(x: Item, box: Box) {
  const b = { x: box.x + 1, y: box.y + 1, w: Math.max(1, box.w - 2), h: Math.max(1, box.h - 2) };
  const large = b.w > 110 && b.h > 54, size = large ? 14 : 12, pad = large ? 10 : 6;
  return { b, size, pad, name: b.h >= size + 8 ? fit(x.name, b.w - 2 * pad, size, 600) : '' };
}
/** As many nations as possible get their own tile, as long as every tile has room for a name. The rest become "Others". */
export function treemapItems(d: Data, w: number, h: number): Item[] {
  for (let keep = d.items.filter((x) => x.share * w * h >= 2100).length; keep > TOP; keep--) {
    const items = grouped(d, keep), boxes = place(items, w, h);
    if (items.every((x, i) => tileText(x, boxes[i]).name)) return items;
  }
  return grouped(d, TOP);
}
export function treemap(d: Data, items: Item[], w: number, h: number): Drawing {
  const boxes = place(items, w, h);
  const body = items
    .map((x, i) => {
      const { b, size, pad, name } = tileText(x, boxes[i]);
      const fill = x.color ?? REST, ink = inkOn(fill);
      const share = percent(x.share);
      const second = name && b.h >= 2 * size + 18 && width(share, size, 400) <= b.w - 2 * pad;
      return mark(d, x,
        `<rect class="an-ch-fill" x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" rx="3" fill="${fill}"/>` +
        (name ? text(b.x + pad, b.y + pad + size - 2, name, { size, weight: 600, fill: ink }) : '') +
        (second ? text(b.x + pad, b.y + pad + 2 * size + 3, share, { size, fill: ink }) : ''));
    })
    .join('');
  return { w, h, body };
}

// --- Tile grid, for downloads (on the page the tiles are HTML buttons) ------------------------------------------------
export function tiles(rows: Row[], k: MetricKey, w: number): Drawing {
  const cols = 10, gap = 4, tw = (w - gap * (cols - 1)) / cols, th = 44, c = cuts(rows, k);
  const grid = rows
    .map((r, i) => {
      const x = (i % cols) * (tw + gap), y = Math.floor(i / cols) * (th + gap), st = stepOf(c, r[k]);
      const fill = st < 0 ? NODATA.bg : MAP[st];
      const ink = st < 0 ? NODATA.fg : st >= 3 ? '#FFFFFF' : INK.navy;
      return (
        `<rect x="${n(x)}" y="${y}" width="${n(tw)}" height="${th}" rx="4" fill="${fill}"${st < 0 ? ` stroke="${NODATA.line}" stroke-dasharray="3 3"` : ''}/>` +
        text(x + tw / 2, y + 26, fit(tileLabel(r.n), tw - 10, 12, 600), { size: 12, weight: 600, fill: ink, anchor: 'middle' })
      );
    })
    .join('');
  const top = Math.ceil(rows.length / cols) * (th + gap) + 14;
  let x = 0;
  const keys = [...legend(c, k).map((label, i) => ({ label, fill: MAP[i], nd: false })), { label: 'No data', fill: NODATA.bg, nd: true }]
    .map((e) => {
      const s = `<rect x="${n(x)}" y="${top}" width="16" height="16" rx="3" fill="${e.fill}"${e.nd ? ` stroke="${NODATA.line}" stroke-dasharray="3 3"` : ''}/>` + text(x + 23, top + 13, e.label, { fill: INK.muted });
      x += 23 + width(e.label, 13, 400) + 24;
      return s;
    })
    .join('');
  return { w, h: top + 18, body: grid + keys };
}

/** The legend of a pie or treemap as a picture: number, name, value and share, in columns. */
export function legendDrawing(d: Data, items: Item[], w: number, cols: number): Drawing {
  const row = 30, per = Math.ceil(items.length / cols), cw = (w - (cols - 1) * 32) / cols;
  const body = items
    .map((x, i) => {
      const left = Math.floor(i / per) * (cw + 32), y = (i % per) * row, fill = x.color ?? OTHERS;
      return (
        `<rect x="${n(left)}" y="${y + 4}" width="22" height="22" rx="4" fill="${fill}"/>` +
        (x.group ? '' : text(left + 11, y + 19.5, String(x.rank), { weight: 600, fill: inkOn(fill), anchor: 'middle' })) +
        text(left + 32, y + 20, fit(x.name, cw - 190, 15, 400), { size: 15 }) +
        text(left + cw - 64, y + 20, compact(d.figure, x.value), { size: 14, fill: INK.muted, anchor: 'end' }) +
        text(left + cw, y + 20, percent(x.share), { size: 15, weight: 600, anchor: 'end' })
      );
    })
    .join('');
  return { w, h: per * row, body };
}

// --- Whole pictures and text exports ----------------------------------------------------------------------------------
export const onPage = (g: Drawing, label: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${n(g.w)}" height="${n(g.h)}" viewBox="0 0 ${n(g.w)} ${n(g.h)}" role="group" aria-label="${esc(label)}">${g.body}</svg>`;

export interface Placed { g: Drawing; x: number; y: number }
/** A stand-alone picture: title, note, chart and source line on white, 1200 px wide. `css` carries the fonts. */
export function picture(title: string, note: string, parts: Placed[], source: string, css: string): { svg: string; w: number; h: number } {
  const w = 1200, pad = 48, top = note ? 148 : 118;
  const chartH = Math.max(0, ...parts.map((p) => p.y + p.g.h));
  const h = Math.ceil(top + chartH + 76);
  const clean = (s: string) => s.replace(/ class="[^"]*"| data-id="[^"]*"| tabindex="0"| role="(?:button|img)"/g, '');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">` +
    (css ? `<style>${css}</style>` : '') +
    `<rect width="${w}" height="${h}" fill="#FFFFFF"/>` +
    text(pad, 52, 'Assembled Nations Statistics Organisation (ANSO)', { size: 14, weight: 600, fill: INK.muted }) +
    text(pad, 92, title, { size: 32, weight: 600, fill: INK.navy, serif: true }) +
    (note ? text(pad, 122, note, { size: 16, fill: INK.muted }) : '') +
    parts.map((p) => `<g transform="translate(${n(pad + p.x)} ${n(top + p.y)})">${clean(p.g.body)}</g>`).join('') +
    `<path d="M${pad} ${h - 50}H${w - pad}" stroke="${INK.line}"/>` +
    text(pad, h - 24, source, { size: 13, fill: INK.muted }) +
    '</svg>';
  return { svg, w, h };
}

/** Every nation as a Markdown table, highest first, then those without data. Made to paste into a forum post. */
export function markdown(d: Data, source: string): string {
  const share = additive(d.figure);
  const cell = (s: string) => s.replace(/\|/g, '\\|');
  return [
    `### ${figureTitle(d.figure)}`,
    '',
    `| Rank | Nation | ${figureName(d.figure)} |${share ? ' Share |' : ''}`,
    `| ---: | --- | ---: |${share ? ' ---: |' : ''}`,
    ...d.items.map((x) => `| ${x.rank} | ${cell(x.name)} | ${full(d.figure, x.value)} |${share ? ` ${percent(x.share)} |` : ''}`),
    ...d.none.map((name) => `| – | ${cell(name)} | No data |${share ? ' – |' : ''}`),
    ...(share ? [`| | **Total** | **${full(d.figure, d.total)}** | **100%** |`] : []),
    '',
    source,
    '',
  ].join('\n');
}

const UNIT: Record<FigureKey, string> = { p: 'people', a: 'km²', d: 'people per km²', g: 'A$ per person', t: 'A$' };
export function json(d: Data, rows: Row[], date: string): string {
  const share = additive(d.figure);
  const ids = new Map(rows.map((r) => [r.n, r.id]));
  return `${JSON.stringify(
    {
      figure: figureName(d.figure),
      unit: UNIT[d.figure],
      date,
      source: 'ANSO, national returns (https://an.eurth.org/stats)',
      ...(share ? { total: d.total } : {}),
      nations: [
        ...d.items.map((x) => ({ rank: x.rank, id: x.id, name: x.name, value: x.value, ...(share ? { share: Math.round(x.share * 1e6) / 1e6 } : {}) })),
        ...d.none.map((name) => ({ rank: null, id: ids.get(name), name, value: null, ...(share ? { share: null } : {}) })),
      ],
    },
    null,
    2,
  )}\n`;
}
