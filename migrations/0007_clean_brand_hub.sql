-- Keep the main storefront homepage as a clean Brand Hub showing only product lines.
-- All line-specific categories, products, recipes, and stories live inside /line/:slug and /shop.

UPDATE page_sections
SET is_enabled = 0,
    updated_at = datetime('now')
WHERE page_id = (SELECT id FROM website_pages WHERE slug = 'home')
  AND section_key != 'product-lines-hub';

UPDATE page_sections
SET config_json = json_set(
      config_json,
      '$.subtitle',
      'Select a product line below to step into its dedicated store.'
    ),
    updated_at = datetime('now')
WHERE page_id = (SELECT id FROM website_pages WHERE slug = 'home')
  AND section_key = 'product-lines-hub';
