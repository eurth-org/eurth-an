-- Written by hand (2026-12-06). HDI is calculated from now on (src/lib/derive.ts, UN method), from three new
-- inputs plus GDP per capita. They go right after HDI in the People topic. The stored HDI values stay as the
-- fallback until a nation has all three inputs.
UPDATE indicators SET sort = sort + 3 WHERE sort > (SELECT sort FROM indicators WHERE id = 'hdi');
INSERT INTO indicators (id, topic_id, label, kind, unit, source, sort)
  SELECT 'life_expectancy', 'people', 'Life expectancy at birth', 'number', 'years', NULL, sort + 1 FROM indicators WHERE id = 'hdi';
INSERT INTO indicators (id, topic_id, label, kind, unit, source, sort)
  SELECT 'expected_schooling', 'people', 'Expected years of schooling', 'number', 'years', NULL, sort + 2 FROM indicators WHERE id = 'hdi';
INSERT INTO indicators (id, topic_id, label, kind, unit, source, sort)
  SELECT 'mean_schooling', 'people', 'Mean years of schooling', 'number', 'years', NULL, sort + 3 FROM indicators WHERE id = 'hdi';
UPDATE topics SET description = 'Population, cities, health and schooling.' WHERE id = 'people';
