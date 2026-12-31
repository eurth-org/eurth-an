# CLAUDE.md — an.eurth.org

The website of the **Assembled Nations (AN)**, the fictional "United Nations" of Eurth (eurth.org),
a collaborative worldbuilding and nation-roleplay community. Read `HANDOFF.md` for the plan and
`design/` for the approved prototype. This file holds the rules that must never drift.

## Stack

- Astro (server output) on Cloudflare Workers, with the Cloudflare adapter.
- Cloudflare D1 for data. Wrangler for local dev and deploy.
- Login: Discourse on eurth.org as identity provider (DiscourseConnect). No local accounts.
- Plain CSS with custom properties. No CSS framework. No client framework unless a page truly needs it
  (sortable tables, the stats map, the review queue may use small islands).
- Secrets only via `wrangler secret`. Never commit secrets, `.dev.vars` or tokens.

## Voice and content

- The site is **in character (IC)**: written as if the AN were real, in a calm UN-like tone.
  Out-of-character (OOC) notes sit in a clearly marked dashed box (see components).
- British spelling (organisation, colour). Eurth spellings are deliberate: "wurld", "glubal", "Eurth".
- Plain language: short sentences, active voice, one idea per sentence.
- Currency is the **Adapton Solidus**, written `A$`.
- Member States: use UN wording ("Member States", "reporting Member States", "data request",
  "national focal point", "pending submission"). Never "register".
- History text is in the past tense.

## Design tokens

```css
:root {
  --an-blue: #5165E7;      /* main accent: buttons, active states, icons, labels, timeline */
  --an-link: #3446C4;      /* ONLY for underlined text links */
  --an-navy: #1E2766;      /* headings, active sort arrows */
  --an-text: #1B2430;
  --an-muted: #4A5468;     /* secondary text; #5A6775 is also used */
  --an-tint: #EEF0FD;      /* light blue panels, table heads */
  --an-tint-2: #F7F8FE;    /* very light panels, OOC boxes */
  --an-line: #D5DAEC;      /* card borders */
  --an-line-soft: #E3E7F5; /* table row lines */
  --an-focus: #B08D2E;     /* gold focus outline, 3px, offset 2px */
  --an-nodata-bg: #FCE4DF; /* "No data" salmon */
  --an-nodata-fg: #8A2C1F;
  --an-alert: #C62828;     /* counter of waiting tasks only: a number, never a bare dot */
  --an-radius: 6px;        /* buttons, inputs, segmented controls */
  --an-radius-card: 8px;   /* cards, panels, dropdowns */
}
```

- Fonts: **Public Sans** (400/500/600) for UI and body, **Source Serif 4** (600) for headings and numbers.
- Map scale (5 steps, light to dark): `#E6E9FC #BCC4F6 #8C99EF #5165E7 #26318F`.
- Icons: **Font Awesome Free (solid)** as inline SVG, `fill="currentColor"`, `aria-hidden="true"`.
  Section headings carry an icon in AN blue. Buttons carry an icon (18px, 10px gap).
- Layout: max width 1280px, 32px side padding. Data pages use a 4-column grid (`.an-g4`, 16px gap;
  2 columns at ≤1100px, 1 column at ≤640px). Charter and About use a 3-column grid.

## Hard rules (the owner asked for these explicitly)

1. **Accent colour.** AN blue is the accent everywhere. The darker link blue is only for clickable text,
   so accents never look like links.
2. **Accessibility.** The owner is red-green colour blind. Colour must never carry meaning alone:
   always pair it with text, an icon or a shape. Contrast WCAG AA or better. Visible gold focus outline.
   Respect `prefers-reduced-motion` for every animation and smooth scroll.
3. **No thick one-sided accent borders** on rounded cards or quotes (no `border-left: 4px` / `border-top: 4px`).
   No cards inside cards.
4. **Segmented control** for every group of options or filters: one rounded AN-blue outline, thin dividers,
   active option filled blue, icons kept. Abbreviated labels get `<abbr title>`.
5. **Sortable tables, everywhere.** Every data table uses the same header: each `<th>` holds a button;
   unsorted columns show a faint grey `↕` (#A7AFCF), the sorted column a navy `▼`/`▲`; set `aria-sort`;
   hover gives a soft blue background; header row sticky where the table scrolls.
6. **Timelines** all follow the home-page style: 40px AN-blue circles with a white icon, a left-to-right
   pulse (staggered 0.6s, 4.5s cycle), and a line that runs past the last item and fades out.
   Horizontal on desktop, vertical at ≤900px.
7. **Photo cards** like un.org: 16:9 image at the top inside the card, title and text below.
8. **"No data"** is shown as text on a salmon background (`--an-nodata-*`), never as zero.
9. **Header**: logo row with the minor nav (About, Charter, News, Contact) top right; the main nav on its
   own row underneath, UN-style; hover = white bar at the bottom, no background; active = white bar plus a
   light background (`--an-nav-active`, 8% white, so white text stays at 5.1:1) and bold text (exception 1 below).
   Other hovers on AN blue use the navy band (`--an-band`), never a white tint: white text on a white tint fails AA.

## AN styleguide: exceptions to eurth-style

The AN has its own styleguide. Where it differs from `github.com/eurth-org/eurth-style`, the AN rule wins.
List every deliberate difference here, numbered, with the date it was agreed.

1. **Active main-nav item** has a light background as well as the white bottom bar (2026-12-05).

## Working agreements

- Match the prototype in `design/` closely. When a choice is not covered here or there, pick the
  simplest option that fits these rules and note it in the PR.
- Build shared components first; never copy-paste a component's CSS into a page.
- Keep pages server-rendered and fast. Add JavaScript only where interaction needs it.
- Before you finish a task: build passes, no console errors, check each touched page at 1440, 900 and 390px.
- **Update `ROADMAP.md` with every change**: move items between sections, add a dated entry under "Done",
  add new ideas under "Ideas", and record ruled-out work under "Not planned" with the reason. It is the track record of the project.
