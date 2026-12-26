-- Update Popcorn product line banner + launch live with all 7 Masala flavors (English & Marathi names).
-- Placeholder prices, stock, and labelling notes are marked is_demo = 1 for easy review/editing in /admin.

UPDATE product_lines
SET hero_image_url = '/images/popcorn-banner.jpg',
    card_image_url = '/images/popcorn-banner.jpg',
    tagline = 'Crunchy Popcorn & Bold Masala Seasonings.',
    description = 'Sprinkle, toss, and snack big with Ekta''s tangy, cheesy, minty, and spicy masala blends crafted for popcorn, chips, fries, makhana, and evening snacks.',
    cta_label = 'Enter Popcorn Store',
    coming_soon = 0,
    is_visible = 1,
    updated_at = datetime('now')
WHERE slug = 'popcorn';

-- Add Masala Flavors category inside Popcorn line
INSERT OR IGNORE INTO categories (product_line_id, name, slug, description, image_url, display_order, is_visible, is_featured)
VALUES (
  (SELECT id FROM product_lines WHERE slug = 'popcorn'),
  'Popcorn Masala & Seasonings',
  'popcorn-masala',
  'Bold Indian & global seasoning blends for popcorn, chips, fries, and roasted snacks.',
  '/images/masala-kurkure.jpg',
  1, 1, 1
);

-- Insert the 7 requested Masala Products (English with Marathi names)
INSERT OR IGNORE INTO products (
  name, sku, slug, product_line_id, category_id, short_description, description,
  ingredients, allergen_info, storage_instructions, shelf_life, food_labelling_info,
  veg_type, tax_rate_bps, badges_json, is_visible, is_featured, is_bestseller, is_new_arrival, is_demo, display_order, seo_title, seo_description
) VALUES
  (
    'Maggi Masala (मॅगी मसाला)',
    'EKT-MAS-001',
    'maggi-masala',
    (SELECT id FROM product_lines WHERE slug = 'popcorn'),
    (SELECT id FROM categories WHERE slug = 'popcorn-masala'),
    'Savory, aromatic golden noodle-style spice blend for popcorn, pasta, and snacks.',
    'Classic crowd-favorite golden masala blend — ideal for sprinkling over freshly popped corn, snacks, and noodles. Update ingredients and nutrition details in Admin → Products before launch.',
    'Placeholder: Update with verified ingredient declaration in Admin.',
    'Verify allergen details before launch.',
    'Store airtight in a cool, dry place away from moisture.',
    'Update with verified shelf life on pack',
    '100% Vegetarian (Verify packaging declaration before launch)',
    'veg', 500, '["Bestseller","New Arrival"]', 1, 1, 1, 1, 1, 11,
    'Maggi Masala (मॅगी मसाला) | Ekta Food Products',
    'Buy Maggi Masala seasoning for popcorn and snacks from Ekta Food Products.'
  ),
  (
    'Tomato Masala (टोमॅटो मसाला)',
    'EKT-MAS-002',
    'tomato-masala',
    (SELECT id FROM product_lines WHERE slug = 'popcorn'),
    (SELECT id FROM categories WHERE slug = 'popcorn-masala'),
    'Tangy, sweet-and-zesty ripe tomato seasoning blend for crispy popcorn and chips.',
    'A bright, tangy tomato masala sprinkle loved by kids and families. Update verified product details, nutrition, and pricing in Admin → Products.',
    'Placeholder: Update with verified ingredient declaration in Admin.',
    'Verify allergen details before launch.',
    'Store airtight in a cool, dry place.',
    'Update with verified shelf life on pack',
    '100% Vegetarian (Verify packaging declaration before launch)',
    'veg', 500, '["Kids'' Pick","New Arrival"]', 1, 1, 1, 1, 1, 12,
    'Tomato Masala (टोमॅटो मसाला) | Ekta Food Products',
    'Shop tangy Tomato Masala seasoning from Ekta Food Products.'
  ),
  (
    'Pudina Masala (पुदिना मसाला)',
    'EKT-MAS-003',
    'pudina-masala',
    (SELECT id FROM product_lines WHERE slug = 'popcorn'),
    (SELECT id FROM categories WHERE slug = 'popcorn-masala'),
    'Cool, refreshing mint masala seasoning with a zesty chatpata kick.',
    'Crisp garden mint meets lively spice notes — great on popcorn, makhana, roasted nuts, and fries. Update verified details in Admin → Products.',
    'Placeholder: Update with verified ingredient declaration in Admin.',
    'Verify allergen details before launch.',
    'Store airtight in a cool, dry place.',
    'Update with verified shelf life on pack',
    '100% Vegetarian (Verify packaging declaration before launch)',
    'veg', 500, '["New Arrival"]', 1, 1, 0, 1, 1, 13,
    'Pudina Masala (पुदिना मसाला) | Ekta Food Products',
    'Shop fresh Pudina Masala seasoning from Ekta Food Products.'
  ),
  (
    'Kurkure Masala (कुरकुरे मसाला)',
    'EKT-MAS-004',
    'kurkure-masala',
    (SELECT id FROM product_lines WHERE slug = 'popcorn'),
    (SELECT id FROM categories WHERE slug = 'popcorn-masala'),
    'Bold, crunchy-snack inspired masala mix packed with tangy spice flavor.',
    'Punchy, lip-smacking seasoning designed to turn every handful of popcorn or snack into a crunchy street-style treat. Update verified details in Admin → Products.',
    'Placeholder: Update with verified ingredient declaration in Admin.',
    'Verify allergen details before launch.',
    'Store airtight in a cool, dry place.',
    'Update with verified shelf life on pack',
    '100% Vegetarian (Verify packaging declaration before launch)',
    'veg', 500, '["Bestseller","Spicy Pick"]', 1, 1, 1, 1, 1, 14,
    'Kurkure Masala (कुरकुरे मसाला) | Ekta Food Products',
    'Shop bold Kurkure Masala seasoning from Ekta Food Products.'
  ),
  (
    'Cheddar Cheese Masala (चेदार चीझ मसाला)',
    'EKT-MAS-005',
    'cheddar-cheese-masala',
    (SELECT id FROM product_lines WHERE slug = 'popcorn'),
    (SELECT id FROM categories WHERE slug = 'popcorn-masala'),
    'Rich, creamy cinema-style cheddar cheese seasoning for warm buttery popcorn.',
    'Bring home movie-theater cheesy flavor with a velvety cheddar seasoning dust for popcorn, nachos, and fries. Update verified details in Admin → Products.',
    'Placeholder: Update with verified ingredient declaration in Admin.',
    'Verify dairy/allergen declaration before launch.',
    'Store sealed in a cool, dry place.',
    'Update with verified shelf life on pack',
    '100% Vegetarian (Verify packaging declaration before launch)',
    'veg', 500, '["Bestseller","Cheesy"]', 1, 1, 1, 1, 1, 15,
    'Cheddar Cheese Masala (चेदार चीझ मसाला) | Ekta Food Products',
    'Shop Cheddar Cheese Masala popcorn seasoning from Ekta Food Products.'
  ),
  (
    'Peri Peri Masala (पेरी पेरी मसाला)',
    'EKT-MAS-006',
    'peri-peri-masala',
    (SELECT id FROM product_lines WHERE slug = 'popcorn'),
    (SELECT id FROM categories WHERE slug = 'popcorn-masala'),
    'Fiery red chili, citrus, and garlic peri peri spice blend with irresistible heat.',
    'Vibrant red peri peri sprinkle crafted for bold popcorn, crispy fries, pasta, and roasted snacks. Update verified details in Admin → Products.',
    'Placeholder: Update with verified ingredient declaration in Admin.',
    'Verify allergen details before launch.',
    'Store airtight in a cool, dry place.',
    'Update with verified shelf life on pack',
    '100% Vegetarian (Verify packaging declaration before launch)',
    'veg', 500, '["Spicy Pick","Bestseller"]', 1, 1, 1, 1, 1, 16,
    'Peri Peri Masala (पेरी पेरी मसाला) | Ekta Food Products',
    'Shop fiery Peri Peri Masala seasoning from Ekta Food Products.'
  ),
  (
    'Chatpata Masala (चटपटा मसाला)',
    'EKT-MAS-007',
    'chatpata-masala',
    (SELECT id FROM product_lines WHERE slug = 'popcorn'),
    (SELECT id FROM categories WHERE slug = 'popcorn-masala'),
    'Classic tangy, salty, spiced Indian chatpata sprinkle for everyday munching.',
    'An all-rounder tangy Indian seasoning that elevates popcorn, bhel, fruit bowls, roasted peanuts, and snacks instantly. Update verified details in Admin → Products.',
    'Placeholder: Update with verified ingredient declaration in Admin.',
    'Verify allergen details before launch.',
    'Store airtight in a cool, dry place.',
    'Update with verified shelf life on pack',
    '100% Vegetarian (Verify packaging declaration before launch)',
    'veg', 500, '["New Arrival"]', 1, 1, 0, 1, 1, 17,
    'Chatpata Masala (चटपटा मसाला) | Ekta Food Products',
    'Shop tangy Chatpata Masala seasoning from Ekta Food Products.'
  );

-- Variants (50g, 100g, 500g — editable anytime in Admin → Products)
INSERT OR IGNORE INTO product_variants (product_id, label, sku, weight_grams, mrp_paise, sale_price_paise, is_default, display_order) VALUES
  ((SELECT id FROM products WHERE slug='maggi-masala'), '50g', 'EKT-MAS01-50', 50, 5500, 4500, 0, 1),
  ((SELECT id FROM products WHERE slug='maggi-masala'), '100g', 'EKT-MAS01-100', 100, 9900, 7900, 1, 2),
  ((SELECT id FROM products WHERE slug='maggi-masala'), '500g', 'EKT-MAS01-500', 500, 42000, 34900, 0, 3),

  ((SELECT id FROM products WHERE slug='tomato-masala'), '50g', 'EKT-MAS02-50', 50, 5500, 4500, 0, 1),
  ((SELECT id FROM products WHERE slug='tomato-masala'), '100g', 'EKT-MAS02-100', 100, 9900, 7900, 1, 2),
  ((SELECT id FROM products WHERE slug='tomato-masala'), '500g', 'EKT-MAS02-500', 500, 42000, 34900, 0, 3),

  ((SELECT id FROM products WHERE slug='pudina-masala'), '50g', 'EKT-MAS03-50', 50, 5500, 4500, 0, 1),
  ((SELECT id FROM products WHERE slug='pudina-masala'), '100g', 'EKT-MAS03-100', 100, 9900, 7900, 1, 2),
  ((SELECT id FROM products WHERE slug='pudina-masala'), '500g', 'EKT-MAS03-500', 500, 42000, 34900, 0, 3),

  ((SELECT id FROM products WHERE slug='kurkure-masala'), '50g', 'EKT-MAS04-50', 50, 5500, 4500, 0, 1),
  ((SELECT id FROM products WHERE slug='kurkure-masala'), '100g', 'EKT-MAS04-100', 100, 9900, 7900, 1, 2),
  ((SELECT id FROM products WHERE slug='kurkure-masala'), '500g', 'EKT-MAS04-500', 500, 42000, 34900, 0, 3),

  ((SELECT id FROM products WHERE slug='cheddar-cheese-masala'), '50g', 'EKT-MAS05-50', 50, 6500, 5500, 0, 1),
  ((SELECT id FROM products WHERE slug='cheddar-cheese-masala'), '100g', 'EKT-MAS05-100', 100, 11900, 9500, 1, 2),
  ((SELECT id FROM products WHERE slug='cheddar-cheese-masala'), '500g', 'EKT-MAS05-500', 500, 49000, 41900, 0, 3),

  ((SELECT id FROM products WHERE slug='peri-peri-masala'), '50g', 'EKT-MAS06-50', 50, 6000, 4900, 0, 1),
  ((SELECT id FROM products WHERE slug='peri-peri-masala'), '100g', 'EKT-MAS06-100', 100, 10900, 8900, 1, 2),
  ((SELECT id FROM products WHERE slug='peri-peri-masala'), '500g', 'EKT-MAS06-500', 500, 45000, 37900, 0, 3),

  ((SELECT id FROM products WHERE slug='chatpata-masala'), '50g', 'EKT-MAS07-50', 50, 5500, 4500, 0, 1),
  ((SELECT id FROM products WHERE slug='chatpata-masala'), '100g', 'EKT-MAS07-100', 100, 9900, 7900, 1, 2),
  ((SELECT id FROM products WHERE slug='chatpata-masala'), '500g', 'EKT-MAS07-500', 500, 42000, 34900, 0, 3);

-- Initial stock for new masala variants
INSERT OR IGNORE INTO inventory (variant_id, stock_qty, reserved_qty, low_stock_threshold)
SELECT id, 100, 0, 15 FROM product_variants WHERE sku LIKE 'EKT-MAS%';

-- Product Images (all local verified high-res photos in public/images/)
INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/masala-maggi.jpg', 'Maggi Masala (मॅगी मसाला) seasoning', 'primary', 1 FROM products WHERE slug='maggi-masala'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='maggi-masala'));

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/masala-tomato.jpg', 'Tomato Masala (टोमॅटो मसाला) seasoning', 'primary', 1 FROM products WHERE slug='tomato-masala'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='tomato-masala'));

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/masala-pudina.jpg', 'Pudina Masala (पुदिना मसाला) fresh mint seasoning', 'primary', 1 FROM products WHERE slug='pudina-masala'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='pudina-masala'));

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/masala-kurkure.jpg', 'Kurkure Masala (कुरकुरे मसाला) Indian spice blend', 'primary', 1 FROM products WHERE slug='kurkure-masala'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='kurkure-masala'));

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/masala-cheddar.jpg', 'Cheddar Cheese Masala (चेदार चीझ मसाला) seasoning', 'primary', 1 FROM products WHERE slug='cheddar-cheese-masala'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='cheddar-cheese-masala'));

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/masala-periperi.jpg', 'Peri Peri Masala (पेरी पेरी मसाला) spicy chili blend', 'primary', 1 FROM products WHERE slug='peri-peri-masala'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='peri-peri-masala'));

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/masala-chatpata.jpg', 'Chatpata Masala (चटपटा मसाला) tangy spice mix', 'primary', 1 FROM products WHERE slug='chatpata-masala'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='chatpata-masala'));
