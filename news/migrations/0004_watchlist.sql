-- Latest quote and recent company news per watchlist ticker.
CREATE TABLE watchlist (
  ticker TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  fetched_at INTEGER NOT NULL
);
