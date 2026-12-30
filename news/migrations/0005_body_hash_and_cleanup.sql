-- Hash of the last parsed body, for feeds that never answer 304.
ALTER TABLE source_state ADD COLUMN body_hash TEXT;

-- Shorts are no longer ingested; drop the ones already stored.
DELETE FROM items WHERE link LIKE 'https://www.youtube.com/shorts/%';

-- BBC changes an item's guid on every edit, which stored a copy each time.
-- Keep the newest copy per link.
DELETE FROM items WHERE source_id = 'bbc-world' AND id NOT IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY link ORDER BY published_at DESC, id DESC) AS n
    FROM items WHERE source_id = 'bbc-world'
  ) WHERE n = 1
);
