-- Written by hand (2026-12-06). Land area as measured from the Eurth map's border shapes, next to the land area
-- Member States entered (owner: show both first). Filled by scripts/import-map-areas.mjs, never typed.
UPDATE indicators SET sort = sort + 1 WHERE sort > (SELECT sort FROM indicators WHERE id = 'area_km2');
INSERT INTO indicators (id, topic_id, label, kind, unit, source, sort)
  SELECT 'measured_area_km2', 'geography', 'Land area measured on the map', 'number', 'km²', 'map:areas', sort + 1 FROM indicators WHERE id = 'area_km2';
