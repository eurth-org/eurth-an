# Source snapshots for the master list

Read on 2026-12-05. `scripts/build-master-list.py` turns these into `data/nations-master.json` and `.csv`.
Do not edit them by hand: they are records of what each source said on that day.

| File | Source |
|---|---|
| `sheet-countries.csv` | Google Sheet "Countries on Eurth", tab "Countries of Eurth" (the main list; its table is pasted into IIWiki by hand, see the tab "How to use") |
| `sheet-area-tab.csv`, `sheet-gdppc-tab.csv` | Same sheet, tabs "Area" and "GDPPC" (older ranking copies) |
| `country-log.csv`, `country-log-iiwiki-export.csv` | Google Sheet "Eurth: Country Log", tabs "WurldLog" and "iiWiki Export" (mostly not updated) |
| `npc-list.csv` | Google Sheet "Eurth NPC Spreadsheet", tab "List of NPCs" |
| `iiwiki.json` | IIWiki: Template:Countries_of_Eurth, Category:Countries_(Eurth), the countries table on the page "Eurth", List of countries by GDP on Eurth. Only what differs from the sheet is stored. IIWiki blocks scripts; it was read in Chrome. |
| `iiwiki-infoboxes.json` | IIWiki: the country infobox on each Member State's page (109 pages, read 2026-12-07 in Chrome). Only the fields that match an indicator; references and comments removed. Used by `scripts/build-iiwiki-infobox-sql.mjs`. |

D1 is the master from phase 3 on; these files are not synced back (see `HANDOFF.md` §5–6).
