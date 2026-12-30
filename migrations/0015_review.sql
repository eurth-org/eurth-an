-- Phase 4: login and two-step review (HANDOFF.md §6, staff decisions of 2026-12-21).
-- 1. submissions: status 'recommended', who recommended it, and the forum ids of everyone involved (usernames can
--    change, ids cannot). SQLite cannot change a CHECK, so the table is rebuilt; every row and id is kept.
-- 2. submission_events: the history of a submission, one row per step.
-- 3. figures.removed: an approved removal is a new dated row, so the older values stay in the history.

-- Figures and data requests point at submissions, and SQLite refuses to drop a table that rows point at. So those
-- links are set aside first and put back after the rebuild.
CREATE TABLE review_links AS
  SELECT 'f' AS kind, id, submission_id FROM figures WHERE submission_id IS NOT NULL
  UNION ALL SELECT 'r', id, submission_id FROM data_requests WHERE submission_id IS NOT NULL;
UPDATE figures SET submission_id = NULL WHERE submission_id IS NOT NULL;
UPDATE data_requests SET submission_id = NULL WHERE submission_id IS NOT NULL;

CREATE TABLE submissions_new (
  id INTEGER PRIMARY KEY,
  ref TEXT UNIQUE NOT NULL,            -- 'ANSO/SUB/2026/0001'
  nation_id TEXT NOT NULL REFERENCES nations (id),
  payload TEXT NOT NULL,               -- JSON: { <indicator or capital>: { from, to } }; from = to means confirmed
  source TEXT,
  submitted_by TEXT NOT NULL,          -- eurth.org username (before 2026-12-30: the name typed in the form)
  submitter_id INTEGER,                -- eurth.org user id; NULL for submissions sent before login existed
  submitted_at TEXT NOT NULL,          -- when it was last sent; a returned submission can be sent again
  status TEXT NOT NULL CHECK (status IN ('pending', 'recommended', 'approved', 'returned', 'rejected')),
  recommended_by TEXT,                 -- first staff member
  recommended_by_id INTEGER,
  recommended_at TEXT,
  reviewer TEXT,                       -- staff member who approved, returned or declined it
  reviewer_id INTEGER,
  reviewed_at TEXT,
  note TEXT,                           -- question (returned) or reason (declined) for the submitter
  topic_id INTEGER,                    -- the card's topic in AN tasks on eurth.org
  -- Two different people: the one who approves is never the one who recommended.
  CHECK (status != 'approved' OR recommended_by_id IS NULL OR reviewer_id != recommended_by_id)
);
INSERT INTO submissions_new (id, ref, nation_id, payload, source, submitted_by, submitted_at, status, reviewer, reviewed_at, note, topic_id)
  SELECT id, ref, nation_id, payload, source, submitted_by, submitted_at, status, reviewer, reviewed_at, note, topic_id FROM submissions;
DROP TABLE submissions;
ALTER TABLE submissions_new RENAME TO submissions;
UPDATE figures SET submission_id = (SELECT l.submission_id FROM review_links l WHERE l.kind = 'f' AND l.id = figures.id)
  WHERE id IN (SELECT id FROM review_links WHERE kind = 'f');
UPDATE data_requests SET submission_id = (SELECT l.submission_id FROM review_links l WHERE l.kind = 'r' AND l.id = data_requests.id)
  WHERE id IN (SELECT id FROM review_links WHERE kind = 'r');
DROP TABLE review_links;
CREATE INDEX submissions_status ON submissions (status, submitted_at);
CREATE INDEX submissions_submitter ON submissions (submitter_id);

CREATE TABLE submission_events (
  id INTEGER PRIMARY KEY,
  submission_id INTEGER NOT NULL REFERENCES submissions (id),
  at TEXT NOT NULL,
  actor TEXT NOT NULL,
  actor_id INTEGER,
  action TEXT NOT NULL CHECK (action IN ('submitted', 'resubmitted', 'recommended', 'approved', 'returned', 'rejected')),
  note TEXT
);
CREATE INDEX submission_events_submission ON submission_events (submission_id, id);
INSERT INTO submission_events (submission_id, at, actor, action)
  SELECT id, submitted_at, submitted_by, 'submitted' FROM submissions;

ALTER TABLE figures ADD COLUMN removed INTEGER NOT NULL DEFAULT 0; -- 1 = no data from this date on (value_text is '')
