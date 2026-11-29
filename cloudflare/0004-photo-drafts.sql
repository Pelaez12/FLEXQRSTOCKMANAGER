CREATE TABLE IF NOT EXISTS product_drafts (
 id TEXT PRIMARY KEY,
 images_json TEXT NOT NULL,
 created_by TEXT NOT NULL REFERENCES users(id),
 created_at INTEGER NOT NULL DEFAULT(unixepoch())
);
