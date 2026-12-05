# design/

The approved prototype of an.eurth.org lives on a Claude Design canvas:
https://claude.ai/artifact/DfhEUruWDnMfSMvUGH6Gzp

The export lives here so Claude Code can use it as the visual spec:

- `design/pages/*.dc.html` (in the repo): one file per page (Main, Members, Organs, Agencies, Missions,
  Resolutions, Stats, Charter, News, About, Contact) and the shared parts (Header, Footer, NavCard).
  Copied from canvas version `1796477431-ae3b` on 2026-12-05; each file matches the canvas SHA-256.
  These files run inside the canvas runtime only. Read them for structure, copy, CSS values and
  behaviour. Do not ship them.
- `design/pages/canvas.json` (in the repo): board order, sizes and the canvas style notes
  (colour rule and components).
- `design/screens/<page>-1440.png`, `-900.png` and `-390.png` (in the repo): full-page screenshots of
  the 11 pages at three widths, with real fonts and images. These are the visual reference for
  "matches the prototype". Taken with reduced motion, so the timeline pulse and progress stripes do
  not show. Some 390px shots have a thin scrollbar at the right edge; ignore it.
- `design/assets/` (in the repo): the hero image, emblems, the Treaty of Deva cover, the card and organ
  photos. The page files point to images as `/_blob/<id>`; `design/assets/README.md` maps each id to
  its file.

Each prototype page is a static HTML template plus a small script. The `{{...}}` placeholders, and
`sc-for` / `sc-if`, are canvas template syntax: loops and conditions. Rebuild them as Astro components.
