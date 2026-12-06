-- Project pages on the site (/projects/<slug>): when the project ran, and what to show on its page.
-- media is a JSON array of ProjectMedia (src/lib/types.ts): YouTube videos, R2 videos and photos, Instagram posts.
ALTER TABLE project ADD COLUMN period TEXT NOT NULL DEFAULT '';
ALTER TABLE project ADD COLUMN media TEXT NOT NULL DEFAULT '[]';
