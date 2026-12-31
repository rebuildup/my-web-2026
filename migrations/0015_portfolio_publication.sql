CREATE TABLE IF NOT EXISTS portfolio_publication (
 id INTEGER PRIMARY KEY CHECK (id = 1),
 revision INTEGER NOT NULL CHECK (revision > 0),
 generation TEXT NOT NULL,
 payload TEXT NOT NULL CHECK (json_valid(payload)),
 previous_generation TEXT,
 previous_payload TEXT CHECK (previous_payload IS NULL OR json_valid(previous_payload)),
 published_at TEXT NOT NULL
);
