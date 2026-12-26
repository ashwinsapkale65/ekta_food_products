-- Server-only storage for optional notification credentials (e.g. CallMeBot free WhatsApp API key,
-- Telegram Bot token & chat ID). NEVER exposed via /api/bootstrap or any public endpoint.

CREATE TABLE IF NOT EXISTS private_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
