-- Full article HTML from feeds that carry it, for the reader page. Kept out of
-- `items` so listing stays cheap; `words` marks the items that have it.
CREATE TABLE article_text (
  item_id TEXT PRIMARY KEY,
  html TEXT NOT NULL,
  published_at INTEGER NOT NULL
);
ALTER TABLE items ADD COLUMN words INTEGER;
