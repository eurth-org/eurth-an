# eurth-an

Source of **an.eurth.org**, the website of the Assembled Nations, the fictional "United Nations" of the
Eurth worldbuilding community (https://eurth.org).

- `CLAUDE.md`: stack, design tokens and hard rules (read first)
- `HANDOFF.md`: pages, data model, login and review flow, build phases
- `ROADMAP.md`: track record of all done, current and future work (update it with every change)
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

## Contact form setup

The contact form creates a topic in the private Staff tasks category on eurth.org, tagged `todo`.
It needs two things before it delivers:

1. A Discourse API key (Admin → API → New API key; user: `system`, scope: topics write).
   Store it with `npx wrangler secret put DISCOURSE_API_KEY` (locally: copy `.dev.vars.example` to `.dev.vars`).
2. The id of the Staff tasks category in `DISCOURSE_CONTACT_CATEGORY_ID` in `wrangler.jsonc`.

Until then the form explains that messages cannot be received yet and points to the forum.
