CREATE TABLE IF NOT EXISTS sources (
    id          TEXT PRIMARY KEY,
    title       TEXT NOT NULL,
    homepage    TEXT,
    category    TEXT,
    format      TEXT,
    config      TEXT,
    updated_at  TEXT
);

CREATE TABLE IF NOT EXISTS entries (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    source_id   TEXT NOT NULL,
    entry_key   TEXT,
    title       TEXT NOT NULL,
    link        TEXT NOT NULL,
    summary     TEXT,
    published   TEXT,
    created_at  TEXT NOT NULL,
    UNIQUE (source_id, link)
);

CREATE INDEX IF NOT EXISTS idx_entries_source_published
    ON entries (source_id, published DESC);

CREATE TABLE IF NOT EXISTS metrics (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    source_id   TEXT NOT NULL,
    metric      TEXT NOT NULL,
    value       TEXT,
    recorded_at TEXT NOT NULL,
    UNIQUE (source_id, metric, recorded_at)
);

CREATE INDEX IF NOT EXISTS idx_metrics_lookup
    ON metrics (source_id, metric, recorded_at DESC);
