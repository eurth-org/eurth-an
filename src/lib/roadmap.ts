// Turns ROADMAP.md (and the phase list in HANDOFF.md §7) into data for the public /roadmap page, so the
// page and the files never drift apart. Both files are read at build time; every deploy publishes them.
//
// - Every list item becomes a RoadmapItem with a status. The status comes from its marker
//   (✅ done, 🔨 in progress, 📋 planned, ⏳ delayed, 💡 idea) or, without one, from its section.
// - The build phases become timeline milestones: the description comes from HANDOFF.md §7, the status
//   from ROADMAP.md (a dated "Phase N: …" entry under Done, or a "**Phase N: …**" item elsewhere).
import raw from '../../ROADMAP.md?raw';
import handoff from '../../HANDOFF.md?raw';
import { marked, type Token, type Tokens } from 'marked';
import type { IconName } from './icons';
import type { TimelineItem } from '../components/Timeline.astro';

export const REPO_URL = 'https://github.com/eurth-org/eurth-an';
export const ROADMAP_URL = `${REPO_URL}/blob/main/ROADMAP.md`;
/** GitHub Discussions, category Ideas: where anyone can propose, comment on and upvote ideas. */
export const IDEAS_URL = `${REPO_URL}/discussions/categories/ideas`;
export const NEW_IDEA_URL = `${REPO_URL}/discussions/new?category=ideas`;

export type Status = 'done' | 'in-progress' | 'next' | 'later' | 'delayed' | 'idea' | 'not-planned';

export const STATUS: Record<Status, { label: string; icon: IconName }> = {
  done: { label: 'Done', icon: 'circle-check' },
  'in-progress': { label: 'In progress', icon: 'hammer' },
  next: { label: 'Next', icon: 'list-check' },
  later: { label: 'Later', icon: 'calendar-days' },
  delayed: { label: 'Delayed', icon: 'hourglass-half' },
  idea: { label: 'Idea', icon: 'lightbulb' },
  'not-planned': { label: 'Not planned', icon: 'ban' },
};

export interface RoadmapItem {
  status: Status;
  html: string;
  /** Lower-case plain text to search in: the item, its release and its section. */
  search: string;
}

/** Text between lists (e.g. "Pages") stays as HTML; lists become items. */
export type RoadmapBlock = { kind: 'html'; html: string } | { kind: 'items'; items: RoadmapItem[] };

export interface RoadmapRelease {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  blocks: RoadmapBlock[];
}

export interface RoadmapSection {
  id: string;
  title: string;
  /** Inline HTML, from the text in brackets after the section heading. */
  note?: string;
  icon: IconName;
  /** Status of items in this section that carry no marker of their own. */
  status: Status;
  blocks: RoadmapBlock[];
  releases: RoadmapRelease[];
}

const SECTION_STATUS: Record<string, Status> = {
  'in-progress': 'in-progress',
  next: 'next',
  later: 'later',
  ideas: 'idea',
  'not-planned': 'not-planned',
  done: 'done',
};

const MARKERS: Record<string, Status | 'planned'> = { '✅': 'done', '🔨': 'in-progress', '📋': 'planned', '⏳': 'delayed', '💡': 'idea' };
const MARKER = /^(✅|🔨|📋|⏳|💡)️?\s*/u;

const slug = (s: string) =>
  s.toLowerCase().replace(/`/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

export const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Project docs named in the roadmap link to the file in the public repository.
const DOCS = ['HANDOFF.md', 'ROADMAP.md', 'README.md', 'CLAUDE.md'];
const linkDocs = (html: string) =>
  html.replace(/<code>([A-Z]+\.md)<\/code>/g, (m, f: string) =>
    DOCS.includes(f) ? `<a href="${REPO_URL}/blob/main/${f}" rel="noopener"><code>${f}</code></a>` : m,
  );

const render = (md: string) => linkDocs(marked.parse(md.trim(), { gfm: true, async: false }) as string);
const renderInline = (md: string) => linkDocs(marked.parseInline(md, { gfm: true, async: false }) as string);

function blocks(md: string, fallback: Status, context: string): RoadmapBlock[] {
  const out: RoadmapBlock[] = [];
  let pending = '';
  const flush = () => {
    if (pending.trim()) out.push({ kind: 'html', html: render(pending) });
    pending = '';
  };
  for (const t of marked.lexer(md.replace(/^\s*---\s*$/gm, '')) as Token[]) {
    if (t.type !== 'list') {
      if (t.type !== 'space') pending += t.raw;
      continue;
    }
    flush();
    const items = (t as Tokens.List).items.map((it) => {
      const text = it.text.trim();
      const mark = text.match(MARKER)?.[1];
      let status: Status = fallback;
      const m = mark ? MARKERS[mark] : undefined;
      if (m === 'planned') status = fallback === 'later' ? 'later' : 'next';
      else if (m) status = m;
      const html = render(text.replace(MARKER, ''));
      return { status, html, search: `${plain(html)} ${context}`.toLowerCase() };
    });
    out.push({ kind: 'items', items });
  }
  flush();
  return out;
}

function parse(text: string): RoadmapSection[] {
  const sections: RoadmapSection[] = [];
  const parts = text.split(/^## /m).slice(1); // everything before the first "## " is notes for editors
  for (const part of parts) {
    const nl = part.indexOf('\n');
    const heading = part.slice(0, nl).trim();
    const body = part.slice(nl + 1);
    const m = heading.match(/^(.*?)\s*(?:\((.*)\))?$/);
    const title = (m?.[1] ?? heading).trim();
    const noteMd = m?.[2]?.trim();
    const note = noteMd ? renderInline(noteMd.charAt(0).toUpperCase() + noteMd.slice(1) + '.') : undefined;
    const id = slug(title);
    const fallback = SECTION_STATUS[id] ?? 'next';

    const chunks = body.split(/^### /m);
    const releases: RoadmapRelease[] = chunks.slice(1).map((c) => {
      const cnl = c.indexOf('\n');
      const h = c.slice(0, cnl).trim();
      const dm = h.match(/^(\d{4}-\d{2}-\d{2})\s*[—–-]\s*(.*)$/);
      const date = dm?.[1] ?? '';
      const rtitle = (dm?.[2] ?? h).trim();
      const context = `${rtitle} ${date} ${date ? longDate(date) : ''} ${title}`;
      return { id: slug(`${date} ${rtitle}`), date, title: rtitle, blocks: blocks(c.slice(cnl + 1), fallback, context) };
    });

    sections.push({
      id,
      title,
      note,
      icon: STATUS[fallback].icon,
      status: fallback,
      blocks: blocks(chunks[0], fallback, title),
      releases,
    });
  }
  return sections;
}

export const roadmap = parse(raw);

export const allItems = roadmap.flatMap((s) => [
  ...s.blocks.flatMap((b) => (b.kind === 'items' ? b.items : [])),
  ...s.releases.flatMap((r) => r.blocks.flatMap((b) => (b.kind === 'items' ? b.items : []))),
]);

/** Date of the newest release under "Done", for "Last updated". */
export const lastUpdated = roadmap
  .flatMap((s) => s.releases.map((r) => r.date))
  .filter(Boolean)
  .sort()
  .at(-1);

// ---- Milestones: the build phases from HANDOFF.md §7 ----

function phases() {
  const sec = handoff.split(/^## 7\./m)[1]?.split(/^## /m)[0] ?? '';
  const list: { n: number; title: string; text: string }[] = [];
  for (const chunk of sec.split(/^(?=\d+\.\s)/m)) {
    const m = chunk.match(/^(\d+)\.\s+\*\*(.+?)\*\*(?:\s*\([^)]*\))?:\s*([\s\S]*)$/);
    if (!m) continue;
    const body = m[3].split(/\n\s*Done when:/)[0].replace(/\s+/g, ' ').replace(/`/g, '').trim();
    const first = body.split(/;\s|(?<=\.)\s/)[0].replace(/[.;]$/, '');
    list.push({ n: Number(m[1]), title: m[2].trim(), text: `${first.charAt(0).toUpperCase()}${first.slice(1)}.` });
  }
  return list;
}

export const milestones: TimelineItem[] = phases().map((p) => {
  const re = new RegExp(`^Phase ${p.n}\\b`);
  const release = roadmap.flatMap((s) => s.releases).find((r) => re.test(r.title));
  if (release) {
    return {
      when: `Phase ${p.n} · ${longDate(release.date)}`,
      title: p.title,
      text: p.text,
      icon: STATUS.done.icon,
      status: 'done' as const,
      href: `#${release.id}`,
    };
  }
  const item = allItems.find((i) => new RegExp(`^phase ${p.n}\\b`).test(i.search));
  const status: Status = item?.status ?? 'later';
  return {
    when: `Phase ${p.n} · ${STATUS[status].label}`,
    title: p.title,
    text: p.text,
    icon: STATUS[status].icon,
    status: status === 'in-progress' ? ('current' as const) : ('planned' as const),
  };
});
