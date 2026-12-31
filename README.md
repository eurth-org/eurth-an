# eurth-an

Source of **an.eurth.org**, the website of the Assembled Nations, the fictional "United Nations" of the
Eurth worldbuilding community (https://eurth.org).

- `CLAUDE.md`: stack, design tokens and hard rules (read first)
- `HANDOFF.md`: pages, data model, login and review flow, build phases
- [`ROADMAP.md`](ROADMAP.md): track record of all done, current and future work (update it with every change). Published as https://an.eurth.org/roadmap on every deploy.
- `data/`: data snapshots used to seed the site (nations, resolutions, missions, agencies, timelines)
- `design/`: the approved prototype (see `design/README.md`)

The site and everything on it is fiction, except the people who write it.

## Develop

Needs Node 22.23.4 or newer (Astro 7). On SVMM use Homebrew's Node (`/opt/homebrew/bin/node`), not the older one in `/usr/local/bin`.

```bash
npm install          # also runs `wrangler types`
npm run dev          # local dev server
npm run build        # build the Worker into dist/
npm run preview      # build, then serve it in workerd (closest to production)
npm run deploy       # build and deploy with Wrangler
```

Code lives in `src/`: `layouts/Base.astro` (page shell), `components/` (Header, Footer, Icon, Button),
`lib/nav.ts` (all nav links), `lib/icons.ts` (the Font Awesome icons in use), `styles/global.css` (tokens).

## Statistics data (D1)

D1 (`an-stats`, binding `DB`) is the master for every figure on /stats (see `HANDOFF.md` §5).

- Schema: `migrations/0001_init.sql`. Seed: `migrations/0002_seed.sql`, generated; do not edit it by hand.
- The seed comes from the master list: `python3 -I scripts/build-master-list.py` merges the source snapshots in
  `data/sources/` into `data/nations-master.json`, then `node scripts/build-seed.mjs` writes the seed.
- Apply migrations: `npx wrangler d1 migrations apply an-stats --local` (for `npm run preview`) and `--remote`.
  The seed runs once; after that, figures change only through approved submissions (phase 4).
- The master table: every value is a row in `figures` (number or text), described by an **indicator** that
  belongs to a **topic**. The registry is `data/indicators.json` (id, topic, label, kind, unit, source column).
  `node scripts/build-indicators-sql.mjs` generated migrations 0003 (topics, indicators) and 0004 (all Country Log
  and NPC list values); it never overwrites an existing migration. New indicators or labels go in a new migration.
- IIWiki lists: `data/sources/iiwiki-lists.json` is a snapshot of 12 "Lists of Eurth" pages (with revision ids),
  read in Chrome (IIWiki blocks scripts). Indicators point at a table and column there (`iiwiki:<page>|<table>|<col>`);
  when an indicator has several sources the first with a value wins (IIWiki before the stale Country Log).
  `node scripts/build-iiwiki-sql.mjs` wrote migration 0006. Names that match no nation are listed in
  `data/sources/iiwiki-unmatched.txt` for a person to check.
- Open data, cached for 5 minutes, CORS open:
  - `/stats/data.json` and `/stats/data.csv`: one record per Member State with every indicator;
    `?topic=<id>` keeps one topic, `?status=all` adds every nation of the master table with its status.
  - `/stats/wikitext/<topic>.txt`: one topic as a sortable MediaWiki table to paste into IIWiki.
  - Dates: every record has `updated` (latest change to any of its values) and `population_updated`,
    `area_km2_updated`, `gdp_per_capita_updated`; the response carries `Last-Modified` for the whole file.
  - The Eurth map reads `/stats/data.json?status=all`: every nation it draws, with `status`
    (member, npc, unverified, former).
- Calculated indicators (`src/lib/derive.ts`): total area (land + water), water %, HDI (UN method, from life
  expectancy, expected and mean years of schooling and GDP per capita), armed forces personnel (active + reserve +
  paramilitary), defence % of budget, continent (from the sub-continent) and the exchange rate text (from the value of
  one unit in A$). They are worked out whenever nations are read from D1, so every page and export agrees. Once its
  inputs are known, a calculated value replaces the stored one; until then the stored value stays. The profile editor
  shows them read-only and recalculates them while people type. Migration 0010 added the three HDI inputs.
- Eurth map differences: the owner reviews them per nation (`data/decisions.json`, `map_figures.choices`).
  `python3 -I scripts/build-master-list.py` keeps our value unless a choice says "map";
  `node scripts/map-review-report.mjs` lists what is still open in `docs/map-review.md`.
- IIWiki infoboxes: `node scripts/build-iiwiki-infobox-sql.mjs [--local]` compares the snapshot
  `data/sources/iiwiki-infoboxes.json` with D1 (live by default). It writes a migration that fills empty fields with
  IIWiki's value and `docs/iiwiki-infobox-review.md` with every field where IIWiki and we disagree. Wording-only and
  rounding (≤1%) differences are ignored; government type is left out (ours is a category, the infobox a description).
  To refresh the snapshot, read the pages in Chrome again (IIWiki blocks scripts).
- Measured land area: `node scripts/import-map-areas.mjs [feed URL or file]` reads the map's feed
  (`docs/map-area-feed.md`, default `https://map.eurth.org/data/areas.json`) and writes a migration
  (`migrations/<nnnn>_map_areas_<date>.sql`). Apply it with `npx wrangler d1 migrations apply an-stats --local`, then
  `--remote`. It adds a dated `measured_area_km2` figure where the value changed and opens a "confirm" data request
  where a Member State's entered land area differs by more than 10%. Unknown ids are listed, not guessed;
  `MAP_IDS` in the script maps the map's ids that differ from ours.
- Edits from the country profile: `POST /stats/submit` (JSON, login required) checks the fields, works out the changes
  against the live values, stores a `pending` row in `submissions` (`ANSO/SUB/<year>/<nnnn>`) and posts a card to the
  AN board. If the forum does not answer, the submission is kept and still shows in the review queue. Nothing goes
  live until two staff members have checked it (see "Login and review").
- Figures are never overwritten: the latest `figures` row per nation and indicator is live. A row with `removed = 1`
  means "no data from this date on".
- Ids are stable: an id never changes once a nation is in D1. A renamed nation keeps its id and gets the new name;
  the old name goes in `nations.aliases` (on the site) or `data/aliases.json` (in the scripts). Fixed ids (e.g.
  `aurora-eurth`, as on the map) are listed there too.

## Login and review

Everyone with a eurth.org account can log in (DiscourseConnect) and send figures. Members of the forum group `staff`,
moderators and admins can also review. Code: `src/lib/auth.ts` (login), `review.ts` (rules), `discourse.ts` and
`notify.ts` (cards and messages); pages under `src/pages/login` and `src/pages/submissions`.

| Step | Who | Status | Card tag | Message to the sender |
|---|---|---|---|---|
| Sent | Any member | `pending` | `an-received` | – |
| Recommended | First staff member | `recommended` | `an-clearance` | – |
| Approved, live | Another staff member | `approved` | `an-completed`, closed | Yes |
| Returned with a question | Staff, at either step | `returned` | `an-awaiting-reply` | Yes |
| Declined with a reason | Staff, at either step | `rejected` | `an-declined`, closed | Yes |

- The site refuses a review by the person who sent the figures and by the nation's focal point (`nations.contributor`),
  and an approval by the person who recommended them.
- A returned submission can be corrected and sent again: same reference, same card, and the review starts over.
- Login lasts 30 days. Staff rights are read from the forum at login and count for one day; after that the site sends
  staff through the login again, without typing anything.
- Every step is a row in `submission_events`.

## Managing nations

Staff add and remove nations at `/members/manage` (linked from `/submissions`). Rules: `src/lib/nations.ts`; pages:
`src/pages/members/manage`; tables: `nation_changes` and `nation_change_events` (migration 0016).

| Change | What it does | Who approves |
|---|---|---|
| Add | New Member State with its starting figures and focal point; a data request for missing key figures. Only once it is on the Eurth map | A second staff member |
| Remove | Status `former`, no focal point; closes its open data requests and submissions (the senders get a message) | An administrator |
| Make NPC | Status `npc`, with a new name if needed; closes the same things | An administrator |
| Make Member State | Back to `member` with the figures it had; the data requests that closed when it left open again | A second staff member |
| Change focal point | Sets `nations.contributor` | A second staff member |

- Nobody approves the version they wrote, or a change to their own nation. Anyone in staff can edit an open proposal,
  for example to add the land area; then someone else has to approve it.
- A nation is never deleted, so its figures and history stay. One open proposal per nation at a time.
- Usernames are checked against eurth.org, because the own-nation rule depends on them.
- Each proposal (except a focal point) gets a card on the AN board with what to do by hand on the Eurth map and
  IIWiki. After approval the card moves to In progress; staff drag it to Completed when that work is done.
- Home and Member States read the list from D1, cached for five minutes. `data/nations-master.json` is only the seed.

## Account menu

Whoever is logged in gets a menu under their username (on phones: at the top of the burger menu). The links are in
`accountNav` (`src/lib/nav.ts`), the look in `src/components/AccountMenu.astro`, the script in `Header.astro`.

- The numbers come from `/account.json` (`src/lib/desk.ts`), which uses the same rules as the pages. The red counter
  adds up what waits for *this* person: submissions they can recommend or approve, proposals they can approve, and
  their own submissions that came back with a question. Someone who has to wait for a colleague sees no counter.
- Quiet blue numbers are not in the counter: data requests for their nations, and Member States without a focal point.
- The pages themselves stay the same for everyone (and cached); the browser adds the menu.

## Task board: one direction

The site writes to the AN board, never the other way round. It creates a card for each submission, contact message and
nation proposal, and moves it after each decision on the site. Dragging a card changes nothing on the site.

## Setting up the login (once)

1. Make a secret: `openssl rand -hex 32`. Use it for this site only.
2. In this folder: `npx wrangler secret put DISCOURSE_CONNECT_SECRET`, then paste the secret at the prompt.
3. On eurth.org: Admin → Settings → `discourse connect provider secrets`: add `an.eurth.org` with the same secret. Keep
   the other lines.
4. On eurth.org: the API key of the contact form (below) also needs the scope `topics` → `update`, to move cards.

To try it on your own computer, put both values in `.dev.vars` and point `DISCOURSE_URL` there at a test forum.

## Contact form setup

The contact form creates a topic in the private category Documentation › AN tasks on eurth.org (ID 96, set as
`DISCOURSE_CONTACT_CATEGORY_ID` in `wrangler.jsonc`), tagged `an-received` and unassigned. It shows up in the
Received column of the Assembled Nations board (https://eurth.org/boards/assembled-nations/2, staff only). The board
follows a UN-style workflow; each column is tied to a tag:

| Column | Tag | Meaning |
|---|---|---|
| Received | `an-received` | Logged, nobody assigned yet |
| Assigned | `an-assigned` | A focal point is named but has not started |
| In progress | `an-in-progress` | Someone is working on it |
| Awaiting reply | `an-awaiting-reply` | Waiting on a Member State, the sender or another organ; also "returned for correction" |
| Clearance | `an-clearance` | A second staff member checks the work (four-eyes check) |
| Completed | `an-completed` | Cleared and done; closes the topic |
| Declined | `an-declined` | Rejected for good (spam, out of scope, duplicate, edit not accepted); closes the topic |

OOC staff tasks stay on the Staff Tasks board. The form needs a Discourse API key:

1. On eurth.org: Admin → Advanced → API keys → New API key. Description: `an.eurth.org contact form`;
   user level: Single user, user `system`; scope: Granular, `topics` → `write` and `topics` → `update`. Copy the key (it is shown once).
2. In this folder: `npx wrangler secret put DISCOURSE_API_KEY` and paste the key. No redeploy is needed.
   Locally: copy `.dev.vars.example` to `.dev.vars` and fill it in (never commit `.dev.vars`).

Until then the form explains that messages cannot be received yet and points to the forum.
