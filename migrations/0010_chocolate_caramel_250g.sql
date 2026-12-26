-- Add 250g pack variant (between 100g and 500g) to Chocolate Popcorn & Caramel Popcorn.

UPDATE product_variants
SET display_order = 4, updated_at = datetime('now')
WHERE label = '500g'
  AND product_id IN (SELECT id FROM products WHERE slug IN ('chocolate-popcorn', 'caramel-popcorn'));

INSERT OR IGNORE INTO product_variants (product_id, label, sku, weight_grams, mrp_paise, sale_price_paise, is_default, display_order) VALUES
  ((SELECT id FROM products WHERE slug='chocolate-popcorn'), '250g', 'EKT-CHO-250', 250, 29900, 24500, 0, 3),
  ((SELECT id FROM products WHERE slug='caramel-popcorn'), '250g', 'EKT-CAR-250', 250, 29900, 24500, 0, 3);

INSERT OR IGNORE INTO inventory (variant_id, stock_qty, reserved_qty, low_stock_threshold)
SELECT id, 100, 0, 15 FROM product_variants WHERE sku IN ('EKT-CHO-250', 'EKT-CAR-250');
