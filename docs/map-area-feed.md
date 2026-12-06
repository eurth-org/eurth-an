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

## Questions for the maintainer

1. **Measurement.** Are the borders stored as longitude/latitude (then the area on a sphere is exact), or as
   drawing coordinates on a projected map (then we need the projection and scale)? What radius does Eurth have?
2. **Territories.** Do overseas territories and dependencies count towards their nation, or are they separate shapes
   with their own id? A separate entry per territory with a `parent` id would let ANSO show both.
3. **Disputed land.** Is any land claimed by two nations on the map? If so, which nation does the file count it for?
4. **Updates.** Is the file regenerated whenever borders change, or by hand? A weekly read is enough for ANSO.

## What ANSO does with it

- Reads the file (by hand at first, later on a schedule) and stores each measured area as a dated figure (source "Eurth map, measured").
  The history keeps every earlier value.
- Total area and water % stay calculated from land and water area (see `src/lib/derive.ts`), so they follow.
- Shows the measured area next to the land area Member States entered (owner's decision, 2026-12-06: show both
  first). Where the two differ by more than 10%, the Member State is asked to confirm or correct its figure.
- The import is `scripts/import-map-areas.mjs`. It only uses `id`, `land_area_km2`, `shape_updated` and `measured`
  for now; `water_area_km2` and `parts` are welcome for later.
