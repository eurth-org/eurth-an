// Splits ROADMAP.md into sections for the public /roadmap page, so the page and the file never drift apart.
// The file is read at build time; every deploy publishes the current roadmap.
import raw from '../../ROADMAP.md?raw';
import { marked } from 'marked';
import type { IconName } from './icons';

export const REPO_URL = 'https://github.com/eurth-org/eurth-an';
export const ROADMAP_URL = `${REPO_URL}/blob/main/ROADMAP.md`;
/** GitHub Discussions, category Ideas: where anyone can propose, comment on and upvote ideas. */
export const IDEAS_URL = `${REPO_URL}/discussions/categories/ideas`;
export const NEW_IDEA_URL = `${REPO_URL}/discussions/new?category=ideas`;

export interface RoadmapRelease {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  html: string;
}

export interface RoadmapSection {
  id: string;
  title: string;
  /** Inline HTML, from the text in brackets after the section heading. */
  note?: string;
  icon: IconName;
  html: string;
  releases: RoadmapRelease[];
}

const ICONS: Record<string, IconName> = {
  'in-progress': 'hammer',
  next: 'list-check',
  later: 'calendar-days',
  ideas: 'lightbulb',
  done: 'circle-check',
};

const slug = (s: string) =>
  s.toLowerCase().replace(/`/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Status emoji at the start of an item repeat what the section heading already says; drop them.
const STATUS = /^(\s*[-*]\s+)(?:✅|🔨|📋|💡)\s*/gmu;

// Project docs named in the roadmap link to the file in the public repository.
const DOCS = ['HANDOFF.md', 'ROADMAP.md', 'README.md', 'CLAUDE.md'];
const linkDocs = (html: string) =>
  html.replace(/<code>([A-Z]+\.md)<\/code>/g, (m, f: string) =>
    DOCS.includes(f) ? `<a href="${REPO_URL}/blob/main/${f}" rel="noopener"><code>${f}</code></a>` : m,
  );

const render = (md: string) =>
  linkDocs(marked.parse(md.replace(STATUS, '$1').replace(/^\s*---\s*$/gm, '').trim(), { gfm: true, async: false }) as string);
const renderInline = (md: string) => linkDocs(marked.parseInline(md, { gfm: true, async: false }) as string);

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

    const chunks = body.split(/^### /m);
    const releases: RoadmapRelease[] = chunks.slice(1).map((c) => {
      const cnl = c.indexOf('\n');
      const h = c.slice(0, cnl).trim();
      const dm = h.match(/^(\d{4}-\d{2}-\d{2})\s*[—–-]\s*(.*)$/);
      const date = dm?.[1] ?? '';
      const rtitle = (dm?.[2] ?? h).trim();
      return { id: slug(`${date} ${rtitle}`), date, title: rtitle, html: render(c.slice(cnl + 1)) };
    });

    sections.push({ id, title, note, icon: ICONS[id] ?? 'circle-info', html: render(chunks[0]), releases });
  }
  return sections;
}

export const roadmap = parse(raw);

/** Date of the newest release under "Done", for "Last updated". */
export const lastUpdated = roadmap
  .flatMap((s) => s.releases.map((r) => r.date))
  .filter(Boolean)
  .sort()
  .at(-1);
