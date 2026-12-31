# Roadmap — an.eurth.org

This file is the track record of all work on the site: what is done, what is in progress, and what comes next.
Update it with every change. Put new entries at the top of each section. Date format: YYYY-MM-DD.

Status labels: ✅ done · 🔨 in progress · 📋 planned · ⏳ delayed · 💡 idea (not yet agreed)

---

## In progress

- 🔨 **First live review.** Login and review are live since 2026-12-30. Logging in and the first approval work: three
  submissions were recommended that night. Still to prove: a second staff member approves one, and the forum message
  reaches a sender.
- 🔨 **Cards did not move on the board.** Found 2026-12-31: submissions 0006 and 0007 are recommended, but their cards
  are still in Received. Likely cause: the forum API key lacked the scope `topics` → `update`. The key was replaced that
  night and creates cards; the next decision shows whether it also moves them. Cards from before stay put: staff drag
  0001, 0006 and 0007 to Clearance by hand.
- 🔨 **First live use of Manage nations.** The first real proposal (2026-12-31) got its card. Still to prove: a second
  person approves it and the card moves.
- 🔨 **Account menu goes live.** Built and tested on a local copy (see Done, 2026-12-31). Still to do: the deploy.

## Next (build phases, see `HANDOFF.md` §7; order agreed with staff 2026-12-21)

- 📋 **Review the 7 waiting submissions.** Sent before login existed, so the site cannot message the senders: staff
  answer them by email (the address is on the card).
- 📋 **Focal points.** The own-nation rule needs the right name in `nations.contributor`. On 2026-12-30, 40 of 113
  Member States say "User" and 23 are empty. Staff can fix them at `/members/manage?show=nobody`, one at a time.
- 📋 **Trial with a few players.** Before it opens to everyone, a few players update their own nation and staff
  review those submissions for real. Shows whether two approvals are workable for a small staff.
- 📋 **Clean up the data.** Work through the open data requests (63 on 2026-12-21) and the reviews below, until
  every record is complete and nothing contradicts.
- 📋 **Eurth map review (owner).** 146 differences between the map and our figures in 64 nations, listed in
  `docs/map-review.md`. The owner picks "map" or "ours" per nation and field; a migration then sets the live values.
- 📋 **IIWiki infobox review (owner).** 115 fields in 58 nations where the nation's IIWiki infobox and our figures
  disagree (37 populations, 18 land areas, 13 GDP per capita, 11 capitals, heads and currencies), listed in
  `docs/iiwiki-infobox-review.md`. Tavok: the infobox names President Tomas Rykstra and Prime Minister Ilyra
  Solen; we have Ilyra Solen as President and no head of government. Also open: 5 Member States without an infobox (Breugua, Kalei, Nova Occidentalis, Sa Ma Khom,
  Ymutz-Mizlan) and Vosarkia's and Kíziáuke's heads (a council and joint chancellors).
- 📋 **38 land areas to confirm.** The first map import (2026-12-06) found 38 Member States whose entered land
  area differs from the measured one by more than 10% (Florentia, Volhynia and Salvia by more than 2.5 times). Each
  has a "please confirm" data request on /stats. Then decide whether the measured area replaces the entered one.
- 📋 **Sync to IIWiki.** Put the clean figures on IIWiki (the wikitext tables on /stats), and point readers to the
  AN page for updates.
- 📋 **Thematic maps.** Use the clean data to power maps of population, GDP and other figures (the Eurth map can
  read `/stats/data.json`).
- 📋 **Annual data call.** Every year, a data request round to every Member State. (A new nation already gets a
  request for its missing key figures when staff add it.)
- 📋 **Phase 5: Live content.** Resolutions, news and missions fed from Discourse categories or tags, with a Discourse
  webhook that refreshes the site's caches (moved from phase 4: the forum feed is at most five minutes old). (The News page
  already lists the latest forum topics; see Done.)

## Later (agreed direction, not yet scheduled)

- 📋 IIWiki cleanup (staff): remove former nations from current IIWiki tables, or move them to the "Defunct
  nations" sections, and decide on the nations that are missing from the main sheet. The list is
  `docs/iiwiki-cleanup.md`; rerun the scan in Chrome and `node scripts/iiwiki-cleanup-report.mjs` to update it.
- 📋 Run the map import on a schedule (weekly is enough) instead of by hand.
- 📋 Data requests for the HDI inputs (life expectancy, expected and mean years of schooling): no Member State has
  them yet, so every HDI is still the value players typed.
- 📋 Data requests for the new topics (identity, currency and leaders are filled for 2 to 8 Member States only).

- 📋 Nation pages (`/members/<id>`): flag, figures, ranks, missions, resolutions, IIWiki link. Every nation
  name on the site links there.
- 📋 Real Eurth map on /stats (from map.eurth.org), coloured by the chosen figure.
- 📋 AN-made images in place of the placeholder stock photos.
- 📋 Discord webhook when a submission is approved or a resolution is added.

## Ideas (not yet agreed)

- 💡 **Clearance duty** (proposed to staff 2026-12-21, not yet agreed): every staff member may review, and two
  staff members take Clearance duty each week, so the queue never waits longer than a week. The board shows who.
- 💡 More calculated figures: defence spending in A$, soldiers per 1,000 people, years of oil reserves, GDP per
  capita in the national currency. And checks: oil production − consumption ≈ exports − imports (3 of 8 nations
  are off by more than 10%), largest city smaller than the nation.

- 💡 A "system of government" description next to the government type category, from the IIWiki infoboxes.
- 💡 Store the map's measured water area too (19 nations have lakes); it covers large lakes only, so it would sit
  next to the entered water area, like land.
- 💡 Group or filter the data request cards on /stats (63 open after the map import make a long page).

- 💡 Cloudflare Turnstile on the contact form if the spam trap and rate limit are not enough.
- 💡 Self-host a favicon set (PNG and ICO) from the final emblem files once they arrive.
- 💡 Site-wide search (Cmd+K) across nations, resolutions, agencies and people.
- 💡 "My nation" view after login: your data gaps, open votes, your missions.
- 💡 Voting on resolutions on the site, with a roll-call map linked to the debate thread.
- 💡 Yearly data snapshots and charts over time.
- 💡 One shared data layer that feeds the map, IIWiki infoboxes, Governmint, Eurth Board and the Discord bot.
- 💡 "Situation room" page for live crisis events (Security Council vote, timeline, map).
- 💡 Full-text, citable Charter articles and resolutions, synced to IIWiki.
- 💡 "Assembled Nations kit": a template that other worldbuilding communities can fork.

---

## Done

### 2026-12-31 — Account menu (built, not yet live)
- ✅ **A menu under your username**, on every page: tasks, tools and log out. Staff find Review submissions, Manage
  nations, Add a nation, nations without a focal point, and the AN task board. Members find their submissions, their
  country profile and the data requests for their nation. On phones it is at the top of the menu.
- ✅ **A red counter** with what waits for you personally, next to your name and on the phone menu button. Always a
  number with a white ring, never only a colour. New colour token `--an-alert`, for this counter only.

### 2026-12-31 — Manage nations
- ✅ **Live.** Migration 0016 applied, site deployed. Checked: 165 nations, 113 Member States, 3,225 figures,
  7 submissions and 63 data requests kept; the open data is identical; the pages ask signed-out visitors to log in.
- ✅ **Staff add and remove nations on the site**, at `/members/manage`: add a new player's nation, remove one, make it
  an NPC (with a new name if needed), bring it back, or change its focal point. One staff member proposes, a second
  approves. Nobody approves a change to their own nation, and removals and NPCs need an administrator, as the forum
  rules ask. A new nation waits until it is on the Eurth map.
- ✅ Nations are never deleted: a removed nation keeps its figures and can come back. Its open data requests and
  submissions close when it leaves, and the senders get a message.
- ✅ Every proposal gets a card on the AN board with a checklist for the Eurth map and IIWiki. Every step is kept in a
  history.
- ✅ Home and Member States read the list of nations from the database instead of a fixed file. This also corrects the
  IIWiki link of Aurora.

### 2026-12-30 — Phase 4: login and two-step review
- ✅ **Live.** Login secret set on the Worker and on the forum, migration 0015 applied, site deployed. Checked: all
  7 submissions, 3,225 figures and 63 data requests kept; the forum accepts the site's login request and refuses a
  forged one; sending figures without login is refused.
- ✅ 2026-12-30 **Login with a eurth.org account, for every member.** Same method as the Eurth quiz (DiscourseConnect).
  "Log in" sits in the header and becomes your username. Sending figures needs a login; the name and email fields are
  gone. If the login runs out while someone types, their draft is kept.
- ✅ 2026-12-30 **Two-step review at `/submissions`.** One staff member recommends, another approves, and the figures go
  live at once. Either can return the figures with a question or decline them with a reason. The site refuses the
  sender, the nation's focal point, and an approval by the recommender. It warns when a live value changed after the
  figures were sent. Members see their own submissions there, with the full history.
- ✅ 2026-12-30 **Correct and send again.** A returned submission opens in the editor with everything filled in, and
  keeps its reference and card.
- ✅ 2026-12-30 **"This value is correct".** Data requests that ask to confirm a figure could not be answered, because the
  editor only took changes. Those fields now have a tick box. Approved figures close the data request they answer.
- ✅ 2026-12-30 **Forum messages and cards.** The sender gets a message when figures are approved, returned or declined.
  The site moves the card on the AN board and closes it at the end. If the forum is down, the decision stands and the
  reviewer sees what to do by hand.
- ✅ 2026-12-30 **Database (migration 0015):** status `recommended`, who recommended and approved, a history per
  submission, and removed figures as a dated row instead of a deletion.

### 2026-12-21 — Staff decisions on the review process
- ✅ 2026-12-21 **Five decisions by vote in the staff topic** (https://eurth.org/t/18409, 6 voters): everyone in
  `staff` may review (5 of 6); two approvals for every submission (5 of 6); nobody reviews their own nation
  (6 of 6); login required to submit (6 of 6); a forum message to the submitter on each decision (6 of 6).
  Recorded in `HANDOFF.md` §6 and §7. One voter asked for a small team of 2–3 moderators instead; the proposed
  answer is a weekly Clearance duty (see Ideas).
- ✅ 2026-12-21 **Next steps reordered with staff:** phase 4, a trial with a few players, data cleanup, sync to
  IIWiki, thematic maps, and an annual data call.

### 2026-12-13 — Charts on /stats
- ✅ 2026-12-13 **Bar chart, pie and treemap next to the tiles (owner), after the budget charts of gov.eurth.org.** A
  Tiles | Bar | Pie | Treemap switch in the explore card, for the chosen figure. Hover or keyboard focus shows the
  exact value, share and rank; selecting a nation works as on the tiles; search filters the bars and dims the rest
  of the pie and treemap. Bars: the first 20, with a button for all. Pie: the eight largest, numbered in the
  slices and in the legend, and "Others". Treemap: as many nations as have room for a name, and "Others".
  The pie and treemap show total GDP in place of GDP per capita, and nothing for density: those two do not add up.
- ✅ 2026-12-13 **"Download as" row** under every view: PNG, SVG (fonts included), Markdown table, JSON, and "Copy
  image". Code: `src/lib/charts.ts` (drawing), `chart-stage.ts` (hover, downloads), `chart-export.ts` (files);
  components `ChartStage` and `DownloadRow`. The eight chart colours are checked for colour blindness.

### 2026-12-06 — Calculated fields: HDI, areas, armed forces, exchange rates
- ✅ 2026-12-07 **Cleared four wrong heads of government.** Tavok, Centennia Cardina, Pentium and Stedoria had their
  government type as head of government: their rows in IIWiki's list of heads of state miss a cell (migration 0014;
  `scripts/build-master-list.py` now drops such a cell). Their infoboxes name no head of government, except Tavok's
  (in review).
- ✅ 2026-12-07 **Fields filled from the IIWiki infoboxes (owner: "check all other fields as well").** Read the
  infobox on every Member State's IIWiki page in Chrome (snapshot `data/sources/iiwiki-infoboxes.json`).
  `scripts/build-iiwiki-infobox-sql.mjs` filled 417 empty fields (migration 0013): 91 official names, 96 demonyms,
  70 largest cities, 48 heads of state, 30 heads of government, 29 currencies, 25 HDI values, 15 currency codes,
  10 ISO codes, 3 GDP per capita. Heads of state now cover 94 of 113 Member States (was 46), heads of government 61
  (was 31). Differences go to review, not live. Aurora's IIWiki link fixed (page "Aurora"). The list of heads of
  state page itself had not changed since the 2026-12-05 import.
- ✅ 2026-12-06 **First import of the measured land areas.** The map maintainer published
  `map.eurth.org/data/areas.json` (116 nations) and answered the four questions (now in `docs/map-area-feed.md`).
  Migration 0012 stores 116 measured areas (dated 2026-11-24, when the outlines were retraced) and opens 38 "please
  confirm" requests (ANSO/DR/2026/026 to 063); each names both figures. The import maps the map's `sentist-state`
  to our `sentist-states`.
- ✅ 2026-12-06 **Measured land area, shown next to the entered one (owner: "show both first").** New read-only
  indicator `measured_area_km2` (migration 0011). The profile shows "Measured on the map" under Land area, with the
  gap ("entered figure is 11% smaller"); the editor shows it read-only with where it comes from. Import:
  `scripts/import-map-areas.mjs` stores each measured area as a dated figure (only when it changed, so reruns are
  safe) and opens a "please confirm" data request for a Member State whose entered land area differs by more than
  10%. Tested with a sample feed; no real data yet.
- ✅ Seven indicators are calculated, not typed: total area (land + water), water %, HDI, armed forces personnel
  (active + reserve + paramilitary), defence % of budget, continent (from the sub-continent) and the exchange rate
  (from the value of one unit in A$). Shared by /stats, the topic tables, the wikitext and the open data.
- ✅ HDI follows the UN method: three new inputs (life expectancy at birth, expected and mean years of schooling,
  migration 0010) plus GDP per capita. The 17 HDI values players entered stay until a nation has all three inputs.
- ✅ The editor shows calculated fields read-only with their rule and recalculates them while people type. The
  review step and the staff card list the calculated values that change with the edit.
- ✅ Results: the exchange rate now shows for 70 Member States (was 2). Contradictions settled by the calculation:
  Gallambria (total area −30 km², water % 9.17 → 8.4, armed forces −5,000), Marchyydion (armed forces −10,000),
  Mejilia (armed forces +91), Mikochi (exchange rate "150 = $1" contradicted its value of A$0.06 per unit).

### 2026-12-06 — Editable country profile; sticky header; map decision corrected
- ✅ Sticky header: the logo row scrolls away, the main nav stays at the top with a small emblem (the name too on
  wide screens). On phones a compact bar with the burger stays. Anchors land below it.
- ✅ /stats: the country profile has its own section below the map. Key figures, then one panel per topic on the
  4-column grid; topics without data are named.
- ✅ "Edit this profile": every panel becomes fields, empty ones marked "No data". Changed fields are marked with
  text and an icon; wrong input gets a message. "Review changes" lists each change (now → new) with the sender's
  name, email and source; "Confirm and send" stores a pending submission (`ANSO/SUB/2026/0001` …) and creates a
  card in the Received column of the AN board. The server works out the changes again; spam trap and rate limit
  as on the contact form. Replaces "Suggest an edit" (contact form). "Submit figures" on a data request opens the
  editor on the requested fields.
- ✅ The review queue lists submissions (reference, nation, fields, date, status); figures stay with staff.
- ✅ The column next to the map keeps the selected nation's key figures, with "Full profile" and "Edit".
- ✅ Form field styles are shared (`global.css`) by the contact form and the profile editor.
- ✅ Correction: the map decision of 2026-12-05 was recorded wrongly as "the map wins". The owner chose review per
  nation. `data/decisions.json`, HANDOFF and the build script now follow that rule; `docs/map-review.md` lists the
  146 open differences.
- ✅ Migration 0009 rolls back 0008 (owner's request), applied locally and live: 101 figures got their earlier value
  back as new dated rows, 28 figures the map had added where there was no data were removed, 17 capitals restored,
  21 data requests open again (25 open). Check: all 660 core values in `/stats/data.json?status=all` match the
  master list. The five new Member States stay.

### 2026-12-05 — Map figures applied (recorded in error, see 2026-12-06); five new Member States
- ✅ Owner decisions (`data/decisions.json`): ~~where the map and the other sources differ, the map's population, land
  area, GDP per capita and capital are the live values~~ (wrong: the owner chose review per nation); Kalei, Nova Occidentalis, Piekinigaje, Caliveis and Breugua
  are Member States (now 113).
- ✅ Migration 0008: 129 figures and 17 capitals from the map (dated, the replaced values stay in the history),
  21 data requests answered by the map closed, 1 opened (Breugua's land area). Applied locally and live.
- ✅ Check: no differences left between /stats/data.json?status=all and the map; every map nation has a record.

### 2026-12-05 — Ready for the Eurth map: ids, missing nations, dates
- ✅ Compared the map's 127 records (snapshot `data/sources/eurth-map.json`) with the master table: 38 populations,
  36 GDP per capita figures, 26 land areas and 5 capitals differ among members; where they do, the map matches the
  Country Log or IIWiki only 4–5 times. Decision on whose figures win is open.
- ✅ Stable ids: Aurora is `aurora-eurth` (as on the map). Rule: an id never changes; renames change the name and
  add an alias (`data/aliases.json`). Lenelia is the old name of Mejilia (merged); Sentist State = Sentist States.
- ✅ Nations on the map without a record: 11 were already in the master table as NPC, unverified or former (read
  them with `?status=all`); 9 more added from the map: Kalei, Nova Occidentalis, Piekinigaje, Caliveis, Breugua
  (player nations, unverified until staff decide) and Elbenau, Veldoria, Havenburg, Rupes Nigra (NPCs). Veldoria
  and Elbenau are separatist states inside Velaheria, not other names for it.
- ✅ Non-member nations now have population, area and GDP in D1 (37 values), so the map gets figures for NPCs too.
- ✅ Open data: `updated` per record, `population_updated`, `area_km2_updated`, `gdp_per_capita_updated`, and a
  `Last-Modified` header. Migration 0007, applied locally and live.

### 2026-12-05 — IIWiki cleanup list: former nations in current tables
- ✅ Scanned 79 "Lists of Eurth" pages (equipment lists left out): 97 tables list nations. Tables under a heading for
  former nations ("Defunct Nations", "Retired countries", "Former Dynasties": 6 tables) are left alone.
- ✅ `docs/iiwiki-cleanup.md`, every occurrence with page, section, table and row: 71 rows naming 21 former nations
  (including cities of a former nation), 46 rows naming 21 nations missing from the main sheet (e.g. Tonkah,
  Dazhdinia, Walneria, Cruciastada: current or former?), 7 rows that are not Eurth countries (e.g. Kaseka, from
  another world) and 5 rows naming nations without a page.
- ✅ Scan snapshot in `data/sources/iiwiki-former-scan.json`; report built by `scripts/iiwiki-cleanup-report.mjs`.

### 2026-12-05 — IIWiki lists imported into the master table
- ✅ 12 simple country tables from IIWiki's "Lists of Eurth" (snapshot with revision ids in
  `data/sources/iiwiki-lists.json`, migration 0006): 1,295 values, applied locally and live.
- ✅ 30 new indicators and 3 new topics (Law, Infrastructure, Energy): now 66 indicators in 10 topics. Coverage among
  the 108 Member States: government type 84, currency 70, ANCAO prefix 62, head of state 45, plugs and voltage 33,
  armed forces about 23, death penalty 23, oil about 18, HDI 17, legal system 9.
- ✅ IIWiki goes before the stale Country Log where both have a value; the older value stays in the history.
- ✅ A table row that names several Member States (a shared currency) counts for each; Dniester's IIWiki spellings
  are aliases. Unmatched names go to `data/sources/iiwiki-unmatched.txt`.
- ✅ Left out on purpose: military equipment lists and complex or text-heavy tables.

### 2026-12-05 — The master table: every sheet field, by topic
- ✅ All columns of the Country Log and the NPC list are in the master table, not only population, area and GDP:
  36 indicators in 7 topics (Identity, Geography, People, Economy, Government, Defence, Players). Registry in
  `data/indicators.json`; D1 migrations 0003 (topics, indicators, text values; NPC columns moved into the players
  topic) and 0004 (822 values), applied locally and live.
- ✅ Coverage among the 108 Member States: continent 92, government form and system 80, sub-continent 42, NPC fields
  47, defence spending and personnel 16, identity/currency/leaders 2 to 8.
- ✅ /stats: the country profile lists everything known about a nation, by topic; new zone "Data by topic" with a
  topic switch, a sortable table per topic (only nations with data) and exports.
- ✅ Exports: `/stats/wikitext/<topic>.txt` (sortable MediaWiki table with `{{flag|…}}` and `{{No|N/A}}`, for
  IIWiki), "Copy wikitext" on the page, and `/stats/data.json` / `.csv` with every indicator, `?topic=` and
  `?status=all` (all 157 nations with status) for the Eurth map.
- ✅ Inventory of the 34 country tables on IIWiki's "Lists of Eurth" (`data/sources/iiwiki-lists-inventory.md`),
  for the next topics.

### 2026-12-05 — Phase 3: /stats, read-only
- ✅ D1 schema (`migrations/0001_init.sql`): nations with status, figures (full history), submissions and data
  requests. Seed generated from the master list (`scripts/build-seed.mjs` → `migrations/0002_seed.sql`), applied
  locally and on the live database: 157 nations, 313 figures, 24 open data requests (11 missing, 13 to confirm).
- ✅ /stats is server-rendered from D1 (cached 5 minutes), in four zones on full-width bands:
  - Explore the map: totals, figure switch (population, land area, density, GDP per capita), tile order
    (Name, Desc., Asc.), search, a tile map in the five map steps with "No data" tiles, and a country profile
    with ranks and GDP (nominal). `?nation=<id>` opens a nation.
  - Compare all states: the shared sortable table, top 15 with "Show all", "No data" always last.
  - Help fill data gaps: progress bar (striped, still under reduced motion), one card per open data request
    ("Pending submission" or "Please confirm", with what the other sources say), and the review queue (empty
    until phase 4).
  - Use the open data: how-to, terms of use and a sample record with "Copy JSON".
- ✅ `/stats/data.json` and `/stats/data.csv` (CORS open, for the Eurth map and `IMPORTDATA`).
- ✅ Until login (phase 4), "Suggest an edit" and "Submit figures" open the contact form prefilled with the
  topic, the nation and the figures; the message lands in Received on the AN board.
- ✅ Member states lists the master list's 108 members (Marcendy added); `data/nations.json` is retired.
- ✅ "Member states" on Home and Member states shows 108, counted from the master list (was the prototype's 104).
- ✅ Shared: StatCard can link (with suffix and call to action), Badge gets an "alert" variant, global `.an-nodata`
  and column spans (`.an-c12`, `.an-c123`, `.an-c34`) for the 4-column grid.

### 2026-12-05 — Global master list of Eurth nations
- ✅ `scripts/build-master-list.py` merges the main sheet, its Area and GDPPC tabs, the Country Log, the NPC list
  and IIWiki (template, category, countries table, GDP list) into `data/nations-master.json` and `.csv`:
  157 nations, 108 members, 16 NPC-only, 14 unverified, 19 former. Source snapshots in `data/sources/`.
- ✅ Figures seeded from the main sheet; 29 disagreements on 13 members (e.g. Aldace and Erisoria newer on IIWiki,
  Manamana population, West Anglia GDP per capita, Volsci area) are flagged and will become ANSO data requests.
- ✅ Found on IIWiki: Marcendy is in the template but not in the sheet; "Greater Galicia" is Galicia; the
  Sa Ma Khom row in the countries table is broken.
- ✅ `HANDOFF.md` §5: nations get a status, aliases and NPC details; new `data_requests` table.

### 2026-12-05 — Not planned section
- ✅ New section "Not planned" at the end of this file: work that is ruled out, each with the reason (two-way sheet
  sync, deciding by moving board cards, local accounts, CSS or app frameworks, missing figures as zero, talking to
  submitters in the private board topic). `CLAUDE.md` now says to record ruled-out work there.
- ✅ /roadmap: "Not planned" status and filter option (ban icon).
- ✅ /roadmap: the "Feedback and ideas" box sits outside the filtered list, so search and the status filter never
  hide it; a "Have an idea? Share it with us" link under the page title scrolls to it (smooth only when motion is
  allowed).
- ✅ Segmented control: when its options do not fit on one row (wider than 640px), it becomes a grid in the same
  outline, with the options spread evenly over the fewest rows (8 options: 4 + 4). Fixes the roadmap filter
  sticking out between about 640 and 800px. Checked at 1440, 900, 700 and 390px on /roadmap and /news.

### 2026-12-05 — Roadmap page: timeline and search
- ✅ /roadmap opens with the build phases on the standard Timeline (rule 6). Descriptions come from `HANDOFF.md` §7,
  status from this file. Finished phases show a filled circle and their date; planned phases a dashed outline
  circle (shape, not colour) and "Next", "Later", "In progress" or "Delayed".
- ✅ "Find work on the roadmap": a search field plus a status filter (segmented control: All, Done, In progress,
  Next, Later, Delayed, Ideas) over every item; empty sections and releases hide, and a live line says how many
  items show. Replaces the "On this page" jump links.
- ✅ New status label ⏳ delayed. An item's own marker wins over its section, and gets a badge when they differ.
- ✅ Timeline gets optional `status` (planned = dashed circle) and `href`; new shared `SearchField` component,
  also used on Member states.

### 2026-12-05 — Public roadmap page
- ✅ "On this page" uses the shared segmented control (rule 4) in a new jump-nav mode: options with an `href`
  render as links in a `<nav>`, and the section being read gets the filled style (`aria-current="location"`).
  On phones an odd last option now spans both columns (also on the News filter).
- ✅ New page https://an.eurth.org/roadmap (out of character) shows this file, built from `ROADMAP.md` on every deploy
  (`src/lib/roadmap.ts`, with `marked`): In progress, Next, Later, Ideas and Done, each with an icon; project docs
  link to the repository.
- ✅ Feedback box under Ideas links to GitHub Discussions, category Ideas (turned on for the repository):
  "Suggest an idea" starts a new discussion; "Read and comment on ideas" opens the list.
- ✅ Linked from the out-of-character band at the bottom of every page ("Website roadmap").

### 2026-12-05 — Sync plan agreed
- ✅ One master per kind of information, one direction, no two-way sync (`HANDOFF.md` §6, sync): figures and
  decisions live in D1; the forum board mirrors submissions; who handles a task stays on the board; news,
  resolutions and missions come from the forum; spreadsheets read `/stats/data.csv`.
- ✅ `submissions.topic_id` added to the planned schema (`HANDOFF.md` §5).

### 2026-12-05 — AN board: UN-style review workflow
- ✅ The Assembled Nations board now has seven columns, each with its own icon and colour (white text, AA contrast):
  Received, Assigned, In progress, Awaiting reply, Clearance, Completed, Declined. Completed and Declined close
  the topic. "Returned for correction" goes back to Awaiting reply; Declined is final.
- ✅ Tags renamed so the cards kept their columns (`an-inbox` → `an-received`, `an-doing` → `an-in-progress`,
  `an-waiting` → `an-awaiting-reply`, `an-done` → `an-completed`); new: `an-assigned`, `an-clearance`, `an-declined`.
- ✅ Contact form now tags messages `an-received`. Tested: the test message showed up in Received.

### 2026-12-05 — Assembled Nations task board
- ✅ AN tasks get their own board, apart from the OOC Staff Tasks board: https://eurth.org/boards/assembled-nations/2
  (staff only). It reads the new private category Documentation › AN tasks (ID 96). Columns: Inbox (`an-inbox`),
  In progress (`an-doing`), Waiting (`an-waiting`), Done (`an-done`, closes the topic).
- ✅ Contact form now posts to AN tasks with the tag `an-inbox`, so each message is a card in the Inbox column.
  Tested: the test message showed up in Inbox.

### 2026-12-05 — Contact form live
- ✅ Discourse API key stored as the `DISCOURSE_API_KEY` secret (user `system`, scope topics write).
- ✅ Tested on https://an.eurth.org/contact: the message became topic 18374 in Documentation › Tasks, tagged `todo`.
  Phase 2 is complete.

### 2026-12-05 — Forum topics on News
- ✅ News page: "From the forum" lists the last 50 topics of the forum category Diplomacy › Assembled Nations
  (`src/lib/forum.ts`) in the shared sortable table: topic, started, replies, last post; closed topics carry a
  "Closed" badge with a lock icon. The pinned "About the category" topic is left out.
- ✅ /news is now server-rendered; the forum answer is cached at the edge for 5 minutes. If the forum cannot be
  reached, the page says so and links to the category.
- ✅ Contact form: `DISCOURSE_CONTACT_CATEGORY_ID` set to 87 (Documentation › Tasks, private). Only the API key is
  still missing.
- ✅ `HANDOFF.md`: the News filter is by topic, not by year (as in the prototype).

### 2026-12-05 — Emblem confirmed
- ✅ The emblem in `design/assets/` (laurel wreath, plain white dove) is final, not a placeholder.

### 2026-12-05 — Contrast fixes (WCAG AA)
- ✅ Active main-nav item: 8% white instead of 16% (`--an-nav-active`), white text now 5.1:1 (was 4.29:1).
  Exception 1 keeps its light background.
- ✅ Hovers on AN blue (minor nav, language button, burger, mobile menu) and the mobile menu's active item use
  the navy band instead of a white tint: 6.0:1 (was 3.48:1).
- ✅ Secondary button hover: navy text on the tint, 12.1:1 (AN blue on the tint was 4.24:1).
- ✅ Found while building the AN design system on Claude Design
  (https://claude.ai/artifact/SN5aT7Ecv1Pp8NVembpjxP); rule 9 in `CLAUDE.md` now names both tokens.

### 2026-12-05 — Phase 2: Static pages
- ✅ AN design system on Claude Design, built from the code: https://claude.ai/artifact/SN5aT7Ecv1Pp8NVembpjxP
- ✅ First deploy: Worker `eurth-an` live at https://an.eurth.org (custom domain in `wrangler.jsonc`).
- ✅ Pages: Home (hero, key information, explore cards, history timeline), Organs, Member states (A–Z with
  search), Agencies, Peacekeeping missions, Resolutions, Charter, News (segmented filter), About (with the
  OOC explainer), Contact, and a /stats holding page until phase 3. All prerendered except Contact.
- ✅ Shared components: PageIntro, SectionHeading, StatCard, Badge, OocBox, Timeline, PhotoCard, NavCard
  (one source in `src/lib/navcards.ts`), SortableTable (one sorter for every table; "Open" fields sort last;
  fires an `an-sort` event), SegmentedControl (fires `an-change`).
- ✅ Contact form posts to this page (works without JavaScript) and creates a topic in the private Staff tasks
  category on eurth.org, tagged `todo` and unassigned, so it lands on the staff task board. Spam trap, a
  minimum fill time, 3 messages a minute per IP, server-side checks; mentions and images in messages are
  neutralised. Needs a Discourse API key before it delivers (until then it says so and points to the forum).
- ✅ Images optimised to WebP at build time; clean URLs without a trailing slash.
- ✅ Body line height back to `normal` as in the prototype; every page now matches its screenshot at 1440px
  within a few pixels. Checked at 1440, 900 and 390px: no horizontal scroll, no console errors.
- ✅ AN styleguide exception 1 recorded in `CLAUDE.md`: the active main-nav item keeps its light background.
- ✅ Wording: "statistics register" replaced by "Reporting Member States" (CLAUDE.md: never "register").
- ✅ `data/news.json` added (the six prototype items).

### 2026-12-05 — Phase 1: Scaffold
- ✅ Astro 7 (server output) on Cloudflare Workers with `@astrojs/cloudflare`; `wrangler.jsonc` with the
  `DB` binding to D1 `an-stats`. Astro sessions and the Cloudflare Images binding are off (not needed;
  login gets its own signed cookie in phase 4). Images are optimised at build time.
- ✅ Design tokens, base styles, `.an-wrap` (1280px content + 32px padding, as in the prototype), `.an-g4`,
  `.an-g3`, page intro styles; gold focus outline everywhere, with a white ring on AN blue so it stays visible;
  every animation and smooth scroll respects "reduce motion"; skip link.
- ✅ Fonts self-hosted via Fontsource (Public Sans 400/400 italic/500/600, Source Serif 4 600), Latin only.
- ✅ Components: `Header` (minor nav, language menu with Anglish only, main nav row, burger at ≤899px with
  the animated icon, Escape closes menus), `Footer`, `Icon` (Font Awesome Free solid, inline SVG), `Button`
  (primary/secondary, md/lg). Nav links live in one file (`src/lib/nav.ts`).
- ✅ Placeholder home page and a 404 page. Checked at 1440, 900 and 390px against `design/screens/`.
- ✅ Node ≥ 22.23.4 required (Astro 7); `.node-version` set to 26.

### 2026-12-05 — Handoff
- ✅ D1 database `an-stats` created (empty; id in `HANDOFF.md` §5). D1 is the master and replaces the
  old Google Sheet; it is seeded once from `data/nations.json`.
- ✅ `design/screens/`: 33 full-page screenshots (11 pages × 1440, 900, 390px).
- ✅ `design/assets/`: 17 image files (14 photos, 3 emblems), each checked against the canvas SHA-256.
- ✅ Prototype export: 14 page and component files plus `canvas.json` copied to `design/pages/`,
  each checked against the canvas SHA-256 (canvas version `1796477431-ae3b`).
- ✅ Repo `eurth-org/eurth-an` set up with `README.md`, `CLAUDE.md`, `HANDOFF.md`, `ROADMAP.md`, `data/`, `design/README.md`.
- ✅ Data snapshots: 107 nations (11 without GDP per capita), 7 resolutions, 7 missions,
  14 agencies, 12 First Secretaries, 2 timelines.
- ✅ Decisions: Astro on Cloudflare with D1; login via eurth.org (DiscourseConnect); reviewers = Discourse
  group `staff`; the review queue is public.

### 2026-12-03 — Prototype on the Claude Design canvas
**Site-wide**
- ✅ AN blue `#5165E7` set as the accent on every page; link blue kept for text links only.
- ✅ Radius tokens: `--an-radius` 6px (controls) and `--an-radius-card` 8px (cards).
- ✅ Header: minor nav top right, main nav on its own row (UN-style), hover = bottom bar only;
  language menu; burger menu on small screens.
- ✅ Footer: responsive link grid, full-width navy band with "© Eurth.org".
- ✅ Shared NavCard component (one source for page cards on Home and About).
- ✅ Segmented control as the standard for option groups.
- ✅ Sortable table headers on every table (↕ when unsorted, ▼/▲ when sorted).
- ✅ Timeline standard: icons in blue circles, left-to-right pulse, fading line, vertical on mobile.
- ✅ Rule set: no thick one-sided borders, no cards inside cards, motion respects "reduce motion".

**Pages**
- ✅ Home: hero with edited background, buttons "See the states" and "Dive into the data", Key information,
  Explore cards, "Our history" timeline (past tense, icons, pulse, fade).
- ✅ Members: number cards, search box on the 3-column grid, A–Z list.
- ✅ Organs: photo cards, First Secretary block with Font Awesome portraits, sortable First Secretaries table.
- ✅ Agencies: two sortable tables, "Open" fields sort last, icon on "See the statistics".
- ✅ Missions: motto as tagline, funding note in the intro, sortable table, status badges.
- ✅ Resolutions: sortable table, the reference style for all tables.
- ✅ Charter: milestone timeline, principle cards, Origins redesigned (Armin Von Kent), Treaty of Deva cover.
- ✅ News: segmented filter, MacAlpine election item linked to the forum.
- ✅ About: out-of-character explainer ("So what is this website, really?", `#ooc`), ELI5 Q&As, "Join Eurth".
- ✅ Contact: fixed field heights, custom dropdown arrow, icons per label, 300-word counter.

**/stats**
- ✅ Four colour zones with an "On this page" jump nav; more whitespace between sections.
- ✅ Totals: "Reporting Member States"; "Complete records" as a live percentage, linked to data gaps.
- ✅ Controls on the 4-column grid; search label inside the field; tile sort Name | Desc. | Asc.
- ✅ Adapton Solidus (A$) as the currency; Density after Land area in the profile.
- ✅ "No data" on salmon in the table, tiles and legend.
- ✅ Data gaps section: UN-style data requests, "Submit figures" opens the profile form on the missing field.
- ✅ Public review queue prototype with a Member | Staff switch; approving updates the data at once.
- ✅ Animated Aqua-style progress bar.
- ✅ Open data rewritten as a UN-style how-to with terms of use (Eurth map and IIWiki only).

## Not planned (ruled out, and why)

- **A pie or treemap of density or GDP per capita.** They are averages: adding them up gives a total that means
  nothing. The bar chart and tiles show them.
- **Two-way sync with the old Google Sheet.** D1 is the only master for the figures; two masters conflict.
  Spreadsheets read `/stats/data.csv` instead (`HANDOFF.md` §5–6).
- **Approving or rejecting submissions by moving cards on the forum board.** Approving writes figures, so decisions
  happen on the website only; the site moves the card.
- **Local accounts on an.eurth.org.** Login goes through eurth.org (DiscourseConnect): one account for the whole
  community, no passwords to keep.
- **A CSS framework or a client-side app framework.** Plain CSS and server-rendered pages keep the site fast; small
  islands only where a page needs them.
- **Showing missing figures as zero.** Missing data shows "No data" on salmon (`CLAUDE.md` rule 8).
- **Talking to submitters in the private board topic.** They cannot see AN tasks; questions go through the site.
