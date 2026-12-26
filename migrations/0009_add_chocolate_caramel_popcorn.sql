-- Add Chocolate Popcorn and Caramel Popcorn to Poppy Pop PopCorn line.

INSERT OR IGNORE INTO products (
  name, sku, slug, product_line_id, category_id, short_description, description,
  ingredients, allergen_info, storage_instructions, shelf_life, food_labelling_info,
  veg_type, tax_rate_bps, badges_json, is_visible, is_featured, is_bestseller, is_new_arrival, is_demo, display_order, seo_title, seo_description
) VALUES
  (
    'Chocolate Popcorn (चॉकलेट पॉपकॉर्न)',
    'EKT-MAS-008',
    'chocolate-popcorn',
    (SELECT id FROM product_lines WHERE slug = 'popcorn'),
    (SELECT id FROM categories WHERE slug = 'popcorn-masala'),
    'Crunchy gourmet popcorn coated in rich, velvety dark chocolate glaze.',
    'Crispy popped kernels wrapped in a glossy dark cocoa chocolate layer — a decadent treat for movie nights, parties, and sweet cravings. Update verified ingredients and nutrition details in Admin → Products.',
    'Placeholder: Update with verified ingredient declaration in Admin.',
    'Verify dairy/soy allergen details before launch.',
    'Store airtight in a cool, dry place away from heat.',
    'Update with verified shelf life on pack',
    '100% Vegetarian (Verify packaging declaration before launch)',
    'veg', 500, '["New Arrival","Kids'' Pick"]', 1, 1, 1, 1, 0, 18,
    'Chocolate Popcorn (चॉकलेट पॉपकॉर्न) | Ekta Food Products',
    'Buy rich Chocolate Popcorn from Poppy Pop PopCorn by Ekta Food Products.'
  ),
  (
    'Caramel Popcorn (कॅरॅमल पॉपकॉर्न)',
    'EKT-MAS-009',
    'caramel-popcorn',
    (SELECT id FROM product_lines WHERE slug = 'popcorn'),
    (SELECT id FROM categories WHERE slug = 'popcorn-masala'),
    'Golden butter-caramel glazed popcorn with an irresistible sweet crunch.',
    'Classic cinema-style crunchy popcorn generously coated in warm golden caramel. Update verified ingredients and nutrition details in Admin → Products.',
    'Placeholder: Update with verified ingredient declaration in Admin.',
    'Verify dairy allergen details before launch.',
    'Store airtight in a cool, dry place away from moisture.',
    'Update with verified shelf life on pack',
    '100% Vegetarian (Verify packaging declaration before launch)',
    'veg', 500, '["New Arrival","Bestseller"]', 1, 1, 1, 1, 0, 19,
    'Caramel Popcorn (कॅरॅमल पॉपकॉर्न) | Ekta Food Products',
    'Buy golden Caramel Popcorn from Poppy Pop PopCorn by Ekta Food Products.'
  );

-- Pack size variants (50g, 100g, 500g)
INSERT OR IGNORE INTO product_variants (product_id, label, sku, weight_grams, mrp_paise, sale_price_paise, is_default, display_order) VALUES
  ((SELECT id FROM products WHERE slug='chocolate-popcorn'), '50g', 'EKT-MAS08-50', 50, 7500, 6000, 0, 1),
  ((SELECT id FROM products WHERE slug='chocolate-popcorn'), '100g', 'EKT-MAS08-100', 100, 12900, 10900, 1, 2),
  ((SELECT id FROM products WHERE slug='chocolate-popcorn'), '500g', 'EKT-MAS08-500', 500, 52000, 44900, 0, 3),

  ((SELECT id FROM products WHERE slug='caramel-popcorn'), '50g', 'EKT-MAS09-50', 50, 7500, 6000, 0, 1),
  ((SELECT id FROM products WHERE slug='caramel-popcorn'), '100g', 'EKT-MAS09-100', 100, 12900, 10900, 1, 2),
  ((SELECT id FROM products WHERE slug='caramel-popcorn'), '500g', 'EKT-MAS09-500', 500, 52000, 44900, 0, 3);

-- Initial inventory
INSERT OR IGNORE INTO inventory (variant_id, stock_qty, reserved_qty, low_stock_threshold)
SELECT id, 100, 0, 15 FROM product_variants WHERE sku LIKE 'EKT-MAS08%' OR sku LIKE 'EKT-MAS09%';

-- Product Images
INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/popcorn-chocolate.jpg', 'Chocolate Popcorn (चॉकलेट पॉपकॉर्न) pouch', 'primary', 1 FROM products WHERE slug='chocolate-popcorn'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='chocolate-popcorn'));

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/popcorn-caramel.jpg', 'Caramel Popcorn (कॅरॅमल पॉपकॉर्न) pouch', 'primary', 1 FROM products WHERE slug='caramel-popcorn'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='caramel-popcorn'));
