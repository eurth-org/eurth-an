// Runs ChartStage.astro and DownloadRow.astro on /stats: draws the chosen chart, shows details on hover and keyboard
// focus, passes a selected nation on to the page, and makes the downloads. Browser only.
import {
  additive, bars, compact, dataFor, figureFor, figureName, figureTitle, full, grouped, inkOn, json, legendDrawing, markdown,
  onPage, percent, picture, pie, tiles, treemap, treemapItems, TOP, type ChartView, type Data, type Item, type Placed,
} from './charts';
import { canCopyImage, copyImage, fontCss, png, save } from './chart-export';
import type { MetricKey, Row } from './stats-view';

const FIRST_BARS = 20;
export type Order = 'name' | 'desc' | 'asc';
export interface ChartState {
  view: ChartView;
  metric: MetricKey;
  order: Order;
  /** Search text, lower case. */
  q: string;
  selected: string;
}

export function chartStage(root: HTMLElement, row: HTMLElement | null, rows: Row[], onSelect: (id: string) => void) {
  const part = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-an-ch-${name}]`) as T;
  const stage = part('stage'), key = part('legend'), note = part('note'), tip = part('tip'), allWrap = part('allwrap'), allBtn = part<HTMLButtonElement>('all');
  const status = row?.querySelector<HTMLElement>('[data-an-dl-status]');
  const byId = new Map(rows.map((r) => [r.id, r]));
  let state: ChartState = { view: 'tiles', metric: 'p', order: 'name', q: '', selected: '' };
  let data: Data = dataFor(rows, 'p');
  let shown: Item[] = [];
  let showAll = false;
  let drawnWidth = 0;

  const matches = (id: string) => {
    const r = byId.get(id);
    return !!r && `${r.n} ${r.c ?? ''}`.toLowerCase().includes(state.q);
  };
  const hit = (x: Item) => !state.q || (x.group ? x.group.some((g) => matches(g.id)) : matches(x.id));
  const sorted = (items: Item[]) =>
    state.order === 'asc' ? [...items].reverse() : state.order === 'name' ? [...items].sort((a, b) => a.name.localeCompare(b.name, 'en')) : items;
  const figure = () => figureFor(state.view, state.metric);

  function draw() {
    hideTip();
    const { view, metric, q } = state;
    root.hidden = view === 'tiles';
    root.dataset.view = view;
    const fig = figure();
    data = dataFor(rows, fig ?? metric);
    row?.querySelectorAll<HTMLButtonElement>('[data-an-dl]').forEach((b) => {
      const picture = b.dataset.anDl === 'png' || b.dataset.anDl === 'svg' || b.dataset.anDl === 'copy';
      b.disabled = (picture && !fig) || (b.dataset.anDl === 'copy' && !canCopyImage());
    });
    if (view === 'tiles') return;
    key.hidden = true;
    allWrap.hidden = true;
    stage.replaceChildren();
    if (!fig) {
      shown = [];
      note.textContent = `Density cannot be added up to a total, so there is no ${view === 'pie' ? 'pie chart' : 'treemap'} for it. Choose another figure, or the bar chart.`;
      return;
    }
    const w = (drawnWidth = stage.clientWidth);
    const label = `${figureTitle(fig)}, ${view === 'bar' ? 'bar chart' : view === 'pie' ? 'pie chart' : 'treemap'}`;
    const notes: string[] = [];
    if (fig === 't') notes.push('GDP per capita cannot be added up to a total, so this chart shows total GDP: population × GDP per capita.');

    if (view === 'bar') {
      const found = sorted(data.items).filter(hit);
      shown = q || showAll ? found : found.slice(0, FIRST_BARS);
      if (shown.length) stage.innerHTML = onPage(bars(data, shown, w), label);
      allWrap.hidden = !!q || data.items.length <= FIRST_BARS;
      allBtn.setAttribute('aria-expanded', String(showAll));
      const text = allBtn.querySelector('span');
      if (text) text.textContent = showAll ? `Show the first ${FIRST_BARS}` : `Show all ${data.items.length} nations`;
      if (!shown.length) notes.push('No nation with a value for this figure matches your search.');
      else if (q) notes.push(`${shown.length} of ${data.items.length} nations match your search.`);
      else if (!showAll) notes.push(`Showing ${shown.length} of ${data.items.length} nations.`);
    } else {
      if (view === 'pie') {
        shown = grouped(data, TOP);
        stage.innerHTML = onPage(pie(data, shown, Math.min(360, w)), label);
        drawLegend();
      } else {
        const h = w < 560 ? 480 : 520;
        shown = treemapItems(data, w, h);
        stage.innerHTML = onPage(treemap(data, shown, w, h), label);
      }
      const others = shown.find((x) => x.group)?.group;
      if (others) notes.push(`“Others” stands for the ${others.length} smaller nations.${fig === 't' ? '' : ' The bar chart shows each one.'}`);
      if (q) {
        const inOthers = others?.filter((x) => matches(x.id)).map((x) => x.name) ?? [];
        if (!shown.some(hit)) notes.push('No nation with a value for this figure matches your search.');
        else if (inOthers.length) notes.push(`Found in “Others”: ${inOthers.slice(0, 5).join(', ')}${inOthers.length > 5 ? ` and ${inOthers.length - 5} more` : ''}.`);
      }
    }
    if (data.none.length) notes.push(`No data: ${data.none.length} ${data.none.length === 1 ? 'nation' : 'nations'}.`);
    note.textContent = notes.join(' ');
    mark();
  }

  function drawLegend() {
    key.hidden = false;
    key.replaceChildren(
      ...shown.map((x, i) => {
        const li = document.createElement('li');
        const el = document.createElement(x.group ? 'div' : 'button');
        if (el instanceof HTMLButtonElement) el.type = 'button';
        el.className = 'an-ch-key';
        el.dataset.id = x.id;
        const add = (cls: string, text: string) => {
          const s = document.createElement('span');
          s.className = cls;
          s.textContent = text;
          el.append(s);
          return s;
        };
        const no = add('an-ch-no', x.group ? '' : String(i + 1));
        no.style.background = x.color ?? '';
        no.style.color = inkOn(x.color ?? '#FFFFFF');
        add('an-ch-name', x.name);
        add('an-ch-val', compact(data.figure, x.value));
        add('an-ch-share', percent(x.share));
        li.append(el);
        return li;
      }),
    );
  }

  /** Selection and search, on marks and legend rows alike. */
  function mark() {
    root.querySelectorAll<HTMLElement>('[data-id]').forEach((el) => {
      const x = shown.find((s) => s.id === el.dataset.id);
      el.classList.toggle('is-selected', el.dataset.id === state.selected);
      el.classList.toggle('is-dim', !!x && state.view !== 'bar' && !hit(x));
    });
  }

  // --- Details on hover and focus ---
  function hover(id: string | null) {
    root.querySelectorAll<HTMLElement>('[data-id]').forEach((el) => el.classList.toggle('is-hover', el.dataset.id === id));
  }
  function fillTip(x: Item) {
    const lines = additive(data.figure) ? [`${percent(x.share)} of the total`] : [];
    if (x.group) lines.push(`Largest: ${x.group.slice(0, 4).map((g) => g.name).join(', ')}`);
    else lines.push(`Rank ${x.rank} of ${data.items.length}`);
    const strong = document.createElement('strong');
    strong.textContent = full(data.figure, x.value);
    tip.replaceChildren(strong, ...[x.name, ...lines].map((t) => Object.assign(document.createElement('span'), { textContent: t })));
    tip.hidden = false;
  }
  function placeTip(x: number, y: number) {
    const box = tip.getBoundingClientRect();
    const left = x + 16 + box.width > innerWidth - 8 ? x - box.width - 16 : x + 16;
    const top = y + 16 + box.height > innerHeight - 8 ? y - box.height - 12 : y + 16;
    tip.style.transform = `translate(${Math.max(8, left)}px, ${Math.max(8, top)}px)`;
  }
  function hideTip() {
    tip.hidden = true;
    hover(null);
  }
  const itemAt = (t: EventTarget | null) => {
    const el = (t as Element | null)?.closest?.<HTMLElement>('[data-id]') ?? null;
    return { el, x: el ? shown.find((s) => s.id === el.dataset.id) : undefined };
  };
  root.addEventListener('pointermove', (e) => {
    const { x } = itemAt(e.target);
    if (!x || e.pointerType === 'touch') return hideTip();
    hover(x.id);
    fillTip(x);
    placeTip(e.clientX, e.clientY);
  });
  root.addEventListener('pointerleave', hideTip);
  root.addEventListener('focusin', (e) => {
    const { el, x } = itemAt(e.target);
    if (!el || !x || !el.matches(':focus-visible')) return;
    hover(x.id);
    fillTip(x);
    const b = (el.querySelector('.an-ch-fill') ?? el).getBoundingClientRect();
    placeTip(b.left + b.width / 2, b.top + b.height / 2);
  });
  root.addEventListener('focusout', hideTip);
  window.addEventListener('scroll', hideTip, { passive: true });
  root.addEventListener('click', (e) => {
    const { x } = itemAt(e.target);
    if (x && !x.group) onSelect(x.id);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideTip();
    const { el, x } = itemAt(e.target);
    if (!x || x.group || el?.tagName === 'BUTTON' || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    onSelect(x.id);
  });
  allBtn.addEventListener('click', () => {
    showAll = !showAll;
    draw();
  });
  new ResizeObserver(() => {
    if (!root.hidden && stage.clientWidth && Math.abs(stage.clientWidth - drawnWidth) > 1 && figure()) draw();
  }).observe(root);

  // --- Downloads ---
  const day = () => new Date().toISOString().slice(0, 10);
  const source = () => `Source: ANSO, national returns. an.eurth.org/stats, ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.`;
  const filename = (ext: string) => {
    const name = figureName(data.figure).toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
    return `an-${name}${ext === 'png' || ext === 'svg' ? `-${state.view}` : ''}-${day()}.${ext}`;
  };

  async function makePicture() {
    const W = 1104;
    const parts: Placed[] = [];
    let text = '';
    if (state.view === 'tiles') {
      const order = [...rows].sort((a, b) => a.n.localeCompare(b.n, 'en'));
      const ranked = [...sorted(data.items).map((x) => byId.get(x.id) as Row), ...order.filter((r) => r[state.metric] == null)];
      parts.push({ g: tiles(state.order === 'name' ? order : ranked, state.metric, W), x: 0, y: 0 });
    } else if (state.view === 'bar') {
      parts.push({ g: bars(data, shown, W), x: 0, y: 0 });
      if (shown.length < data.items.length) {
        text = state.q ? `${shown.length} of ${data.items.length} nations` : `${shown.length} of ${data.items.length} nations, ${{ desc: 'highest first', asc: 'lowest first', name: 'by name' }[state.order]}`;
      }
    } else if (state.view === 'pie') {
      const g = legendDrawing(data, shown, 480, 1);
      parts.push({ g: pie(data, shown, 420), x: 0, y: 0 }, { g, x: 520, y: (420 - g.h) / 2 });
    } else {
      parts.push({ g: treemap(data, treemapItems(data, W, 620), W, 620), x: 0, y: 0 });
    }
    if (data.figure === 't') text = 'Population × GDP per capita';
    return picture(figureTitle(data.figure), text, parts, source(), await fontCss());
  }

  let timer = 0;
  const say = (text: string) => {
    if (!status) return;
    status.textContent = text;
    clearTimeout(timer);
    timer = window.setTimeout(() => (status.textContent = ''), 4000);
  };
  row?.addEventListener('click', async (e) => {
    const format = (e.target as Element).closest<HTMLButtonElement>('[data-an-dl]')?.dataset.anDl;
    if (!format) return;
    try {
      if (format === 'copy') {
        await copyImage(makePicture().then(png));
        say('Image copied.');
        return;
      }
      const file = filename(format);
      if (format === 'md') save(markdown(data, source()), file, 'text/markdown');
      else if (format === 'json') save(json(data, rows, day()), file, 'application/json');
      else if (format === 'svg') save((await makePicture()).svg, file, 'image/svg+xml');
      else save(await png(await makePicture()), file);
      say(`Saved ${file}.`);
    } catch {
      say(format === 'copy' ? 'Copying is blocked here. Download the PNG instead.' : 'The file could not be made. Try another format.');
    }
  });

  return {
    update(next: Partial<ChartState>) {
      const onlySelected = Object.keys(next).length === 1 && 'selected' in next;
      if (next.view && next.view !== state.view) showAll = false;
      state = { ...state, ...next };
      if (onlySelected) mark();
      else draw();
    },
    /** False when the figure has no such chart (density as a pie or treemap). */
    possible: () => figure() != null,
    /** Title for the card: the pie and treemap may show another figure than the switch says. */
    title: () => figureTitle(figure() ?? state.metric),
  };
}
