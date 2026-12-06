-- Member logins, projects as real references, and posts written in /admin.
-- From here on D1 (not content/*.json) is the source of truth for member, project, member_project, post and users:
-- they are edited at thesign.al/admin. scripts/content-to-sql.ts only bootstraps them (INSERT OR IGNORE).

-- Projects: a sticker badge (key into src/components/Stickers.tsx) shown on member cards.
-- published = 0 keeps a project off /projects while it can still be tagged and shown as a badge.
ALTER TABLE project ADD COLUMN badge TEXT;

-- Which members worked on which projects (replaces the free-text member.projects JSON).
CREATE TABLE member_project (
  member_id INTEGER NOT NULL REFERENCES member (id) ON DELETE CASCADE,
  project_id INTEGER NOT NULL REFERENCES project (id) ON DELETE CASCADE,
  PRIMARY KEY (member_id, project_id)
) WITHOUT ROWID;
CREATE INDEX member_project_by_project ON member_project (project_id);

-- One login per member profile (1:1). Emails live only here and are never returned by the public API.
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  member_id INTEGER NOT NULL UNIQUE REFERENCES member (id) ON DELETE CASCADE, -- the profile ("profileId")
  penn_email TEXT NOT NULL UNIQUE COLLATE NOCASE,                            -- the login
  personal_email TEXT,                                                        -- linked when the password is set up
  password_hash TEXT NOT NULL,                                                -- pbkdf2$<iterations>$<salt>$<hash>
  must_reset INTEGER NOT NULL DEFAULT 1,                                      -- 1 until they replace the default password
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'director')),
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Sessions: the cookie holds a random token; only its SHA-256 is stored.
CREATE TABLE session (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
) WITHOUT ROWID;
CREATE INDEX session_by_user ON session (user_id);

-- Failed logins per email in the current 15-minute window (brute-force limit).
CREATE TABLE login_attempt (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  failures INTEGER NOT NULL DEFAULT 0,
  window_start TEXT NOT NULL
) WITHOUT ROWID;

-- Posts: written in the /admin editor as a document (body_doc, JSON), autosaved to `draft` until published.
-- Live columns are what the site shows; `draft` holds unpublished edits ({title, subtitle, ..., doc}).
-- A post is live when published = 1 and published_at <= now (a future published_at is a scheduled post).
ALTER TABLE post ADD COLUMN subtitle TEXT NOT NULL DEFAULT '';
ALTER TABLE post ADD COLUMN body_doc TEXT; -- editor document JSON; NULL for legacy Markdown posts (body_md)
ALTER TABLE post ADD COLUMN draft TEXT; -- JSON of unpublished edits; NULL when the live version is current
ALTER TABLE post ADD COLUMN seo_title TEXT;
ALTER TABLE post ADD COLUMN seo_description TEXT;
ALTER TABLE post ADD COLUMN created_by INTEGER REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE post ADD COLUMN created_at TEXT;

-- Bylines: which members wrote a post (post.author keeps the display string).
CREATE TABLE post_author (
  post_id INTEGER NOT NULL REFERENCES post (id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES member (id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (post_id, member_id)
) WITHOUT ROWID;
CREATE INDEX post_author_by_member ON post_author (member_id);
