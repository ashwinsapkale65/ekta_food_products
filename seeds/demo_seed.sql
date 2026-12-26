-- DEMONSTRATION CATALOG SEED DATA FOR EKTA FOOD PRODUCTS
-- IMPORTANT: All products, prices, nutrition notes, and recipes below are marked is_demo = 1.
-- Administrators should review, edit, or replace these with verified business information before launch.
-- NO fabricated customer reviews, NO fabricated orders, NO fabricated revenue statistics are seeded.

-- =============================================================================
-- CATEGORIES
-- =============================================================================
INSERT OR IGNORE INTO categories (name, slug, description, image_url, display_order, is_visible, is_featured) VALUES
  ('Penne', 'penne', 'Classic ridged tubes built to trap creamy, cheesy, and spicy sauces.', '/images/cat-penne.jpg', 1, 1, 1),
  ('Fusilli', 'fusilli', 'Springy golden spirals that swirl up every bit of masala and herb dressing.', '/images/cat-fusilli.jpg', 2, 1, 1),
  ('Macaroni', 'macaroni', 'Beloved curved comfort bites for baked mac & cheese and quick snacks.', '/images/cat-macaroni.jpg', 3, 1, 1),
  ('Elbow Pasta', 'elbow-pasta', 'Tender little curves ideal for street-style bowls and kids'' tiffins.', '/images/cat-macaroni.jpg', 4, 1, 1),
  ('Shell Pasta', 'shell-pasta', 'Scoop-shaped conchiglie that cradle chunky vegetable sauces and salads.', '/images/cat-macaroni.jpg', 5, 1, 1),
  ('Spiral Pasta', 'spiral-pasta', 'Twisted ribbons designed for bold tadka, pesto, and fusion pasta bowls.', '/images/cat-fusilli.jpg', 6, 1, 1),
  ('Spaghetti', 'spaghetti', 'Silky long golden strands made for classic twirls and glossy tomato sauces.', '/images/cat-vermicelli.jpg', 7, 1, 1),
  ('Farfalle', 'farfalle', 'Playful bow-tie shapes that bring joy to salads, soups, and dinner plates.', '/images/cat-fusilli.jpg', 8, 1, 1),
  ('Vermicelli', 'vermicelli', 'Delicate golden roasted strands for quick breakfasts, pulao, and kheer.', '/images/cat-vermicelli.jpg', 9, 1, 1),
  ('Combo Packs', 'combo-packs', 'Curated multi-shape bundles designed for savings and kitchen variety.', '/images/cat-combo.jpg', 10, 1, 1),
  ('Family Packs', 'family-packs', 'Generous value packs built for big families, parties, and gatherings.', '/images/hero-family-pasta.jpg', 11, 1, 1),
  ('Special Pasta', 'special-pasta', 'Seasonal and specialty shapes to inspire creative home cooking.', '/images/cat-fusilli.jpg', 12, 1, 0);

-- =============================================================================
-- PRODUCTS (DEMO)
-- =============================================================================
INSERT OR IGNORE INTO products (
  name, sku, slug, category_id, short_description, description, ingredients, nutrition_json,
  allergen_info, cooking_instructions, cooking_time_minutes, storage_instructions, shelf_life,
  food_labelling_info, veg_type, tax_rate_bps, badges_json, attributes_json,
  is_visible, is_featured, is_bestseller, is_new_arrival, is_demo, display_order, seo_title, seo_description
) VALUES
  (
    'Classic Penne Rigate',
    'EKT-PEN-001',
    'classic-penne-rigate',
    (SELECT id FROM categories WHERE slug = 'penne'),
    'Demo listing: ridged tubular pasta ideal for red, white, and tandoori sauces.',
    'Placeholder description: Classic Penne Rigate features angled ends and fine ridges that hold thick sauces evenly. Replace with verified Ekta Food Products copy in Admin â†’ Products.',
    'Placeholder: Update with verified ingredient declaration before launch.',
    '{"Note":"Demo placeholder â€” replace with verified lab-tested values per 100g","Energy":"â€”","Protein":"â€”","Carbohydrates":"â€”","Total Fat":"â€”","Dietary Fiber":"â€”"}',
    'Update with verified allergen information before launch.',
    'Boil plenty of salted water. Add pasta and cook for 9â€“11 minutes until tender to your liking. Drain and toss immediately with your favorite sauce.',
    10,
    'Store in a cool, dry place away from direct sunlight and moisture.',
    'Update with verified shelf life on packaging',
    '100% Vegetarian (Verify packaging declaration before launch)',
    'veg', 500, '["Bestseller","Demo"]', '{"Shape":"Penne","Sauce Match":"Creamy & Chunky","Meal Type":"Lunch / Dinner"}',
    1, 1, 1, 0, 1, 1, 'Classic Penne Rigate | Ekta Food Products', 'Shop Penne Rigate pasta from Ekta Food Products.'
  ),
  (
    'Golden Fusilli Spirals',
    'EKT-FUS-002',
    'golden-fusilli-spirals',
    (SELECT id FROM categories WHERE slug = 'fusilli'),
    'Demo listing: corkscrew spirals crafted to catch masala, herbs, and olive oil.',
    'Placeholder description: Twisting fusilli spirals trap aromatic spice blends, grated cheese, and fresh veggies in every turn. Replace with verified Ekta Food Products details in Admin.',
    'Placeholder: Update with verified ingredient declaration before launch.',
    '{"Note":"Demo placeholder â€” replace with verified lab-tested values per 100g","Energy":"â€”","Protein":"â€”","Carbohydrates":"â€”","Total Fat":"â€”","Dietary Fiber":"â€”"}',
    'Update with verified allergen information before launch.',
    'Boil salted water, add fusilli, stir occasionally, and cook for 9â€“11 minutes. Drain and toss straight into masala or pesto.',
    10,
    'Keep sealed in a cool, dry place.',
    'Update with verified shelf life on packaging',
    'Verify packaging declaration before launch',
    'veg', 500, '["Bestseller","Demo"]', '{"Shape":"Fusilli","Sauce Match":"Masala & Pesto","Meal Type":"Dinner / Snack"}',
    1, 1, 1, 0, 1, 2, 'Golden Fusilli Spirals | Ekta Food Products', 'Shop spiral fusilli pasta from Ekta Food Products.'
  ),
  (
    'Classic Elbow Macaroni',
    'EKT-MAC-003',
    'classic-elbow-macaroni',
    (SELECT id FROM categories WHERE slug = 'macaroni'),
    'Demo listing: comforting curved macaroni for cheese bakes and evening snacks.',
    'Placeholder description: A household staple for creamy cheese macaroni, lunchbox bowls, and tangy street-style tossed snacks. Update with verified details before launch.',
    'Placeholder: Update with verified ingredient declaration before launch.',
    '{"Note":"Demo placeholder â€” replace with verified lab-tested values per 100g","Energy":"â€”","Protein":"â€”","Carbohydrates":"â€”","Total Fat":"â€”","Dietary Fiber":"â€”"}',
    'Update with verified allergen information before launch.',
    'Cook in rolling salted water for 7â€“9 minutes. Drain and combine with warm cheese sauce or spiced veggies.',
    8,
    'Store airtight in a cool, dry place.',
    'Update with verified shelf life on packaging',
    'Verify packaging declaration before launch',
    'veg', 500, '["Kids'' Pick","Bestseller","Demo"]', '{"Shape":"Macaroni","Sauce Match":"Cheese & Butter","Meal Type":"Snack / Tiffin"}',
    1, 1, 1, 0, 1, 3, 'Classic Elbow Macaroni | Ekta Food Products', 'Shop elbow macaroni from Ekta Food Products.'
  ),
  (
    'Artisan Spaghetti Nests',
    'EKT-SPA-004',
    'artisan-spaghetti-nests',
    (SELECT id FROM categories WHERE slug = 'spaghetti'),
    'Demo listing: long golden strands made for classic twirls and glossy sauces.',
    'Placeholder description: Smooth long strands suited for garlic olive oil tosses, rich arrabbiata, or comforting weeknight bowls. Edit with verified details in Admin.',
    'Placeholder: Update with verified ingredient declaration before launch.',
    '{"Note":"Demo placeholder â€” replace with verified lab-tested values per 100g","Energy":"â€”","Protein":"â€”","Carbohydrates":"â€”","Total Fat":"â€”","Dietary Fiber":"â€”"}',
    'Update with verified allergen information before launch.',
    'Boil salted water in a deep pot. Cook spaghetti for 8â€“10 minutes stirring gently so strands stay separate.',
    9,
    'Store flat in a cool, dry cabinet.',
    'Update with verified shelf life on packaging',
    'Verify packaging declaration before launch',
    'veg', 500, '["Italian Classic","Demo"]', '{"Shape":"Spaghetti","Sauce Match":"Light & Glossy","Meal Type":"Italian Night"}',
    1, 1, 1, 0, 1, 4, 'Artisan Spaghetti | Ekta Food Products', 'Shop long spaghetti pasta from Ekta Food Products.'
  ),
  (
    'Bow-Tie Farfalle Pasta',
    'EKT-FAR-005',
    'bow-tie-farfalle',
    (SELECT id FROM categories WHERE slug = 'farfalle'),
    'Demo listing: charming bow-tie shapes for colorful salads and creamy plates.',
    'Placeholder description: Farfalle adds playful texture to cream sauces, garden salads, and festive family dinners. Replace with verified product copy in Admin.',
    'Placeholder: Update with verified ingredient declaration before launch.',
    '{"Note":"Demo placeholder â€” replace with verified lab-tested values per 100g","Energy":"â€”","Protein":"â€”","Carbohydrates":"â€”","Total Fat":"â€”","Dietary Fiber":"â€”"}',
    'Update with verified allergen information before launch.',
    'Boil in salted water for 10â€“12 minutes until the center pinches tender. Drain well before tossing.',
    11,
    'Keep in a cool, dry place.',
    'Update with verified shelf life on packaging',
    'Verify packaging declaration before launch',
    'veg', 500, '["New Arrival","Demo"]', '{"Shape":"Farfalle","Sauce Match":"Cream & Salad","Meal Type":"Dinner / Salad"}',
    1, 1, 0, 1, 1, 5, 'Bow-Tie Farfalle Pasta | Ekta Food Products', 'Shop bow-tie farfalle pasta online.'
  ),
  (
    'Seashell Conchiglie Pasta',
    'EKT-SHL-006',
    'seashell-conchiglie',
    (SELECT id FROM categories WHERE slug = 'shell-pasta'),
    'Demo listing: petite scoops built for chunky veggie sauces and Mediterranean salads.',
    'Placeholder description: Ridged seashell shapes act like tiny edible spoons capturing peas, corn, tomatoes, and rich sauces. Replace with verified details in Admin.',
    'Placeholder: Update with verified ingredient declaration before launch.',
    '{"Note":"Demo placeholder â€” replace with verified lab-tested values per 100g","Energy":"â€”","Protein":"â€”","Carbohydrates":"â€”","Total Fat":"â€”","Dietary Fiber":"â€”"}',
    'Update with verified allergen information before launch.',
    'Cook in salted boiling water for 9â€“11 minutes. Drain and fold into chunky vegetable or chilled salad dressings.',
    10,
    'Store in a cool, dry place.',
    'Update with verified shelf life on packaging',
    'Verify packaging declaration before launch',
    'veg', 500, '["New Arrival","Demo"]', '{"Shape":"Shell","Sauce Match":"Chunky & Salad","Meal Type":"Salad / Dinner"}',
    1, 1, 0, 1, 1, 6, 'Seashell Conchiglie Pasta | Ekta Food Products', 'Shop seashell pasta from Ekta Food Products.'
  ),
  (
    'Golden Roasted Vermicelli',
    'EKT-VER-007',
    'golden-roasted-vermicelli',
    (SELECT id FROM categories WHERE slug = 'vermicelli'),
    'Demo listing: delicate roasted strands for quick upma, pulao, and festive kheer.',
    'Placeholder description: Versatile thin strands that cook up in minutes for savory breakfast bowls or warm celebratory desserts. Edit in Admin before launch.',
    'Placeholder: Update with verified ingredient declaration before launch.',
    '{"Note":"Demo placeholder â€” replace with verified lab-tested values per 100g","Energy":"â€”","Protein":"â€”","Carbohydrates":"â€”","Total Fat":"â€”","Dietary Fiber":"â€”"}',
    'Update with verified allergen information before launch.',
    'Simmer in boiling water, spiced broth, or milk for 4â€“6 minutes until fluffy and tender.',
    5,
    'Seal tightly and store away from humidity.',
    'Update with verified shelf life on packaging',
    'Verify packaging declaration before launch',
    'veg', 500, '["Quick Cook","New Arrival","Demo"]', '{"Shape":"Vermicelli","Sauce Match":"Broth & Sweet","Meal Type":"Breakfast / Dessert"}',
    1, 0, 0, 1, 1, 7, 'Golden Roasted Vermicelli | Ekta Food Products', 'Shop roasted vermicelli online.'
  ),
  (
    'Masala Twist Spiral Pasta',
    'EKT-SPI-008',
    'masala-twist-spiral-pasta',
    (SELECT id FROM categories WHERE slug = 'spiral-pasta'),
    'Demo listing: hearty spirals made for fiery Indian street-style bowls.',
    'Placeholder description: Crafted to cling tightly to tangy tomato-spice mixes, sautÃ©ed onions, and capsicum. Replace with verified product copy in Admin.',
    'Placeholder: Update with verified ingredient declaration before launch.',
    '{"Note":"Demo placeholder â€” replace with verified lab-tested values per 100g","Energy":"â€”","Protein":"â€”","Carbohydrates":"â€”","Total Fat":"â€”","Dietary Fiber":"â€”"}',
    'Update with verified allergen information before launch.',
    'Boil 8â€“10 minutes in salted water, drain, and stir-fry with masala vegetables on high heat for 2 minutes.',
    9,
    'Store in a dry place.',
    'Update with verified shelf life on packaging',
    'Verify packaging declaration before launch',
    'veg', 500, '["Spicy Pick","Bestseller","Demo"]', '{"Shape":"Spiral","Sauce Match":"Indian Masala","Meal Type":"Evening Snack"}',
    1, 1, 1, 0, 1, 8, 'Masala Twist Spiral Pasta | Ekta Food Products', 'Shop spicy-friendly spiral pasta.'
  ),
  (
    'Family Feast Combo Box',
    'EKT-CMB-009',
    'family-feast-combo-box',
    (SELECT id FROM categories WHERE slug = 'combo-packs'),
    'Demo combo: Penne + Fusilli + Macaroni + Shell assortment for complete pantry joy.',
    'Placeholder combo description: Includes four family-favorite pasta shapes in convenient 500g packs. Customize included items and pricing directly from Admin â†’ Products.',
    'Refer to individual packs inside the combo. Replace with verified declaration in Admin.',
    '{"Note":"Demo placeholder â€” refer to individual pack values once updated"}',
    'Verify allergen details before launch.',
    'Refer to each pack for recommended boil time and recipe pairings.',
    10,
    'Store in a cool, dry pantry.',
    'Update with verified shelf life',
    'Demo Combo Pack â€” editable in Admin',
    'veg', 500, '["Combo Saver","Bestseller","Demo"]', '{"Shape":"Assorted","Sauce Match":"All Sauces","Meal Type":"Family Pantry"}',
    1, 1, 1, 1, 1, 9, 'Family Feast Combo Box | Ekta Food Products', 'Save with our multi-shape pasta combo box.'
  ),
  (
    'Weekend Party Family Pack',
    'EKT-FAM-010',
    'weekend-party-family-pack',
    (SELECT id FROM categories WHERE slug = 'family-packs'),
    'Demo family pack: generous bulk-friendly Penne & Fusilli packs for gatherings.',
    'Placeholder description: Ideal for weekend dinners, birthday spreads, and big pasta-loving households. Replace with verified details in Admin.',
    'Placeholder: Update with verified declaration before launch.',
    '{"Note":"Demo placeholder â€” update in Admin"}',
    'Verify allergen information before launch.',
    'Cook in a large pot with generous salted water (1L per 100g pasta).',
    10,
    'Keep tightly closed in a cool, dry spot.',
    'Update with verified shelf life',
    'Demo Family Pack â€” editable in Admin',
    'veg', 500, '["Value Pack","Demo"]', '{"Shape":"Penne & Fusilli","Sauce Match":"All Sauces","Meal Type":"Family Dinner"}',
    1, 1, 1, 0, 1, 10, 'Weekend Party Family Pack | Ekta Food Products', 'Shop value family pasta packs.'
  );

-- =============================================================================
-- VARIANTS & INITIAL INVENTORY (PRICES IN PAISE â€” â‚¹100 = 10000)
-- =============================================================================
INSERT OR IGNORE INTO product_variants (product_id, label, sku, weight_grams, mrp_paise, sale_price_paise, is_default, display_order) VALUES
  ((SELECT id FROM products WHERE slug='classic-penne-rigate'), '200g', 'EKT-PEN-200', 200, 6500, 5500, 0, 1),
  ((SELECT id FROM products WHERE slug='classic-penne-rigate'), '500g', 'EKT-PEN-500', 500, 14500, 11900, 1, 2),
  ((SELECT id FROM products WHERE slug='classic-penne-rigate'), '1kg', 'EKT-PEN-1000', 1000, 27500, 21900, 0, 3),

  ((SELECT id FROM products WHERE slug='golden-fusilli-spirals'), '200g', 'EKT-FUS-200', 200, 6900, 5900, 0, 1),
  ((SELECT id FROM products WHERE slug='golden-fusilli-spirals'), '500g', 'EKT-FUS-500', 500, 15500, 12900, 1, 2),
  ((SELECT id FROM products WHERE slug='golden-fusilli-spirals'), '1kg', 'EKT-FUS-1000', 1000, 29000, 23500, 0, 3),

  ((SELECT id FROM products WHERE slug='classic-elbow-macaroni'), '200g', 'EKT-MAC-200', 200, 6000, 4900, 0, 1),
  ((SELECT id FROM products WHERE slug='classic-elbow-macaroni'), '500g', 'EKT-MAC-500', 500, 13500, 10900, 1, 2),
  ((SELECT id FROM products WHERE slug='classic-elbow-macaroni'), '1kg', 'EKT-MAC-1000', 1000, 25000, 19900, 0, 3),

  ((SELECT id FROM products WHERE slug='artisan-spaghetti-nests'), '250g', 'EKT-SPA-250', 250, 9500, 7900, 0, 1),
  ((SELECT id FROM products WHERE slug='artisan-spaghetti-nests'), '500g', 'EKT-SPA-500', 500, 17500, 14900, 1, 2),

  ((SELECT id FROM products WHERE slug='bow-tie-farfalle'), '250g', 'EKT-FAR-250', 250, 9900, 8500, 0, 1),
  ((SELECT id FROM products WHERE slug='bow-tie-farfalle'), '500g', 'EKT-FAR-500', 500, 18500, 15500, 1, 2),

  ((SELECT id FROM products WHERE slug='seashell-conchiglie'), '200g', 'EKT-SHL-200', 200, 7200, 6200, 0, 1),
  ((SELECT id FROM products WHERE slug='seashell-conchiglie'), '500g', 'EKT-SHL-500', 500, 15900, 13200, 1, 2),

  ((SELECT id FROM products WHERE slug='golden-roasted-vermicelli'), '200g', 'EKT-VER-200', 200, 5500, 4500, 0, 1),
  ((SELECT id FROM products WHERE slug='golden-roasted-vermicelli'), '500g', 'EKT-VER-500', 500, 12000, 9900, 1, 2),

  ((SELECT id FROM products WHERE slug='masala-twist-spiral-pasta'), '200g', 'EKT-SPI-200', 200, 6900, 5800, 0, 1),
  ((SELECT id FROM products WHERE slug='masala-twist-spiral-pasta'), '500g', 'EKT-SPI-500', 500, 15000, 12500, 1, 2),
  ((SELECT id FROM products WHERE slug='masala-twist-spiral-pasta'), '1kg', 'EKT-SPI-1000', 1000, 28500, 22900, 0, 3),

  ((SELECT id FROM products WHERE slug='family-feast-combo-box'), '4 Ã— 500g (2kg)', 'EKT-CMB-2000', 2000, 59400, 44900, 1, 1),
  ((SELECT id FROM products WHERE slug='weekend-party-family-pack'), '2 Ã— 1kg (2kg)', 'EKT-FAM-2000', 2000, 56500, 42900, 1, 1);

INSERT OR IGNORE INTO inventory (variant_id, stock_qty, reserved_qty, low_stock_threshold)
SELECT id, 120, 0, 15 FROM product_variants;

-- =============================================================================
-- PRODUCT IMAGES (LOCAL GENERATED ASSETS)
-- =============================================================================
INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/cat-penne.jpg', 'Classic Penne Rigate uncooked golden pasta', 'primary', 1 FROM products WHERE slug='classic-penne-rigate'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='classic-penne-rigate'));
INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/hero-pasta-feast.jpg', 'Classic Penne cooked in rich red sauce', 'cooked', 2 FROM products WHERE slug='classic-penne-rigate'
AND (SELECT COUNT(*) FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='classic-penne-rigate')) = 1;
INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/recipe-tandoori.jpg', 'Tandoori creamy penne bowl', 'cooked', 3 FROM products WHERE slug='classic-penne-rigate'
AND (SELECT COUNT(*) FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='classic-penne-rigate')) = 2;

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/cat-fusilli.jpg', 'Golden Fusilli Spirals', 'primary', 1 FROM products WHERE slug='golden-fusilli-spirals'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='golden-fusilli-spirals'));
INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/hero-masala-pasta.jpg', 'Cooked spicy masala fusilli', 'cooked', 2 FROM products WHERE slug='golden-fusilli-spirals'
AND (SELECT COUNT(*) FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='golden-fusilli-spirals')) = 1;

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/cat-macaroni.jpg', 'Classic Elbow Macaroni', 'primary', 1 FROM products WHERE slug='classic-elbow-macaroni'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='classic-elbow-macaroni'));
INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/recipe-white-sauce.jpg', 'Baked golden cheese macaroni', 'cooked', 2 FROM products WHERE slug='classic-elbow-macaroni'
AND (SELECT COUNT(*) FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='classic-elbow-macaroni')) = 1;

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/cat-vermicelli.jpg', 'Artisan Spaghetti Nests', 'primary', 1 FROM products WHERE slug='artisan-spaghetti-nests'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='artisan-spaghetti-nests'));
INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/hero-pasta-feast.jpg', 'Prepared Italian pasta table', 'cooked', 2 FROM products WHERE slug='artisan-spaghetti-nests'
AND (SELECT COUNT(*) FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='artisan-spaghetti-nests')) = 1;

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/cat-fusilli.jpg', 'Bow-Tie Farfalle Pasta', 'primary', 1 FROM products WHERE slug='bow-tie-farfalle'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='bow-tie-farfalle'));

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/cat-macaroni.jpg', 'Seashell Conchiglie Pasta', 'primary', 1 FROM products WHERE slug='seashell-conchiglie'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='seashell-conchiglie'));
INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/recipe-pasta-salad.jpg', 'Vegetable shell pasta salad', 'cooked', 2 FROM products WHERE slug='seashell-conchiglie'
AND (SELECT COUNT(*) FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='seashell-conchiglie')) = 1;

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/cat-vermicelli.jpg', 'Golden Roasted Vermicelli', 'primary', 1 FROM products WHERE slug='golden-roasted-vermicelli'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='golden-roasted-vermicelli'));

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/hero-masala-pasta.jpg', 'Masala Twist Spiral Pasta prepared', 'primary', 1 FROM products WHERE slug='masala-twist-spiral-pasta'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='masala-twist-spiral-pasta'));

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/cat-combo.jpg', 'Family Feast Combo Box assortment', 'primary', 1 FROM products WHERE slug='family-feast-combo-box'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='family-feast-combo-box'));

INSERT INTO product_images (product_id, url, alt_text, image_type, display_order)
SELECT id, '/images/hero-family-pasta.jpg', 'Weekend Party Family Pack spread', 'primary', 1 FROM products WHERE slug='weekend-party-family-pack'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = (SELECT id FROM products WHERE slug='weekend-party-family-pack'));

-- =============================================================================
-- RECIPES (DEMO)
-- =============================================================================
INSERT OR IGNORE INTO recipes (title, slug, short_description, description, image_url, prep_time_minutes, cook_time_minutes, difficulty, servings, cuisine_tag, tags_json, is_featured, is_demo, display_order) VALUES
  ('Creamy White Sauce Pasta', 'creamy-white-sauce-pasta', 'Silky garlic-herb cream sauce hugging tender penne with broccoli and sweet corn.', 'A comforting cafe-style bowl made at home in under 25 minutes with simple pantry staples.', '/images/recipe-white-sauce.jpg', 10, 15, 'Easy', 3, 'Italian Comfort', '["Cheesy","Family Dinner","Kids'' Favourite"]', 1, 1, 1),
  ('Spicy Masala Pasta', 'spicy-masala-pasta', 'Bold Indian-spiced tomato sauce tossed with fusilli spirals, peppers, and coriander.', 'A zesty weeknight favorite blending classic pasta shapes with warm aromatic Indian spices.', '/images/hero-masala-pasta.jpg', 10, 15, 'Easy', 2, 'Indian Fusion', '["Spicy","Quick Snack"]', 1, 1, 2),
  ('Classic Red Sauce Pasta', 'classic-red-sauce-pasta', 'Chunky garlic tomato arrabbiata garnished with torn basil and shaved cheese.', 'Bright, garlicky, and timeless â€” let ridged penne soak up every drop of simmered tomato sauce.', '/images/hero-pasta-feast.jpg', 10, 18, 'Easy', 3, 'Italian Classic', '["Italian Night","Family Dinner"]', 1, 1, 3),
  ('Cheese Macaroni', 'cheese-macaroni', 'Bubbly golden baked macaroni loaded with rich velvety melted cheese.', 'Pure comfort in a warm stoneware dish â€” crispy edges, gooey center, always a crowd-pleaser.', '/images/recipe-white-sauce.jpg', 10, 20, 'Easy', 4, 'Comfort Food', '["Cheesy","Kids'' Favourite","Family Dinner"]', 1, 1, 4),
  ('Indian Street-Style Pasta', 'indian-street-style-pasta', 'Tangy, buttery elbow macaroni sautÃ©ed with green peas, capsicum, onions, and chatpata spice.', 'Inspired by lively evening stalls â€” quick, vibrant, and irresistibly flavorful.', '/images/recipe-street-style.jpg', 8, 12, 'Easy', 2, 'Street Style', '["Spicy","Quick Snack"]', 1, 1, 5),
  ('Vegetable Pasta Salad', 'vegetable-pasta-salad', 'Refreshing chilled shell pasta tossed with olives, cucumber, tomatoes, and lemon herb oil.', 'Light, crisp, and colorful â€” ideal for sunny lunches, meal prep, and party platters.', '/images/recipe-pasta-salad.jpg', 12, 10, 'Easy', 3, 'Mediterranean', '["Healthy","Quick Snack"]', 1, 1, 6),
  ('Tandoori Pasta', 'tandoori-pasta', 'Smoky creamy tandoori masala penne topped with charred peppers and fresh mint.', 'A rich fusion showstopper balancing smoky spice and velvety smoothness.', '/images/recipe-tandoori.jpg', 12, 18, 'Medium', 3, 'Indian Fusion', '["Spicy","Cheesy","Family Dinner"]', 1, 1, 7);

-- Recipe Ingredients & Steps
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Ekta Classic Penne Rigate', '250g', 1 FROM recipes r WHERE r.slug='creamy-white-sauce-pasta' AND NOT EXISTS (SELECT 1 FROM recipe_ingredients WHERE recipe_id = r.id);
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Butter', '2 tbsp', 2 FROM recipes r WHERE r.slug='creamy-white-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'All-purpose flour (maida)', '2 tbsp', 3 FROM recipes r WHERE r.slug='creamy-white-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 2;
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Warm milk', '2 cups', 4 FROM recipes r WHERE r.slug='creamy-white-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 3;
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Broccoli florets & sweet corn', '1 cup', 5 FROM recipes r WHERE r.slug='creamy-white-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 4;
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Garlic, oregano, chili flakes & grated cheese', 'To taste', 6 FROM recipes r WHERE r.slug='creamy-white-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 5;

INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 1, 'Boil penne in generously salted water until just tender. Reserve Â½ cup pasta water and drain.' FROM recipes r WHERE r.slug='creamy-white-sauce-pasta' AND NOT EXISTS (SELECT 1 FROM recipe_steps WHERE recipe_id = r.id);
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 2, 'SautÃ© minced garlic, broccoli, and sweet corn in a little butter until bright green and tender-crisp.' FROM recipes r WHERE r.slug='creamy-white-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 3, 'In a pan, melt butter, whisk in flour for 1 minute, then slowly pour warm milk while whisking until smooth.' FROM recipes r WHERE r.slug='creamy-white-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 2;
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 4, 'Fold in cheese, black pepper, oregano, veggies, and boiled penne. Loosen with pasta water and serve hot.' FROM recipes r WHERE r.slug='creamy-white-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 3;

-- Populate remaining recipes with clean ingredients & steps
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Ekta Golden Fusilli Spirals', '250g', 1 FROM recipes r WHERE r.slug='spicy-masala-pasta' AND NOT EXISTS (SELECT 1 FROM recipe_ingredients WHERE recipe_id = r.id);
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Finely chopped onion, tomato & colorful capsicum', '2 cups', 2 FROM recipes r WHERE r.slug='spicy-masala-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Ginger-garlic paste, red chili powder & garam masala', '2 tsp', 3 FROM recipes r WHERE r.slug='spicy-masala-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 2;
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Fresh coriander leaves & squeeze of lime', 'For garnish', 4 FROM recipes r WHERE r.slug='spicy-masala-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 3;

INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 1, 'Boil fusilli in salted water for 9â€“10 minutes until tender. Drain and reserve a splash of pasta water.' FROM recipes r WHERE r.slug='spicy-masala-pasta' AND NOT EXISTS (SELECT 1 FROM recipe_steps WHERE recipe_id = r.id);
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 2, 'SautÃ© onions and ginger-garlic paste until golden, then add tomatoes and spices until glossy.' FROM recipes r WHERE r.slug='spicy-masala-pasta' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 3, 'Toss in crisp capsicum and boiled fusilli on high heat for 2 minutes. Finish with lime and fresh coriander.' FROM recipes r WHERE r.slug='spicy-masala-pasta' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 2;

INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Ekta Classic Penne Rigate', '250g', 1 FROM recipes r WHERE r.slug='classic-red-sauce-pasta' AND NOT EXISTS (SELECT 1 FROM recipe_ingredients WHERE recipe_id = r.id);
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Ripe tomatoes (blanched & crushed)', '4 medium', 2 FROM recipes r WHERE r.slug='classic-red-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Olive oil, sliced garlic, chili flakes & fresh basil', 'To taste', 3 FROM recipes r WHERE r.slug='classic-red-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 2;

INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 1, 'SautÃ© sliced garlic and chili flakes gently in olive oil until fragrant.' FROM recipes r WHERE r.slug='classic-red-sauce-pasta' AND NOT EXISTS (SELECT 1 FROM recipe_steps WHERE recipe_id = r.id);
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 2, 'Simmer crushed tomatoes with salt for 12â€“15 minutes until rich and glossy.' FROM recipes r WHERE r.slug='classic-red-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 3, 'Toss boiled penne with sauce, torn basil leaves, and grated cheese.' FROM recipes r WHERE r.slug='classic-red-sauce-pasta' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 2;

INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Ekta Classic Elbow Macaroni', '300g', 1 FROM recipes r WHERE r.slug='cheese-macaroni' AND NOT EXISTS (SELECT 1 FROM recipe_ingredients WHERE recipe_id = r.id);
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Cheddar & mozzarella blend', '2 cups', 2 FROM recipes r WHERE r.slug='cheese-macaroni' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Butter, flour, warm milk & pinch of mustard', 'Basic roux', 3 FROM recipes r WHERE r.slug='cheese-macaroni' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 2;

INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 1, 'Boil elbow macaroni slightly firm so it holds shape during baking.' FROM recipes r WHERE r.slug='cheese-macaroni' AND NOT EXISTS (SELECT 1 FROM recipe_steps WHERE recipe_id = r.id);
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 2, 'Whisk milk into butter-flour roux, melt in two-thirds of the cheese, and fold in macaroni.' FROM recipes r WHERE r.slug='cheese-macaroni' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 3, 'Top with remaining cheese and bake at 190Â°C for 12â€“15 minutes until bubbly and golden.' FROM recipes r WHERE r.slug='cheese-macaroni' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 2;

INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Ekta Classic Elbow Macaroni', '200g', 1 FROM recipes r WHERE r.slug='indian-street-style-pasta' AND NOT EXISTS (SELECT 1 FROM recipe_ingredients WHERE recipe_id = r.id);
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Green peas, red peppers, onions & ketchup', '1.5 cups', 2 FROM recipes r WHERE r.slug='indian-street-style-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Butter, chaat masala & coriander', 'To taste', 3 FROM recipes r WHERE r.slug='indian-street-style-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 2;

INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 1, 'Boil macaroni with salt and drain thoroughly.' FROM recipes r WHERE r.slug='indian-street-style-pasta' AND NOT EXISTS (SELECT 1 FROM recipe_steps WHERE recipe_id = r.id);
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 2, 'Flash-fry veggies in butter with chaat masala and a spoon of tomato sauce.' FROM recipes r WHERE r.slug='indian-street-style-pasta' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 3, 'Toss macaroni vigorously, garnish with fresh coriander, and serve piping hot.' FROM recipes r WHERE r.slug='indian-street-style-pasta' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 2;

INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Ekta Seashell Conchiglie', '200g', 1 FROM recipes r WHERE r.slug='vegetable-pasta-salad' AND NOT EXISTS (SELECT 1 FROM recipe_ingredients WHERE recipe_id = r.id);
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Cucumber, cherry tomatoes, olives & bell peppers', '2 cups', 2 FROM recipes r WHERE r.slug='vegetable-pasta-salad' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Extra-virgin olive oil, lemon juice & mixed herbs', '3 tbsp', 3 FROM recipes r WHERE r.slug='vegetable-pasta-salad' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 2;

INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 1, 'Boil shells, drain, rinse briefly under cool water, and shake dry.' FROM recipes r WHERE r.slug='vegetable-pasta-salad' AND NOT EXISTS (SELECT 1 FROM recipe_steps WHERE recipe_id = r.id);
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 2, 'Whisk olive oil, lemon juice, salt, pepper, and dried herbs.' FROM recipes r WHERE r.slug='vegetable-pasta-salad' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 3, 'Fold vegetables and cooled shells together with dressing. Chill 15 minutes before serving.' FROM recipes r WHERE r.slug='vegetable-pasta-salad' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 2;

INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Ekta Classic Penne Rigate', '250g', 1 FROM recipes r WHERE r.slug='tandoori-pasta' AND NOT EXISTS (SELECT 1 FROM recipe_ingredients WHERE recipe_id = r.id);
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Thick yogurt or cream & tandoori masala', 'Â½ cup + 2 tsp', 2 FROM recipes r WHERE r.slug='tandoori-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_ingredients (recipe_id, ingredient_text, quantity_text, display_order)
SELECT r.id, 'Roasted peppers, Kashmiri chili & mint leaves', 'To taste', 3 FROM recipes r WHERE r.slug='tandoori-pasta' AND (SELECT COUNT(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 2;

INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 1, 'Boil penne until tender and drain, keeping a small ladle of starchy cooking water.' FROM recipes r WHERE r.slug='tandoori-pasta' AND NOT EXISTS (SELECT 1 FROM recipe_steps WHERE recipe_id = r.id);
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 2, 'Warm butter with Kashmiri chili and tandoori masala, whisk in tomato puree and cream.' FROM recipes r WHERE r.slug='tandoori-pasta' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 1;
INSERT INTO recipe_steps (recipe_id, step_number, instruction)
SELECT r.id, 3, 'Toss in charred peppers and penne until glossy. Finish with torn mint and chili flakes.' FROM recipes r WHERE r.slug='tandoori-pasta' AND (SELECT COUNT(*) FROM recipe_steps WHERE recipe_id = r.id) = 2;

-- Link products & recipes
INSERT OR IGNORE INTO product_recipes (product_id, recipe_id)
SELECT p.id, r.id FROM products p JOIN recipes r ON
  (p.slug='classic-penne-rigate' AND r.slug IN ('creamy-white-sauce-pasta','classic-red-sauce-pasta','tandoori-pasta')) OR
  (p.slug='golden-fusilli-spirals' AND r.slug IN ('spicy-masala-pasta','tandoori-pasta')) OR
  (p.slug='classic-elbow-macaroni' AND r.slug IN ('cheese-macaroni','indian-street-style-pasta')) OR
  (p.slug='seashell-conchiglie' AND r.slug IN ('vegetable-pasta-salad')) OR
  (p.slug='bow-tie-farfalle' AND r.slug IN ('vegetable-pasta-salad','creamy-white-sauce-pasta')) OR
  (p.slug='masala-twist-spiral-pasta' AND r.slug IN ('spicy-masala-pasta','indian-street-style-pasta'));

-- =============================================================================
-- PASTA MOOD FINDER
-- =============================================================================
INSERT OR IGNORE INTO pasta_moods (name, slug, tagline, emoji, accent_color, image_url, display_order, is_visible) VALUES
  ('Something Cheesy', 'cheesy', 'Velvety sauces, bubbling tops, and pure melt-in-mouth joy.', 'ðŸ§€', '#D99B26', '/images/recipe-white-sauce.jpg', 1, 1),
  ('Something Spicy', 'spicy', 'Bold masala twists, roasted chili, and lip-smacking heat.', 'ðŸŒ¶ï¸', '#C8372D', '/images/hero-masala-pasta.jpg', 2, 1),
  ('Quick Evening Snack', 'quick-snack', 'Ready in 15 minutes for hungry evenings and sudden cravings.', 'âš¡', '#E3643B', '/images/recipe-street-style.jpg', 3, 1),
  ('Family Dinner', 'family-dinner', 'Crowd-pleasing bowls made for seconds and happy tables.', 'ðŸ½ï¸', '#4A6B3C', '/images/hero-family-pasta.jpg', 4, 1),
  ('Kids'' Favourite', 'kids-favourite', 'Fun shapes and gentle creamy flavors little ones adore.', 'ðŸ˜Š', '#D9822B', '/images/cat-macaroni.jpg', 5, 1),
  ('Italian Night', 'italian-night', 'Simple tomatoes, fragrant basil, olive oil, and classic twirls.', 'ðŸ‡®ðŸ‡¹', '#B83228', '/images/hero-pasta-feast.jpg', 6, 1),
  ('Something Healthy', 'healthy', 'Bright crisp veggies, light olive oil dressings, and fresh herbs.', 'ðŸ¥—', '#3D6B42', '/images/recipe-pasta-salad.jpg', 7, 1);

INSERT INTO pasta_mood_items (mood_id, item_type, item_id, display_order)
SELECT m.id, 'product', p.id, 1 FROM pasta_moods m JOIN products p ON
  (m.slug='cheesy' AND p.slug IN ('classic-elbow-macaroni','classic-penne-rigate')) OR
  (m.slug='spicy' AND p.slug IN ('masala-twist-spiral-pasta','golden-fusilli-spirals')) OR
  (m.slug='quick-snack' AND p.slug IN ('classic-elbow-macaroni','golden-roasted-vermicelli')) OR
  (m.slug='family-dinner' AND p.slug IN ('family-feast-combo-box','weekend-party-family-pack')) OR
  (m.slug='kids-favourite' AND p.slug IN ('classic-elbow-macaroni','bow-tie-farfalle')) OR
  (m.slug='italian-night' AND p.slug IN ('artisan-spaghetti-nests','classic-penne-rigate')) OR
  (m.slug='healthy' AND p.slug IN ('seashell-conchiglie','bow-tie-farfalle'))
WHERE NOT EXISTS (SELECT 1 FROM pasta_mood_items WHERE mood_id = m.id AND item_type = 'product' AND item_id = p.id);

INSERT INTO pasta_mood_items (mood_id, item_type, item_id, display_order)
SELECT m.id, 'recipe', r.id, 1 FROM pasta_moods m JOIN recipes r ON
  (m.slug='cheesy' AND r.slug IN ('cheese-macaroni','creamy-white-sauce-pasta')) OR
  (m.slug='spicy' AND r.slug IN ('spicy-masala-pasta','tandoori-pasta')) OR
  (m.slug='quick-snack' AND r.slug IN ('indian-street-style-pasta','spicy-masala-pasta')) OR
  (m.slug='family-dinner' AND r.slug IN ('creamy-white-sauce-pasta','cheese-macaroni')) OR
  (m.slug='kids-favourite' AND r.slug IN ('cheese-macaroni','creamy-white-sauce-pasta')) OR
  (m.slug='italian-night' AND r.slug IN ('classic-red-sauce-pasta','creamy-white-sauce-pasta')) OR
  (m.slug='healthy' AND r.slug IN ('vegetable-pasta-salad'))
WHERE NOT EXISTS (SELECT 1 FROM pasta_mood_items WHERE mood_id = m.id AND item_type = 'recipe' AND item_id = r.id);

-- =============================================================================
-- DEMO COUPONS & PROMOTIONS
-- =============================================================================
INSERT OR IGNORE INTO coupons (code, title, description, discount_type, discount_value, max_discount_paise, min_order_paise, first_order_only, usage_limit, per_customer_limit, is_active, is_public) VALUES
  ('PASTA10', 'First Order 10% Off', 'Enjoy 10% off on your first order above â‚¹199.', 'percentage', 1000, 15000, 19900, 1, 500, 1, 1, 1),
  ('FREESHIP', 'Free Delivery', 'Waive standard shipping on orders above â‚¹249.', 'free_shipping', 0, NULL, 24900, 0, 1000, 5, 1, 1),
  ('FAMILY50', 'â‚¹50 Off Family Orders', 'Save â‚¹50 flat on orders above â‚¹499.', 'fixed', 5000, NULL, 49900, 0, 500, 2, 1, 1);

INSERT INTO promotions (title, subtitle, promo_type, badge_text, image_url, cta_label, cta_url, coupon_code, discount_label, is_active, display_order)
SELECT 'Welcome to Ekta Pantry â€” 10% Off First Order', 'Stock up on your favorite golden shapes with code PASTA10.', 'banner', 'First Order', '/images/hero-pasta-feast.jpg', 'Shop Now', '/shop', 'PASTA10', '10% OFF', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM promotions);

INSERT INTO promotions (title, subtitle, promo_type, badge_text, image_url, cta_label, cta_url, coupon_code, discount_label, is_active, display_order)
SELECT 'Family Feast Combo Box', 'Four popular pasta shapes bundled together for weekend dinners and daily tiffins.', 'combo', 'Best Value', '/images/cat-combo.jpg', 'Shop Combo', '/product/family-feast-combo-box', 'FAMILY50', 'SAVE â‚¹145', 1, 2
WHERE (SELECT COUNT(*) FROM promotions) = 1;

-- Sample serviceable PIN codes (empty zone check fallback allows pan-India by default; add rows here to restrict/customize)
INSERT OR IGNORE INTO serviceable_pincodes (pincode, city, state, zone_id, cod_available, is_active, estimated_days) VALUES
  ('411001', 'Pune', 'Maharashtra', 1, 1, 1, 2),
  ('400001', 'Mumbai', 'Maharashtra', 1, 1, 1, 3),
  ('110001', 'New Delhi', 'Delhi', 1, 1, 1, 4),
  ('560001', 'Bengaluru', 'Karnataka', 1, 1, 1, 4),
  ('380001', 'Ahmedabad', 'Gujarat', 1, 1, 1, 3),
  ('500001', 'Hyderabad', 'Telangana', 1, 1, 1, 4),
  ('302001', 'Jaipur', 'Rajasthan', 1, 1, 1, 4),
  ('600001', 'Chennai', 'Tamil Nadu', 1, 1, 1, 5),
  ('700001', 'Kolkata', 'West Bengal', 1, 1, 1, 5);

