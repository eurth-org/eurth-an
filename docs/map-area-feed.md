# Measured areas from the Eurth map: what an.eurth.org needs

A request to the maintainer of the Eurth map (map.eurth.org), 2026-12-06. Land area is the one figure that can be
measured instead of declared. If the map serves the measured area of every nation, ANSO can use it as the land area
on an.eurth.org, in the IIWiki tables and in the open data that the map itself reads.

## What to serve

One JSON file at a fixed address, for example `https://map.eurth.org/data/areas.json`, readable from other sites
(`Access-Control-Allow-Origin: *`).

```json
{
  "measured": "2026-12-06",
  "method": "Spherical polygon area on a sphere of radius 6371 km, from the map's border shapes",
  "nations": [
    {
      "id": "orioni",
      "name": "Orioni",
      "land_area_km2": 1320687,
      "water_area_km2": 12500,
      "parts": 3,
      "shape_updated": "2026-11-30"
    }
  ]
}
```

- **id**: the map's own id. an.eurth.org already uses the same ids (`aurora-eurth`, …), so no name matching.
- **land_area_km2**: the area inside the borders, without inland water. Whole km².
- **water_area_km2**: lakes and rivers inside the borders, if the map draws them. Leave it out (or `null`)
  otherwise. Not the sea.
- **parts**: optional; the number of separate shapes (islands, exclaves). Useful to spot a missing island.
- **shape_updated**: the date the nation's borders last changed. ANSO shows it as the date of the figure.
- **measured** and **method** at the top: when the file was made and how. Please state the planet radius (or the
  projection and scale) used, so anyone can check a figure.

## Questions for the maintainer, and the answers (2026-12-06)

1. **Measurement.** Borders are traced from the map's pixels: 8000 × 4000 px, plain equirectangular (360 × 180
   degrees). Area is counted per pixel at twice that resolution, each pixel weighted by its true area on a sphere of
   radius 6371 km (Eurth is Earth-sized). The file states this under `method` and `radius_km`.
2. **Territories.** Overseas territories and dependencies count towards their nation; they have no ids of their own.
   `parts` is the number of separate shapes. A per-territory breakdown is not available.
3. **Disputed land.** None. Every piece of land belongs to one nation or to none.
4. **Updates.** The file is rebuilt with the borders, so it changes exactly when a border does, and goes live with the
   next deploy of the map. A weekly read is enough.

Details that matter when reading the figures:

- Land includes the nation's half of the border and shore lines round it, and lakes under 30 map pixels.
- Water is lakes of 30 map pixels or more that lie wholly inside one nation (19 nations have any). Rivers are lines
  and count as land; a lake on a border is in no nation's figure.
- One small region, a Tagmatium port enclave, is drawn but not counted.
- `shape_updated` is 2026-11-24 for every nation in the first file (the day all outlines were retraced). From then
  on a nation's date changes only when its figure does.
- Ids match ours except `sentist-state` (ours: `sentist-states`); the import maps it. 13 Member States have no shape
  on the map, so they have no measured area.

## What ANSO does with it

- Reads the file (by hand at first, later on a schedule) and stores each measured area as a dated figure (source "Eurth map, measured").
  The history keeps every earlier value.
- Total area and water % stay calculated from land and water area (see `src/lib/derive.ts`), so they follow.
- Shows the measured area next to the land area Member States entered (owner's decision, 2026-12-06: show both
  first). Where the two differ by more than 10%, the Member State is asked to confirm or correct its figure.
- The import is `scripts/import-map-areas.mjs`. It only uses `id`, `land_area_km2`, `shape_updated` and `measured`
  for now; `water_area_km2` and `parts` are not stored yet.
- The measured area does not move any nation across a threshold on an.eurth.org: ranks, density and every other
  figure keep using the land area the Member State entered.
- First import: 2026-12-06 (migration 0012), 116 nations, 38 "please confirm" requests.
