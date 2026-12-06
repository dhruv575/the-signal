-- Confessions sent from the site wait here until a co-director approves them. Approved ones join the wall next to
-- the seeded confessions (which content.sql reloads; this table it never touches). Nothing identifies the sender:
-- client_hash is a salted, per-day hash used only to rate-limit, and old ones are cleared.
CREATE TABLE confession_submission (
  id INTEGER PRIMARY KEY,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  flags TEXT NOT NULL DEFAULT '[]', -- JSON array of moderation flags, e.g. ["profanity"]
  client_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_by INTEGER REFERENCES users (id) ON DELETE SET NULL,
  reviewed_at TEXT
);
CREATE INDEX confession_submission_status ON confession_submission (status, created_at);
CREATE INDEX confession_submission_client ON confession_submission (client_hash, created_at);
