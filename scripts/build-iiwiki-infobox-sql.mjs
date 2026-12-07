// Compare the IIWiki country infoboxes (snapshot data/sources/iiwiki-infoboxes.json) with the live figures and write:
//   migrations/<nnnn>_iiwiki_infoboxes.sql   fills fields that are empty on an.eurth.org with IIWiki's value
//   docs/iiwiki-infobox-review.md            every field where IIWiki and we disagree (our value stays)
// Run from the repository root:  node scripts/build-iiwiki-infobox-sql.mjs [--local]   (default: reads the live D1)
// Owner (2026-12-07): fill what is empty, review what differs. Wording-only and rounding differences are ignored.
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const SNAP = JSON.parse(readFileSync('data/sources/iiwiki-infoboxes.json', 'utf8'));
const READ = SNAP.read.slice(0, 19) + 'Z';
const where = process.argv.includes('--local') ? '--local' : '--remote';
// government_type is left out: ours is a short category ("Presidential republic") from IIWiki's list of heads of state;
// the infobox has a free description ("Unitary one-party socialist republic under …").
const IDS = ['long_name', 'demonym', 'iso2', 'largest_city', 'head_of_state', 'head_of_government',
  'area_km2', 'population', 'gdp_per_capita', 'hdi', 'currency_name', 'currency_code', 'mains_voltage', 'mains_frequency'];
const NUMERIC = new Set(['area_km2', 'population', 'gdp_per_capita', 'hdi', 'mains_voltage', 'mains_frequency']);
// IIWiki page titles that differ from nations.iiwiki_title (the stored title has no page).
const TITLE_FIX = { 'aurora-eurth': 'Aurora' };

const d1 = (sql) => JSON.parse(execSync(`npx wrangler d1 execute an-stats ${where} --json --command ${JSON.stringify(sql.replace(/\s+/g, " "))}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))[0].results;
const members = d1("SELECT id, name, capital, COALESCE(iiwiki_title, name) AS title FROM nations WHERE status = 'member' ORDER BY name");
const live = new Map(d1(`SELECT f.nation_id, f.indicator, f.value, f.value_text FROM figures f WHERE f.indicator IN (${IDS.map((i) => `'${i}'`).join(',')})
  AND f.id = (SELECT g.id FROM figures g WHERE g.nation_id = f.nation_id AND g.indicator = f.indicator ORDER BY g.approved_at DESC, g.id DESC LIMIT 1)`)
  .map((r) => [`${r.nation_id}|${r.indicator}`, r.value ?? r.value_text]));

// --- Wikitext to plain text -----------------------------------------------------------------------------------------
function plain(v) {
  if (v == null) return null;
  let s = v;
  for (let i = 0; i < 6; i++) {
    const before = s;
    s = s
      .replace(/\{\{\s*(?:small|efn|refn|citation needed|cn|sfn|nbsp|clarify|when|increase|decrease|steady|increaseneutral|decreaseneutral|increasenegative|decreasepositive|flagicon|flagicon image|flag icon)\b[^{}]*\}\}/gi, '')
      .replace(/\{\{\s*(?:plainlist|plain list)\s*\}\}\s*\*?/gi, '').replace(/\s\*\s/g, ' ; ')
      .replace(/\{\{\s*(?:wp|w)\s*\|\s*(?:[^{}|]*\|)?([^{}|]*)\}\}/gi, '$1')
      .replace(/\{\{\s*(?:nowrap|nobr|avoid wrap|nowrap begin)\s*\|([^{}]*)\}\}/gi, '$1')
      .replace(/\{\{\s*lang(?:-\w+)?\s*\|(?:[^{}|]*\|)?([^{}|]*)\}\}/gi, '$1')
      .replace(/\{\{\s*(?:plainlist|plain list|ubl|unbulleted list|hlist|flatlist|collapsible list)\s*\|([^{}]*)\}\}/gi, (_, x) => x.replace(/^\s*\*\s*/, '').replace(/\s*\*\s*/g, ' ; ').replace(/\|/g, ' ; '))
      .replace(/\{\{\s*formatnum:\s*([0-9.,]+)\s*\}\}/gi, '$1')
      .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
      .replace(/\[https?:\S+\s+([^\]]*)\]/g, '$1');
    if (s === before) break;
  }
  s = s.replace(/<br\s*\/?>/gi, ' ; ').replace(/<[^>]+>/g, '').replace(/'''?/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  if (/\{\{|\}\}/.test(s)) return null; // a template we cannot read (e.g. a figure kept in another template)
  return s.replace(/^[;,\s]+|[;,\s]+$/g, '') || null;
}
const first = (s) => (s == null ? null : s.split(' ; ')[0].trim() || null);
function pickCapital(raw) {
  const s = plain(raw);
  if (!s) return null;
  const items = s.split(' ; ').map((x) => x.trim()).filter(Boolean);
  const now = items.find((x) => /present|current/i.test(x)) ?? items[0];
  return now.replace(/\s*\(.*\)\s*$/, '').trim() || null;
}
function number(raw) {
  const s = plain(raw);
  if (!s || /\dX|X[,.]X/.test(s)) return null; // placeholders such as 4X,XXX,XXX
  let t = s.replace(/(\d)[  ](?=\d{3}\b)/g, '$1'); // 23 378 665
  t = t.replace(/\b\d{1,3}(?:\.\d{3})+\b(?!\.\d)/g, (m) => (m.startsWith('0.') ? m : m.replace(/\./g, ''))); // 21.085.626
  t = t.replace(/(\d),(?=\d{3}\b)/g, '$1'); // 21,085,626
  t = t.replace(/(\d),(\d{1,2})\s*(million|billion)/gi, '$1.$2 $3'); // 40,8 millions
  const m = t.match(/(\d+(?:\.\d+)?)\s*(million|billion|trillion)?/i);
  if (!m) return null;
  const mult = { million: 1e6, billion: 1e9, trillion: 1e12 }[m[2]?.toLowerCase()] ?? 1;
  return Math.round(Number(m[1]) * mult * 1e4) / 1e4;
}
const money = (raw) => {
  const s = plain(raw);
  // Only A$ (also written AD$, AS$ or a bare $): other currencies are not comparable.
  if (!s || /[€£¥₩₹]|\b(?!AD\b|AS\b)[A-Z]{3}\b/.test(s.replace(/A\$|AD\$|AS\$/g, ''))) return null;
  return number(raw);
};

// --- Leaders ----------------------------------------------------------------------------------------------------------
const HOG = /prime[ -]minister|premier|chancellor|taoiseach|head of government|mesa(?:zon|sun)|grand consol|président du conseil|chief minister|prif weinidog|chairperson|first minister/i;
const NOT_HOG = /vice|deputy|speaker|justice|governor|regent|tribun|opposition|secretary of state|minister of|councilor of|second consul|leg\. |jud\. /i;
function leaders(p) {
  const L = [];
  for (let i = 1; i <= 15; i++) {
    const t = plain(p[`leader_title${i}`]), n = plain(p[`leader_name${i}`]);
    if (t && n && !/^(vacant|none|tbd|tba|n\/a|-)$/i.test(first(n))) L.push({ i, title: first(t), name: first(n) });
  }
  const out = {}, notes = [];
  const [one, ...rest] = L;
  if (!one) return { out, notes };
  // "Grand Duke of Volhynia" → "Grand Duke", "Desput (King)" → "Desput"; no title twice ("King" + "King Albert II").
  const short = (t) => t.replace(/\s*\([^)]*\)/g, '').replace(/\s+of\s+(?!state\b|government\b).*$/i, '').trim();
  const GENERIC = /^(head of state|head of government|monarch|sovereign|head of state and government)$/i;
  const RANK = /^(king|queen|emperor|empress|pope|prince|princess|grand duke|grand duchess|duke|sultan|emir|tsar|shah|patriarch|president|prime minister)\b/i;
  const fmt = (l) => {
    const t = short(l.title);
    return GENERIC.test(t) || l.name.toLowerCase().startsWith(t.toLowerCase()) || RANK.test(l.name) ? l.name : `${t} ${l.name}`;
  };
  if (HOG.test(one.title) && !NOT_HOG.test(one.title) && !/s$/.test(one.title)) {
    out.head_of_government = fmt(one); // a Prime Minister listed first: head of government; head of state not listed
    notes.push(`first leader is "${one.title}": filled as head of government, head of state left empty`);
  } else if (HOG.test(one.title)) notes.push(`first leader is "${one.title}"`);
  else if (/opposition|council$/i.test(one.title)) notes.push(`first leader is "${one.title}"`);
  else out.head_of_state = fmt(one);
  const hog = rest.find((l) => HOG.test(l.title) && !NOT_HOG.test(l.title));
  if (hog && !out.head_of_government) out.head_of_government = fmt(hog);
  return { out, notes };
}

// --- Compare ----------------------------------------------------------------------------------------------------------
const norm = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
function sameText(a, b) {
  const x = norm(a), y = norm(b);
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  return s.length > 0 && s.every((w) => l.includes(w)); // equal, or one only adds words ("Phi" / "Orinese Phi")
}
const sameNum = (a, b) => Math.abs(a - b) <= 0.01 * Math.max(Math.abs(a), Math.abs(b)) + 1e-9;
const q = (v) => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

const pages = SNAP.pages, redirects = SNAP.redirects ?? {};
const sql = [], review = [], unclear = [], nopage = [], unread = [];
let filled = 0, same = 0;
for (const m of members) {
  const title = TITLE_FIX[m.id] ?? redirects[m.title] ?? m.title;
  const pg = pages[title];
  if (!pg || !Object.keys(pg.params).length) { nopage.push(`${m.name} (${m.title})`); continue; }
  const p = pg.params, src = `IIWiki: ${title} infobox (revision ${pg.revid})`;
  const { out: lead, notes } = leaders(p);
  for (const n of notes) unclear.push(`${m.name}: ${n}`);
  const popE = { v: number(p.population_estimate), y: Number(plain(p.population_estimate_year)) || 0 };
  const popC = { v: number(p.population_census), y: Number(plain(p.population_census_year)) || 0 };
  const elec = plain(p.electricity);
  const theirs = {
    capital: pickCapital(p.capital),
    long_name: first(plain(p.conventional_long_name)),
    demonym: first(plain(p.demonym)),
    iso2: /^[A-Z]{2}$/.test(plain(p.iso3166code) ?? '') ? plain(p.iso3166code) : null,
    largest_city: /^capital$/i.test(plain(p.largest_city) ?? '') ? pickCapital(p.capital) : ((c) => (c && !c.includes(',') ? c : null))(first(plain(p.largest_city))),
    ...lead,
    area_km2: number(p.area_km2),
    population: (popE.v && popC.v ? (popC.y > popE.y ? popC.v : popE.v) : popE.v ?? popC.v) || null,
    gdp_per_capita: money(p.GDP_nominal_per_capita),
    hdi: ((h) => (h != null && h > 0 && h <= 1 ? h : null))(number(p.HDI)),
    currency_name: first(plain(p.currency))?.replace(/\s*\([^)]*\)\s*$/, '') ?? null,
    currency_code: (plain(p.currency_code) ?? '').match(/\b[A-Z]{3}\b/)?.[0] ?? null,
    mains_voltage: elec ? number(elec.match(/(\d+)\s*V/)?.[1]) : null,
    mains_frequency: elec ? number(elec.match(/(\d+)\s*Hz/)?.[1]) : null,
  };
  for (const [k, raw] of Object.entries({ capital: p.capital, gdp_per_capita: p.GDP_nominal_per_capita, population: p.population_census ?? p.population_estimate, area_km2: p.area_km2 }))
    if (raw && theirs[k] == null) unread.push(`${m.name}: ${k} = ${raw.slice(0, 80)}`);
  for (const [id, v] of Object.entries(theirs)) {
    if (v == null || v === '') continue;
    const ours = id === 'capital' ? m.capital : live.get(`${m.id}|${id}`);
    if (ours == null || ours === '') {
      filled++;
      if (id === 'capital') sql.push(`UPDATE nations SET capital = ${q(v)} WHERE id = ${q(m.id)} AND capital IS NULL;`);
      else sql.push(`INSERT INTO figures (nation_id, indicator, value, value_text, source, approved_at) SELECT ${[m.id, id].map(q).join(', ')}, ${NUMERIC.has(id) ? `${q(v)}, NULL` : `NULL, ${q(v)}`}, ${q(src)}, ${q(READ)} WHERE NOT EXISTS (SELECT 1 FROM figures WHERE nation_id = ${q(m.id)} AND indicator = ${q(id)});`);
    } else if (NUMERIC.has(id) ? sameNum(Number(ours), v) : sameText(ours, v)) same++;
    else review.push({ nation: m.name, id, title, ours, theirs: v, date: pg.ts });
  }
}
for (const [id, t] of Object.entries(TITLE_FIX)) sql.unshift(`UPDATE nations SET iiwiki_title = ${q(t)} WHERE id = ${q(id)};`);

const next = String(Math.max(...readdirSync('migrations').map((f) => Number(f.slice(0, 4)) || 0)) + 1).padStart(4, '0');
const file = `migrations/${next}_iiwiki_infoboxes.sql`;
writeFileSync(file, [`-- Generated by scripts/build-iiwiki-infobox-sql.mjs from data/sources/iiwiki-infoboxes.json (read ${SNAP.read}).`,
  '-- Fills fields that were empty with the value in the nation\'s IIWiki infobox. Differences: docs/iiwiki-infobox-review.md.', '', ...sql, ''].join('\n'));

const LABEL = Object.fromEntries(JSON.parse(readFileSync('data/indicators.json', 'utf8')).indicators.map((i) => [i.id, i.label]));
LABEL.capital = 'Capital';
const fmt = (id, v) => (NUMERIC.has(id) ? Number(v).toLocaleString('en-GB') : String(v).replace(/\|/g, '/'));
const byNation = Map.groupBy(review, (r) => r.nation);
const md = [`# IIWiki infoboxes against our figures`, '',
  `Read ${SNAP.read.slice(0, 10)} from the infobox on each Member State's IIWiki page (snapshot \`data/sources/iiwiki-infoboxes.json\`).`,
  `Generated by \`node scripts/build-iiwiki-infobox-sql.mjs\`. Empty fields were filled from IIWiki (${filled} values, migration ${next}).`,
  `Below: ${review.length} fields in ${byNation.size} nations where IIWiki and we disagree. Our value stays until the owner or the`,
  `Member State decides. Ignored: ${same} fields that agree, differ only in wording ("Phi" / "Orinese Phi") or by 1% or less.`, '',
  '## Differences', ''];
for (const [nation, rows] of byNation) {
  md.push(`### ${nation}`, '', `IIWiki page: [${rows[0].title}](https://iiwiki.com/w/${encodeURIComponent(rows[0].title.replace(/ /g, '_'))}), last edited ${rows[0].date}`, '', '| Field | Ours | IIWiki |', '|---|---|---|');
  for (const r of rows) md.push(`| ${LABEL[r.id] ?? r.id} | ${fmt(r.id, r.ours)} | ${fmt(r.id, r.theirs)} |`);
  md.push('');
}
md.push('## Not read', '', `Member States without an IIWiki infobox (${nopage.length}): ${nopage.join(', ') || 'none'}.`, '');
if (unclear.length) md.push('Leaders listed in an unusual order (what the script did):', '', ...unclear.map((u) => `- ${u}`), '');
if (unread.length) md.push('Values kept in a form the script cannot read (another template, another currency):', '', ...unread.map((u) => `- ${u.replace(/\|/g, '/')}`), '');
writeFileSync('docs/iiwiki-infobox-review.md', md.join('\n'));
console.log(`${file}: ${filled} values filled; ${review.length} differences in ${byNation.size} nations; ${same} agree; no infobox: ${nopage.length}; unclear leaders: ${unclear.length}; unreadable: ${unread.length}`);
