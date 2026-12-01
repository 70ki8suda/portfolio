CREATE TABLE likes (slug TEXT NOT NULL, reader_hash TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (slug, reader_hash)) WITHOUT ROWID;
CREATE TABLE markers (id TEXT PRIMARY KEY, slug TEXT NOT NULL, anchor TEXT NOT NULL, start INTEGER NOT NULL, "end" INTEGER NOT NULL, quote TEXT NOT NULL, prefix TEXT NOT NULL, suffix TEXT NOT NULL, source_hash TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE (slug, anchor, start, "end"));
CREATE INDEX markers_slug ON markers (slug);
CREATE TABLE rate (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL) WITHOUT ROWID;
