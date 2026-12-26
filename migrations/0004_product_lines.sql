-- Add Product Lines (Store Departments / Brand Sub-Websites) so Ekta Food Products can sell
-- Pasta, Popcorn, or any future food product line — 100% manageable from /admin.

CREATE TABLE IF NOT EXISTS product_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT,
  description TEXT,
  hero_image_url TEXT,
  card_image_url TEXT,
  accent_color TEXT NOT NULL DEFAULT '#C8372D',
  bg_color TEXT NOT NULL DEFAULT '#FAF5EB',
  cta_label TEXT NOT NULL DEFAULT 'Explore Products',
  coming_soon INTEGER NOT NULL DEFAULT 0,
  is_visible INTEGER NOT NULL DEFAULT 1,
  display_order INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT,
  seo_description TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Link categories and products to a Product Line (nullable for backwards compatibility)
ALTER TABLE categories ADD COLUMN product_line_id INTEGER REFERENCES product_lines(id) ON DELETE SET NULL;
ALTER TABLE products ADD COLUMN product_line_id INTEGER REFERENCES product_lines(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_categories_line ON categories(product_line_id);
CREATE INDEX IF NOT EXISTS idx_products_line ON products(product_line_id);

-- Seed initial Product Lines (Pasta = Live, Popcorn = Coming Soon placeholder editable in Admin)
INSERT OR IGNORE INTO product_lines (
  name, slug, tagline, description, hero_image_url, card_image_url,
  accent_color, bg_color, cta_label, coming_soon, is_visible, display_order,
  seo_title, seo_description
) VALUES
  (
    'Pasta',
    'pasta',
    'Every Shape. Every Taste. Every Moment.',
    'Explore ridged penne, springy fusilli, elbow macaroni, spaghetti, shells, roasted vermicelli, and curated family combo boxes.',
    '/images/hero-pasta-feast.jpg',
    '/images/hero-masala-pasta.jpg',
    '#C8372D',
    '#FAF5EB',
    'Enter Pasta Store',
    0, 1, 1,
    'Pasta Collection | Ekta Food Products',
    'Shop golden pasta shapes, family packs, and recipes from Ekta Food Products.'
  ),
  (
    'Popcorn',
    'popcorn',
    'Crunchy. Bold. Ready for Movie Night.',
    'Exciting popcorn varieties launching soon from Ekta Food Products. Add flavors, packs, and pricing directly from Admin when ready!',
    '/images/cat-combo.jpg',
    '/images/cat-combo.jpg',
    '#D99B26',
    '#FDF8EE',
    'Preview Popcorn',
    1, 1, 2,
    'Popcorn | Ekta Food Products',
    'Explore upcoming popcorn products from Ekta Food Products.'
  );

-- Assign all existing categories & products to the Pasta product line
UPDATE categories SET product_line_id = (SELECT id FROM product_lines WHERE slug = 'pasta') WHERE product_line_id IS NULL;
UPDATE products SET product_line_id = (SELECT id FROM product_lines WHERE slug = 'pasta') WHERE product_line_id IS NULL;

-- Insert the Product Lines Brand Hub section at the top of the Homepage (both published and draft)
UPDATE page_sections SET display_order = display_order + 1 WHERE page_id = (SELECT id FROM website_pages WHERE slug = 'home');

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT id, 'product-lines-hub', 'product_lines', 'Explore Our Food Lines', 1, 1,
'{"eyebrow":"Ekta Food Products","subtitle":"Choose a product line below to step into its dedicated storefront — from everyday pasta to upcoming snacks like popcorn and more."}', 0
FROM website_pages WHERE slug = 'home'
AND NOT EXISTS (SELECT 1 FROM page_sections WHERE section_key = 'product-lines-hub' AND is_draft = 0);

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT id, 'product-lines-hub', 'product_lines', 'Explore Our Food Lines', 1, 1,
'{"eyebrow":"Ekta Food Products","subtitle":"Choose a product line below to step into its dedicated storefront — from everyday pasta to upcoming snacks like popcorn and more."}', 1
FROM website_pages WHERE slug = 'home'
AND NOT EXISTS (SELECT 1 FROM page_sections WHERE section_key = 'product-lines-hub' AND is_draft = 1);

-- Keep Hero first (order 1) and Product Lines Hub right below it (order 2)
UPDATE page_sections SET display_order = 1 WHERE section_key = 'hero-main';
UPDATE page_sections SET display_order = 2 WHERE section_key = 'product-lines-hub';

-- Update default header navigation to be multi-product friendly
UPDATE navigation_menus SET label = 'All Products' WHERE location = 'header' AND url = '/shop';
UPDATE theme_settings
SET published_json = replace(published_json, 'PASTA10', 'PASTA10'),
    draft_json = replace(draft_json, 'PASTA10', 'PASTA10')
WHERE id = 1;
