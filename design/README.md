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
- `design/screens/<page>-1440.png`, `-900.png` and `-390.png` (still to add): screenshots of each page
  at three widths. These are the visual reference for "matches the prototype".
- `design/assets/` (still to add): the hero image, emblems, the Treaty of Deva cover and the organ photos.
  The page files point to images as `/_blob/<id>`. Those paths work on the canvas only.

Each prototype page is a static HTML template plus a small script. The `{{...}}` placeholders, and
`sc-for` / `sc-if`, are canvas template syntax: loops and conditions. Rebuild them as Astro components.
