# design/

The approved prototype of an.eurth.org lives on a Claude Design canvas:
https://claude.ai/artifact/DfhEUruWDnMfSMvUGH6Gzp

Put the export here so Claude Code can use it as the visual spec:

- `design/pages/*.dc.html`: one file per page (Main, Members, Organs, Agencies, Missions, Resolutions,
  Stats, Charter, News, About, Contact) and the shared parts (Header, Footer, NavCard).
  These files run inside the canvas runtime only. Read them for structure, copy, CSS values and
  behaviour. Do not ship them.
- `design/screens/<page>-1440.png`, `-900.png` and `-390.png`: screenshots of each page at three widths.
  These are the visual reference for "matches the prototype".
- `design/assets/`: the hero image, emblems, the Treaty of Deva cover and the organ photos.

Each prototype page is a static HTML template plus a small script. The `{{...}}` placeholders, and
`sc-for` / `sc-if`, are canvas template syntax: loops and conditions. Rebuild them as Astro components.
