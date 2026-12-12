-- One row per trading day: gainers/losers with the headlines behind each move.
CREATE TABLE market_movers (
  day TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  fetched_at INTEGER NOT NULL
);
