-- Hide the demo disclaimer footer banner in production.
-- Admins can re-enable or edit it anytime from Admin -> Settings.

INSERT OR REPLACE INTO website_settings (setting_key, setting_value_json, updated_at)
VALUES ('demoDisclaimerEnabled', 'false', datetime('now'));
