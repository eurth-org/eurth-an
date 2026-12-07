-- Written by hand (2026-12-07, owner: "clear it"). Four rows in IIWiki's list of heads of state and government have
-- a missing cell, so the government type was read as the head of government (migration 0006). Their infoboxes name
-- no head of government (Tavok's names a different one; see docs/iiwiki-infobox-review.md), so the field is empty.
DELETE FROM figures
 WHERE indicator = 'head_of_government'
   AND source = 'IIWiki: List of current heads of state and government in Eurth (revision 1092078)'
   AND (nation_id, value_text) IN (VALUES
     ('tavok', 'Presidential republic'),
     ('centennia-cardina', 'Presidential republic'),
     ('pentium', 'Presidential parliamentary republic'),
     ('stedoria', 'Parliamentary republic with an executive presidency'));
