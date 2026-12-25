CREATE TABLE IF NOT EXISTS artwork_votes (
  artwork_id TEXT PRIMARY KEY,
  up INTEGER NOT NULL DEFAULT 0,
  down INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS artwork_comments (
  id TEXT PRIMARY KEY,
  artwork_id TEXT NOT NULL,
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  up INTEGER NOT NULL DEFAULT 0,
  down INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_artwork_comments_artwork_id
  ON artwork_comments (artwork_id, created_at DESC);
