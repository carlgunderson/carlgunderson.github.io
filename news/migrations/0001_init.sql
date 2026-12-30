CREATE TABLE items (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  title TEXT NOT NULL,
  link TEXT NOT NULL,
  summary TEXT,
  image TEXT,
  published_at INTEGER NOT NULL,
  fetched_at INTEGER NOT NULL
);

CREATE INDEX items_published ON items (published_at DESC, id DESC);
CREATE INDEX items_source_published ON items (source_id, published_at DESC, id DESC);

CREATE TABLE source_state (
  source_id TEXT PRIMARY KEY,
  last_attempt INTEGER NOT NULL,
  last_success INTEGER,
  last_error TEXT,
  item_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
