-- Schema for ANSO statistics (HANDOFF.md §5). D1 is the master for every figure.

CREATE TABLE nations (
  id TEXT PRIMARY KEY,                 -- slug, e.g. 'orioni'
  name TEXT NOT NULL,
  aliases TEXT,                        -- JSON array of other names
  status TEXT NOT NULL CHECK (status IN ('member', 'npc', 'unverified', 'former')),
  capital TEXT,
  continent TEXT,
  subcontinent TEXT,
  contributor TEXT,                    -- eurth.org username of the national focal point
  npc_player TEXT,
  npc_category TEXT,                   -- Owned / Anchor / Lore / Minor
  npc_status TEXT,
  iiwiki_title TEXT
);
CREATE INDEX nations_status ON nations (status);

CREATE TABLE submissions (
  id INTEGER PRIMARY KEY,
  ref TEXT UNIQUE NOT NULL,            -- 'ANSO/SUB/2026/0001'
  nation_id TEXT NOT NULL REFERENCES nations (id),
  payload TEXT NOT NULL,               -- JSON: { population?, area_km2?, gdp_per_capita? }
  source TEXT,
  submitted_by TEXT NOT NULL,          -- Discourse username
  submitted_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'returned', 'rejected')),
  reviewer TEXT,
  reviewed_at TEXT,
  note TEXT,                           -- reviewer's question when returned
  topic_id INTEGER                     -- the card's topic in AN tasks on eurth.org
);

CREATE TABLE figures (                 -- full history; the latest row per (nation, indicator) is live
  id INTEGER PRIMARY KEY,
  nation_id TEXT NOT NULL REFERENCES nations (id),
  indicator TEXT NOT NULL CHECK (indicator IN ('population', 'area_km2', 'gdp_per_capita')),
  value REAL NOT NULL,
  source TEXT,
  submission_id INTEGER REFERENCES submissions (id),
  approved_at TEXT NOT NULL
);
CREATE INDEX figures_live ON figures (nation_id, indicator, approved_at);

CREATE TABLE data_requests (           -- ANSO/DR/2026/001 …; open until the figures are supplied or confirmed
  id INTEGER PRIMARY KEY,
  ref TEXT UNIQUE NOT NULL,
  nation_id TEXT NOT NULL REFERENCES nations (id),
  kind TEXT NOT NULL CHECK (kind IN ('missing', 'confirm')),
  indicators TEXT NOT NULL,            -- comma-separated: population, area_km2, gdp_per_capita, capital
  note TEXT,                           -- for 'confirm': what the other sources say
  opened_at TEXT NOT NULL,
  closed_at TEXT,
  submission_id INTEGER REFERENCES submissions (id)
);
CREATE INDEX data_requests_open ON data_requests (closed_at);
