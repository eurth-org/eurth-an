# Roadmap — an.eurth.org

This file is the track record of all work on the site: what is done, what is in progress, and what comes next.
Update it with every change. Put new entries at the top of each section. Date format: YYYY-MM-DD.

Status labels: ✅ done · 🔨 in progress · 📋 planned · 💡 idea (not yet agreed)

---

## In progress

- Nothing yet. Next: Phase 1 (Scaffold) in Claude Code.

## Next (build phases, see `HANDOFF.md` §7)

- 📋 **Phase 1: Scaffold.** Astro + Cloudflare adapter, design tokens, fonts, layout, Header, Footer, Icon, Button.
- 📋 **Phase 2: Static pages.** Home, Members, Organs, Agencies, Missions, Resolutions, Charter, News,
  About, Contact, with shared components (NavCard, PhotoCard, StatCard, SegmentedControl, SortableTable,
  Timeline, OocBox, Badge). Data from `data/*.json`.
- 📋 **Phase 3: /stats, read-only.** D1 schema and seed, map, country profile, table, data gaps,
  open data and `/stats/data.json`.
- 📋 **Phase 4: Login and review.** DiscourseConnect with eurth.org accounts, submit form, public review
  queue; `staff` approves or returns submissions, and approved figures go live.
- 📋 **Phase 5: Live content.** Resolutions, news and missions fed from Discourse categories or tags.

## Later (agreed direction, not yet scheduled)

- 📋 Nation pages (`/members/<id>`): flag, figures, ranks, missions, resolutions, IIWiki link. Every nation
  name on the site links there.
- 📋 Real Eurth map on /stats (from map.eurth.org), coloured by the chosen figure.
- 📋 Real emblem files and AN-made images in place of placeholder stock photos.
- 📋 Discord webhook when a submission is approved or a resolution is added.

## Ideas (not yet agreed)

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
