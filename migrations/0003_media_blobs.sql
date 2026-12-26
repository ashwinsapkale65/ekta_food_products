-- Optional fallback storage for small uploaded media assets (<= 700 KB) when Cloudflare R2 is not yet enabled.
-- Once R2 is enabled and bound as MEDIA in wrangler.jsonc, new uploads automatically use R2.

CREATE TABLE IF NOT EXISTS media_blobs (
  object_key TEXT PRIMARY KEY,
  mime_type TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
