-- The Signal content. Read by the Worker API (worker/src/index.ts); written by scripts (content-to-sql, upload-assets).
-- Image columns hold either an R2 key ("photos/roll-1/01.jpg", served at /img/<key>) or an absolute legacy URL.

-- Anti-Resume entries: students, alumni and professors.
CREATE TABLE person (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('student', 'alumni', 'professor')),
  cohort TEXT NOT NULL DEFAULT 'main', -- 'main' | 'curf' (CURF research cohort, not yet published)
  class_year TEXT, -- graduating class for students/alumni
  department TEXT, -- professors
  position TEXT, -- professors
  short_bio TEXT NOT NULL DEFAULT '',
  photo TEXT,
  linkedin TEXT,
  website TEXT,
  public_email TEXT,
  sections TEXT NOT NULL DEFAULT '[]', -- JSON [{ "key": "advice", "items": ["..."] }] in display order
  published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- The grid: published people filtered by kind/class, ordered newest class first.
CREATE INDEX person_list ON person (published, kind, class_year DESC, name);

CREATE TABLE team_member (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  class_year TEXT,
  major TEXT,
  role TEXT,
  instagram TEXT,
  photo TEXT,
  projects TEXT, -- free text, comma separated
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX team_member_list ON team_member (active, sort);

CREATE TABLE project (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  href TEXT NOT NULL, -- internal path ("/antiresume") or external URL
  cover TEXT,
  sort INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX project_list ON project (published, sort);

CREATE TABLE confession (
  id INTEGER PRIMARY KEY,
  body TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE post (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  cover TEXT,
  body_md TEXT NOT NULL,
  published_at TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX post_list ON post (published, published_at DESC);

-- Penn Through My Eyes: frames from three disposable-camera rolls.
CREATE TABLE photo (
  id INTEGER PRIMARY KEY,
  roll INTEGER NOT NULL,
  frame INTEGER NOT NULL,
  image TEXT NOT NULL, -- R2 key of the web-sized JPEG
  original TEXT, -- R2 key of the full-size scan
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  UNIQUE (roll, frame)
);
