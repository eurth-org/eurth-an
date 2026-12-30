-- Managing nations (HANDOFF.md §6): staff propose to add a nation, to remove it, to make it an NPC, to bring it back
-- or to change its focal point. A second staff member approves, and only then does `nations` change.
-- A nation is never deleted: its status changes, so its figures and history stay.
CREATE TABLE nation_changes (
  id INTEGER PRIMARY KEY,
  ref TEXT UNIQUE NOT NULL,            -- 'ANSO/MEM/2026/0001'
  kind TEXT NOT NULL CHECK (kind IN ('add', 'remove', 'npc', 'restore', 'focal')),
  nation_id TEXT NOT NULL,             -- no foreign key: for 'add' the nation exists only after approval
  nation TEXT NOT NULL,                -- its name when this was proposed
  was_status TEXT,                     -- its status when this was proposed; NULL for 'add'
  payload TEXT NOT NULL,               -- JSON: the new values (src/lib/nations.ts, Details)
  reason TEXT NOT NULL,
  link TEXT,                           -- the forum topic behind it
  proposed_by TEXT NOT NULL,
  proposer_id INTEGER NOT NULL,
  proposed_at TEXT NOT NULL,
  edited_by TEXT NOT NULL,             -- who wrote the current version (the proposer, until someone edits it)
  editor_id INTEGER NOT NULL,
  edited_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('proposed', 'approved', 'declined')),
  reviewer TEXT,
  reviewer_id INTEGER,
  reviewed_at TEXT,
  note TEXT,                           -- why it was declined
  topic_id INTEGER,                    -- the card's topic in AN tasks on eurth.org
  -- Two different people: nobody approves the version they wrote.
  CHECK (status != 'approved' OR reviewer_id != editor_id)
);
CREATE UNIQUE INDEX nation_changes_open ON nation_changes (nation_id) WHERE status = 'proposed'; -- one at a time
CREATE INDEX nation_changes_nation ON nation_changes (nation_id, id);

CREATE TABLE nation_change_events (
  id INTEGER PRIMARY KEY,
  change_id INTEGER NOT NULL REFERENCES nation_changes (id),
  at TEXT NOT NULL,
  actor TEXT NOT NULL,
  actor_id INTEGER NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('proposed', 'edited', 'approved', 'declined')),
  note TEXT
);
CREATE INDEX nation_change_events_change ON nation_change_events (change_id, id);
