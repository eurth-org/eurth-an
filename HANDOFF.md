# Handoff — building an.eurth.org

This document turns the approved prototype (`design/`) into a build plan.
Read `CLAUDE.md` first for the stack, tokens and hard rules.

## 1. What the site is

- The home of the Assembled Nations, Eurth's fictional "United Nations".
- In character (IC) on every page, plus one out-of-character (OOC) explainer on About (`/about#ooc`).
- Its key tool is **/stats**: the statistics of every Member State, kept by the in-character
  **Assembled Nations Statistics Organisation (ANSO)**. Players fill in missing figures. Staff review them in public.

## 2. Pages

| Route | Prototype | Contents |
|---|---|---|
| `/` | `Main.dc.html` | Hero (title, motto "Omnes loqui, nulla actio", buttons "See the states" and "Dive into the data"), Key information (4 cards), Explore (8 NavCards in nav order), "Our history" timeline (4 eras) |
| `/members` | `Members.dc.html` | 3 number cards, search (column 1 wide), A–Z list grouped by letter, each name links to IIWiki |
| `/organs` | `Organs.dc.html` | 4 photo cards (AC, SC, ITCAN, SEC); First Secretary block (2 portrait cards, Font Awesome user-tie); sortable table "First Secretaries since 1957" |
| `/agencies` | `Agencies.dc.html` | Two sortable tables (Programmes and funds; Specialised agencies); "Open" fields in italic grey, always sorted last; "Proposed: a home for AN statistics" box |
| `/missions` | `Missions.dc.html` | Intro + motto tagline "Blessed are the Peacekeepers"; counts (ongoing / ended); sortable table with status badges (shield = ongoing, circle-check = ended) |
| `/resolutions` | `Resolutions.dc.html` | Two body cards (Assembled Council, Security Council); sortable table (Number, Title, Topic, Debate opened), titles link to the forum thread |
| `/stats` | `Stats.dc.html` | See section 4 |
| `/charter` | `Charter.dc.html` | Timeline (signed, in force, first assembly); 3 principle cards (Non-interference, Arbitration before war, Common purpose); Origins (Armin Von Kent) + Treaty of Deva cover; list of bodies |
| `/news` | `News.dc.html` | Segmented topic filter (Statistics, Resolutions, Missions, Organs), news list; below it the last 50 topics from the forum category Diplomacy › Assembled Nations (server-rendered, cached 5 minutes) |
| `/about` | `About.dc.html` | IC intro, mission (3 items), Learn more (3 NavCards), OOC explainer with 6 Q&As and "Join Eurth" |
| `/contact` | `Contact.dc.html` | Form (name or nation, email, topic, message with a 300-word counter); HQ card; OOC card |

Shared components (in `design/`): `Header.dc.html`, `Footer.dc.html`, `NavCard.dc.html` (props: `page`, optional `text`).

## 3. Components to build first

- `Header` (logo row, minor nav, language menu, main nav row, burger at ≤899px)
- `Footer` (link grid + full-width navy band with "© Eurth.org")
- `NavCard` (one source of image, alt, title and text per page; reused on Home and About)
- `ChartStage` (bar chart, pie and treemap, run by `src/lib/chart-stage.ts`) and `DownloadRow` ("Download as" buttons)
- `PhotoCard`, `StatCard`, `SegmentedControl`, `SortableTable`, `Timeline`, `OocBox`, `Button` (primary/secondary), `Badge`
- `Icon` (Font Awesome Free solid paths, inline SVG)

## 4. /stats in detail

Four zones, each with its own full-width background, plus an "On this page" jump nav:

1. **Explore the map** (`#F6F7FC`): 4 totals cards (Reporting Member States; Wurld population; Land area;
   Complete records as `89.7% (96 of 107)`, which links to zone 3); controls on the 4-column grid
   (figure switch in columns 1–2, tile sort `Name | Desc. | Asc.` in column 3, search in column 4 with the
   label inside the field); in columns 1–3 the tile map, bar chart, pie or treemap (switch in the card) with a
   "Download as" row (PNG, SVG, Markdown, JSON, Copy image) underneath (2026-12-13), the selected nation's key figures in column 4 ("Full profile", "Edit").
   **Country profile** (own section below the map, 2026-12-06): key figures and one panel per topic on the
   4-column grid; topics without data are named below. "Edit this profile" turns every panel into fields, empty
   ones marked "No data"; changed fields are marked with text and an icon. "Review changes" lists each change
   (now → new); "Confirm and send" posts it to `/stats/submit`, which stores a pending submission and creates a
   card on the AN board. Out-of-character topics (Players) are not editable there.
2. **Compare all states** (white): sortable table, top 15 + "Show all" (column 4, angles-down/up icon).
3. **Help fill data gaps** (`#FBF7EF`): progress bar (striped, animated, Aqua-style); data requests
   (`ANSO/DR/2026/001`, missing indicator, national focal point, "Submit figures" opens the profile editor
   on the requested fields); **public review queue** (sortable; Pending review / Approved / Returned for clarification).
4. **Use the open data** (white): how to use the JSON, terms of use (only the Eurth map and IIWiki),
   citation line, sample record with "Copy JSON".

Rules: missing values show "No data" on salmon. GDP (nominal) = population × GDP per capita.
Density = population ÷ land area.

## 5. Data model (D1)

The database exists (created 2026-12-05). It is empty: no tables yet. Bind it in `wrangler.jsonc`:

```jsonc
"d1_databases": [
  { "binding": "DB", "database_name": "an-stats", "database_id": "9beb4b45-5a06-4411-aae5-c71a4ae5baf0" }
]
```

```sql
CREATE TABLE nations (
  id TEXT PRIMARY KEY,            -- slug, e.g. 'orioni'
  name TEXT NOT NULL,
  aliases TEXT,                   -- JSON array of other names, e.g. ["Greater Galicia"]
  status TEXT NOT NULL CHECK (status IN ('member','npc','unverified','former')),
  capital TEXT,
  continent TEXT,
  subcontinent TEXT,
  contributor TEXT,               -- eurth.org username of the focal point, nullable
  npc_player TEXT,                -- from the NPC list, nullable
  npc_category TEXT,              -- Owned / Anchor / Lore / Minor
  npc_status TEXT,                -- e.g. 'Candidate for adoption'
  iiwiki_title TEXT
);
CREATE TABLE data_requests (      -- ANSO/DR/2026/001 …; one per nation and kind, open until supplied or confirmed
  id INTEGER PRIMARY KEY,
  ref TEXT UNIQUE NOT NULL,
  nation_id TEXT NOT NULL REFERENCES nations(id),
  kind TEXT NOT NULL CHECK (kind IN ('missing','confirm')),
  indicators TEXT NOT NULL,       -- comma-separated: population, area_km2, gdp_per_capita, capital
  note TEXT,                      -- for 'confirm': what the other sources say
  opened_at TEXT NOT NULL,
  closed_at TEXT,
  submission_id INTEGER REFERENCES submissions(id)
);
CREATE TABLE figures (            -- full history; the latest approved row per (nation, indicator) is live
  id INTEGER PRIMARY KEY,
  nation_id TEXT NOT NULL REFERENCES nations(id),
  indicator TEXT NOT NULL CHECK (indicator IN ('population','area_km2','gdp_per_capita')),
  value REAL NOT NULL,
  source TEXT,
  submission_id INTEGER REFERENCES submissions(id),
  approved_at TEXT NOT NULL
);
CREATE TABLE submissions (
  id INTEGER PRIMARY KEY,
  ref TEXT UNIQUE NOT NULL,       -- 'ANSO/SUB/2026/0001'
  nation_id TEXT NOT NULL REFERENCES nations(id),
  payload TEXT NOT NULL,          -- JSON: { population?, area_km2?, gdp_per_capita? }
  source TEXT,
  submitted_by TEXT NOT NULL,     -- Discourse username
  submitted_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','approved','returned','rejected')),
  reviewer TEXT,
  reviewed_at TEXT,
  note TEXT,                      -- reviewer's question when returned
  topic_id INTEGER                -- the card's topic in AN tasks on eurth.org (see §6, sync)
);
```

The live schema is in `migrations/`; the block above is a summary.

**Master table: topics and indicators (2026-12-05).** Every value is a row in `figures` with `value` (number) or
`value_text` (text), for an indicator in `indicators` (id, topic, label, kind number/money/percent/text, unit),
grouped in `topics` (Identity, Geography, People, Economy, Government, Defence, and Players, out of character).
The registry is `data/indicators.json`. Seeded from every column of the Country Log and the NPC list
(822 values; coverage per indicator in ROADMAP). Views of the same table:
per country (the /stats profile), per topic (the /stats "Data by topic" tables), wikitext per topic for IIWiki
(`/stats/wikitext/<topic>.txt`), and JSON/CSV for the Eurth map (`/stats/data.json`, `?topic=`, `?status=all`).
**Calculated indicators (2026-12-06, owner).** Seven indicators are no longer typed but calculated
(`src/lib/derive.ts`): total area, water %, HDI (UN 2010 method; GDP per capita in A$ stands in for GNI per head),
armed forces personnel, defence % of budget, continent (from the sub-continent, where every nation agrees on its
continent; Cashari Archipelago spans two, so its nations keep their stored continent) and the exchange rate text. A
calculated value replaces the stored one once its inputs are known; its date is that of its newest input. New inputs
for HDI: life expectancy at birth, expected and mean years of schooling (migration 0010). Ideas not built: oil balance
as a check, defence spending in A$, soldiers per 1,000 people.
**Measured land area (2026-12-06, owner: show both first).** The Eurth map maintainer will serve the land area
measured from each nation's borders (`docs/map-area-feed.md`). It is stored as its own indicator,
`measured_area_km2`, and shown next to the land area Member States entered; it does not replace it. A gap of more
than 10% opens a "please confirm" data request. Import: `scripts/import-map-areas.mjs`. First import 2026-12-06
(migration 0012): 116 nations, 38 requests. How the map measures is in `docs/map-area-feed.md`. Whether the
measured area later replaces the entered one is still open.
**IIWiki infoboxes (2026-12-07, owner: fill what is empty, review what differs).** The infobox on each Member
State's IIWiki page was read (108 of 113 have one) and compared field by field. Migration 0013 filled 417 empty
fields (official name, demonym, largest city, heads of state and government, currency, HDI, ISO code and a few
GDP figures) and corrected Aurora's IIWiki title. 115 differences in 58 nations wait for review in
`docs/iiwiki-infobox-review.md`; our values stay until then. Migration 0014 cleared four heads of government that held a government
type (rows with a missing cell in IIWiki's list of heads of state).
**Eurth map alignment (2026-12-05).** The map (map.eurth.org) is a separate, actively kept source; a snapshot of its
127 records is `data/sources/eurth-map.json` (values read from its bundle, code not run). Migration 0007: Aurora's
id became `aurora-eurth` (the map's id), Lenelia (old name) merged into Mejilia, Sentist State is an alias of
Sentist States, the 9 nations only the map knows were added (5 player nations as unverified, 4 NPCs), and
non-member nations got their population, area and GDP. Open data: `updated` and per-figure dates, `Last-Modified`.
**Decided 2026-12-05 (`data/decisions.json`):** where the map and our figures differ, the owner reviews each
difference per nation (`map_figures.choices`); until then our value stands. Kalei, Nova Occidentalis, Piekinigaje,
Caliveis and Breugua became Member States (113). Every nation on the map has a record: the map can read
`/stats/data.json?status=all`.
**Correction (2026-12-06):** the map decision was first recorded as "the map wins", and migration 0008 put the
map's 129 figures and 17 capitals live (new dated rows; the replaced values are still in the history). The owner had
chosen review per nation. Migration 0009 (2026-12-06, owner's request) rolled 0008 back: replaced figures got their
earlier value as a new dated row, figures the map had added where there was no data were removed, capitals and the
21 data requests 0008 closed are as before. The new Member States stay. The open differences are in
`docs/map-review.md` (146 in 64 nations).

**IIWiki lists (2026-12-05).** 12 simple country tables from IIWiki's "Lists of Eurth" are imported (snapshot
`data/sources/iiwiki-lists.json`, migration 0006, 1,295 values): currencies, heads of state and government type,
legal systems, total and water area, HDI, school leaving age, armed forces, death penalty years, drinking age,
ANCAO airport prefixes, mains electricity and oil. New topics: Law, Infrastructure, Energy (66 indicators in 10 topics).
Left out on purpose (owner, 2026-12-05): military equipment lists, and complex or text-heavy tables (rights and law
matrices, trade, languages, time zones, smoking and euthanasia statuses). The full inventory is in
`data/sources/iiwiki-lists-inventory.md`.

D1 is the master. It replaces the owner's old Google Sheet; there is no two-way sync with the Sheet.
Seed D1 once from `data/nations-master.json`. After that, figures change only through approved submissions,
and the list of nations only through approved proposals (§6, Managing nations).

**Master list (built 2026-12-05).** `scripts/build-master-list.py` merges every source into
`data/nations-master.json` (and a `.csv` to open in a spreadsheet): 157 nations. Sources, kept as snapshots in
`data/sources/`: the main sheet "Countries on Eurth" (with its Area and GDPPC tabs), the Country Log (WurldLog),
the NPC list, and IIWiki (Template:Countries_of_Eurth, Category:Countries_(Eurth), the countries table on the
page "Eurth", List of countries by GDP on Eurth; read via Chrome, the wiki blocks scripts). Owner decisions:

- **Every nation goes in, with a status.** `member` (108: the sheet's 107 plus Marcendy, as in the IIWiki
  template) is what /stats shows. `npc` (16, only in the NPC list), `unverified` (14, only in the IIWiki
  category or the Country Log, e.g. Cruciastada) and `former` (19, marked former on IIWiki or only in old
  ranking tabs) are kept for checking and history.
- **Figures are seeded from the main sheet**, also where IIWiki is newer (Aldace, Erisoria). Every
  disagreement with another source is a review flag in the master list (29 flags on 13 members).
- **Each review flag becomes a `confirm` data request** on /stats, so the nation's player confirms or corrects
  the figure through the phase 4 review flow. Missing figures become `missing` data requests.
- Marcendy is not in the sheet: its figures come from IIWiki and carry `confirm` requests.

Public endpoint: `GET /stats/data.json`, one record per Member State:
`{ id, name, capital, population, area_km2, gdp_per_capita, currency: "A$", contributor, source }`,
with `null` for no data. Cache it and purge it when a submission is approved.

`GET /stats/data.csv`: the same records as CSV (empty cell for no data), for spreadsheets. Anyone who wants the
figures in Google Sheets uses `=IMPORTDATA("https://an.eurth.org/stats/data.csv")`; the sheet refreshes itself
(about hourly) and is read-only. Edits in a sheet go nowhere: changes go through a submission.

## 6. Login and review flow

- **DiscourseConnect provider** on eurth.org (already enabled by the owner). Store the shared secret as
  `wrangler secret put DISCOURSE_CONNECT_SECRET`. Verify the HMAC on return. Keep a signed session cookie.
- **Reviewers** = members of the Discourse group `staff` (fallback: `admin` or `moderator` true).
- Flow: a logged-in member submits figures with a source → status `pending` → visible in the public queue →
  a first staff member **recommends** it (status `recommended`) → a second, different staff member **approves** it
  (writes `figures` rows, updates `data.json`). Either step can instead return it with a question or decline it.
- Optional later: Discord webhook on approval.
- Anti-spam: login required to submit, a rate limit per user, server-side validation of numbers.

**Staff decisions (vote in the staff topic https://eurth.org/t/18409, closed 2026-12-21, 6 voters).**
1. Everyone in the `staff` group may review (5 of 6). One voter preferred a small team of 2–3 moderators
   overseen by an admin, so the work does not fall to "someone else". Proposed answer, not yet agreed: two staff
   members take Clearance duty each week and keep the queue under a week old; the board shows who.
2. **Two approvals for every submission** (5 of 6): one recommends, a second approves. The same person can never
   do both. Store who recommended and when (`recommended_by`, `recommended_at`) next to `reviewer`.
3. **Nobody reviews their own nation** (6 of 6). The site blocks either step when the reviewer is the submitter
   or is listed as the nation's focal point (`nations.contributor`). Staff who play a nation must be listed there.
4. **Login required to submit** (6 of 6), with the eurth.org account. The name and email fields go away;
   `submitted_by` is the Discourse username.
5. **The submitter gets a forum message** (PM from `system`) when the submission is approved, returned with a
   question or declined, as well as the status in the public queue (6 of 6).

### Managing nations (agreed 2026-12-31)

Staff propose a change at `/members/manage`, a second staff member approves it (README, "Managing nations"). It
follows the forum rules in "Taking a Break" (https://eurth.org/t/18475) and "Your Place on the Map"
(https://eurth.org/t/17687):

- A new nation is proposed when its player graduates from the Academy, and approved once it is on the map: from then
  on it is canon.
- Removing a nation and making it an NPC need an **administrator**. When an administrator proposed it, a second one
  approves. The third outcome, a reduction, is an ordinary submission with a smaller land area.
- Nothing is deleted. A removed nation is `former`: out of every list and total, still in `data.json?status=all`.

### Sync between the website, the forum and spreadsheets (agreed 2026-12-05)

Rule: every kind of information has **one master** and flows **one way**. No two-way sync.

| Information | Master | Flows to | How |
|---|---|---|---|
| Statistics (figures) | Website (D1) | Spreadsheets, map, IIWiki | `data.json` and `data.csv`, read-only |
| Submissions and decisions | Website (D1) | Forum board | The site creates and moves the card |
| The list of nations | Website (D1) | Forum board, map, IIWiki | Card with a checklist; map and IIWiki by hand |
| Who handles a task | Forum board | — | Stays on the board |
| Contact messages | Website form | Forum board | Built in phase 2 (`src/lib/contact.ts`) |
| News, resolutions, missions | Forum | Website | Read from Discourse; forum feed on /news exists, rest in phase 5 |

**The board.** Assembled Nations board on eurth.org (https://eurth.org/boards/assembled-nations/2, staff only),
reading the private category Documentation › AN tasks (ID 96). Each column is tied to a tag:
Received `an-received` → Assigned `an-assigned` → In progress `an-in-progress` → Awaiting reply
`an-awaiting-reply` → Clearance `an-clearance` → Completed `an-completed` (closes) / Declined `an-declined` (closes).

**Website → forum (phase 4).**
- A new submission is saved as `pending` and creates a topic in AN tasks tagged `an-received`, posted as `system`
  (same route as the contact form). The topic links to the review page on an.eurth.org. Store its id in
  `submissions.topic_id`.
- Decisions are made **on the website only**, because approving writes `figures`. After each decision the site
  re-tags the card: recommended → `an-clearance`, approved → `an-completed`, returned with a question →
  `an-awaiting-reply`, rejected → `an-declined`.
- Staff move cards through Assigned and In progress by hand; those steps change no data. Clearance is the real
  second step (decided 2026-12-21): a card reaches it only when a first staff member recommends the submission.
- The Discourse API key needs the scope **topics → update** as well as **topics → write** (for re-tagging).

**Forum → website (phase 5).** The forum feed is cached for five minutes, so a webhook adds little before phase 5.
- A Discourse webhook (Admin → Webhooks; topic events) POSTs to an.eurth.org, signed with a shared secret
  (`wrangler secret put DISCOURSE_WEBHOOK_SECRET`; verify `X-Discourse-Event-Signature`).
- The site uses it only to refresh caches (forum feed, later news, resolutions, missions). It never changes D1.
  A card dragged to Completed or Declined on the forum does not approve or reject anything; each submission
  card says "Decide on an.eurth.org".

**Website → spreadsheets.** `/stats/data.csv` with `IMPORTDATA` (see §5). Read-only.

**Do not:** sync a sheet two ways; decide by dragging cards; talk to the submitter in the board topic
(AN tasks is private). Questions to the submitter go through the site, optionally with a Discourse PM from
`system`.

## 7. Phases (one session each; plan first, then build)

1. **Scaffold**: Astro + Cloudflare adapter, tokens, fonts, layout, Header, Footer, Icon, Button.
   Done when: an empty page with header and footer matches the prototype at 1440 / 900 / 390px.
2. **Static pages**: all pages except /stats, with the shared components. Data from JSON files in `data/`.
   Done when: every page matches its prototype, and all tables sort with the shared component.
3. **/stats, read-only**: D1 schema and seed, map, profile, table, data gaps, open data, `data.json` and `data.csv`.
   Done when: the numbers match `data/nations-master.json` and the completion figure updates from the data.
4. **Login and review** (built 2026-12-30): DiscourseConnect, submit form, public queue, two-step review (one staff member
   recommends, another approves, neither from the submitter's nation), return or decline; a forum message to the
   submitter on each decision; a board card per submission, re-tagged on each step
   (see §6, staff decisions and sync). The Discourse webhook for cache refresh moved to phase 5.
   Done when: a test submission goes from pending via recommended to approved by two different staff members, the
   public numbers change, and the submitter gets a forum message.
5. **Live content** (later): resolutions, news and missions from Discourse categories or tags.

## 8. Out of scope for now

Nation pages (`/members/<id>`), voting on resolutions, multi-language content (the language menu stays a
stub with Anglish only), site-wide search. These are good next steps after phase 4.

## 9. Open questions for the owner

- Exact Discourse category and tag names for resolutions, news and missions.
- ~~Final emblem files~~ Settled 2026-12-05: the emblem is the laurel wreath with a plain white dove (the Apple 🕊️ dove). The files in `design/assets/` are final; only the photos are placeholders.
