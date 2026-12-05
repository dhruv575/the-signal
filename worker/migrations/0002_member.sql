-- The Signal's own members (from the Fall 2026 directory). Contact details (email, phone) are never stored.
CREATE TABLE member (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  grad_year INTEGER,
  signal_class TEXT,          -- semester joined, e.g. 'Fall 2024'
  penn_schools TEXT NOT NULL DEFAULT '[]',  -- JSON array: College, Wharton, Engineering, Nursing
  projects TEXT NOT NULL DEFAULT '[]',      -- JSON array of Signal project names
  interests TEXT NOT NULL DEFAULT '[]',     -- JSON array
  linkedin TEXT,
  website TEXT,
  instagram TEXT,             -- username, no @
  github TEXT,
  position TEXT,
  photo TEXT,                 -- R2 key, members/<slug>.jpg
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX member_list ON member (active, grad_year, name);
