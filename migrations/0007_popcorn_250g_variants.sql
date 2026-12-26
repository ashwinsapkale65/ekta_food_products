-- Add 250g pack variant (between 100g and 500g) to all Popcorn line products.

-- Move 500g variant display_order from 3 to 4 so order is: 50g -> 100g -> 250g -> 500g
UPDATE product_variants
SET display_order = 4, updated_at = datetime('now')
WHERE label = '500g'
  AND product_id IN (SELECT id FROM products WHERE product_line_id = (SELECT id FROM product_lines WHERE slug = 'popcorn'));

-- Insert 250g variants for all 7 Popcorn Masala products (placeholder prices editable in /admin)
INSERT OR IGNORE INTO product_variants (product_id, label, sku, weight_grams, mrp_paise, sale_price_paise, is_default, display_order) VALUES
  ((SELECT id FROM products WHERE slug='maggi-masala'), '250g', 'EKT-MAS01-250', 250, 22500, 18500, 0, 3),
  ((SELECT id FROM products WHERE slug='tomato-masala'), '250g', 'EKT-MAS02-250', 250, 22500, 18500, 0, 3),
  ((SELECT id FROM products WHERE slug='pudina-masala'), '250g', 'EKT-MAS03-250', 250, 22500, 18500, 0, 3),
  ((SELECT id FROM products WHERE slug='kurkure-masala'), '250g', 'EKT-MAS04-250', 250, 22500, 18500, 0, 3),
  ((SELECT id FROM products WHERE slug='cheddar-cheese-masala'), '250g', 'EKT-MAS05-250', 250, 26500, 21900, 0, 3),
  ((SELECT id FROM products WHERE slug='peri-peri-masala'), '250g', 'EKT-MAS06-250', 250, 24500, 20500, 0, 3),
  ((SELECT id FROM products WHERE slug='chatpata-masala'), '250g', 'EKT-MAS07-250', 250, 22500, 18500, 0, 3);

-- Also ensure any future/custom popcorn product without a 250g variant gets none skipped here
INSERT OR IGNORE INTO inventory (variant_id, stock_qty, reserved_qty, low_stock_threshold)
SELECT id, 100, 0, 15 FROM product_variants WHERE sku LIKE 'EKT-MAS%-250';
