-- Person cutouts: the photo with its background removed (WebP with alpha), keyed cutouts/<photo key>.webp.
-- Null when there is no photo or no clean cutout. Made by scripts/cutouts.py.
ALTER TABLE person ADD COLUMN cutout TEXT;
ALTER TABLE member ADD COLUMN cutout TEXT;
