-- Seed core RBAC roles, permissions, default theme, settings, navigation, and homepage structure.
-- Safe to run on production! Contains NO hardcoded passwords and NO fabricated business statistics.

INSERT OR IGNORE INTO roles (slug, name, description, is_system) VALUES
  ('super_admin', 'Super Admin', 'Full access to all store, CMS, marketing, analytics, and system settings.', 1),
  ('order_manager', 'Order Manager', 'Manage orders, shipments, returns, refunds, and view customers.', 1),
  ('product_manager', 'Product Manager', 'Manage products, categories, variants, inventory, and reviews.', 1),
  ('content_manager', 'Content Manager', 'Manage homepage builder, pages, theme, navigation, recipes, and media.', 1),
  ('analytics_viewer', 'Analytics Viewer', 'Read-only access to dashboard KPIs and analytics reports.', 1);

INSERT OR IGNORE INTO permissions (slug, name, module) VALUES
  ('dashboard.view', 'View Dashboard', 'Dashboard'),
  ('orders.view', 'View Orders', 'Orders'),
  ('orders.manage', 'Manage Orders & Refunds', 'Orders'),
  ('products.view', 'View Products & Inventory', 'Catalog'),
  ('products.manage', 'Create/Edit Products & Categories', 'Catalog'),
  ('inventory.manage', 'Adjust Inventory', 'Catalog'),
  ('customers.view', 'View Customers', 'Customers'),
  ('customers.manage', 'Manage Customers', 'Customers'),
  ('content.manage', 'Website Builder, CMS, Recipes & Media', 'Content'),
  ('marketing.manage', 'Coupons, Promotions & Newsletter', 'Marketing'),
  ('enquiries.manage', 'B2B & Contact Enquiries', 'Enquiries'),
  ('analytics.view', 'View Analytics', 'Analytics'),
  ('settings.manage', 'Global Settings & Payments', 'System'),
  ('admins.manage', 'Manage Admin Users & Audit Logs', 'System');

-- super_admin gets all permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p WHERE r.slug = 'super_admin';

-- order_manager
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.slug IN ('dashboard.view', 'orders.view', 'orders.manage', 'customers.view', 'enquiries.manage')
WHERE r.slug = 'order_manager';

-- product_manager
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.slug IN ('dashboard.view', 'products.view', 'products.manage', 'inventory.manage')
WHERE r.slug = 'product_manager';

-- content_manager
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.slug IN ('dashboard.view', 'content.manage', 'marketing.manage', 'products.view')
WHERE r.slug = 'content_manager';

-- analytics_viewer
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.slug IN ('dashboard.view', 'analytics.view', 'orders.view', 'products.view', 'customers.view')
WHERE r.slug = 'analytics_viewer';

-- Default Theme
INSERT OR IGNORE INTO theme_settings (id, draft_json, published_json) VALUES (
  1,
  '{"brandName":"Ekta Food Products","tagline":"Every Shape. Every Taste. Every Moment.","logoUrl":"/favicon.svg","faviconUrl":"/favicon.svg","primaryColor":"#C8372D","secondaryColor":"#4A6B3C","accentColor":"#D99B26","backgroundColor":"#FAF5EB","surfaceColor":"#FFFDF9","textColor":"#241A15","headingFont":"Fraunces","bodyFont":"DM Sans","buttonStyle":"pill","borderRadius":"soft","cardStyle":"warm-editorial","headerStyle":"clean","footerStyle":"dark-espresso","announcementEnabled":true,"announcementText":"Free shipping on orders above â‚¹499 â€¢ Use code PASTA10 for 10% off your first order","announcementUrl":"/offers","announcementBg":"#241A15","animationsEnabled":true,"mode":"light"}',
  '{"brandName":"Ekta Food Products","tagline":"Every Shape. Every Taste. Every Moment.","logoUrl":"/favicon.svg","faviconUrl":"/favicon.svg","primaryColor":"#C8372D","secondaryColor":"#4A6B3C","accentColor":"#D99B26","backgroundColor":"#FAF5EB","surfaceColor":"#FFFDF9","textColor":"#241A15","headingFont":"Fraunces","bodyFont":"DM Sans","buttonStyle":"pill","borderRadius":"soft","cardStyle":"warm-editorial","headerStyle":"clean","footerStyle":"dark-espresso","announcementEnabled":true,"announcementText":"Free shipping on orders above â‚¹499 â€¢ Use code PASTA10 for 10% off your first order","announcementUrl":"/offers","announcementBg":"#241A15","animationsEnabled":true,"mode":"light"}'
);

-- Default Navigation Menus
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'header', 'Shop Pasta', '/shop', 1 WHERE NOT EXISTS (SELECT 1 FROM navigation_menus WHERE location = 'header');
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'header', 'Recipes', '/recipes', 2 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'header') = 1;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'header', 'Offers & Combos', '/offers', 3 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'header') = 2;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'header', 'Bulk Orders', '/bulk-orders', 4 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'header') = 3;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'header', 'Our Story', '/about', 5 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'header') = 4;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'header', 'Track Order', '/track-order', 6 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'header') = 5;

INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_shop', 'Shop All Pasta', '/shop', 1 WHERE NOT EXISTS (SELECT 1 FROM navigation_menus WHERE location = 'footer_shop');
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_shop', 'Offers & Combos', '/offers', 2 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_shop') = 1;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_shop', 'Recipe Corner', '/recipes', 3 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_shop') = 2;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_shop', 'My Wishlist', '/wishlist', 4 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_shop') = 3;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_shop', 'Track Order', '/track-order', 5 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_shop') = 4;

INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_company', 'About Us', '/about', 1 WHERE NOT EXISTS (SELECT 1 FROM navigation_menus WHERE location = 'footer_company');
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_company', 'Our Quality', '/quality', 2 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_company') = 1;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_company', 'Bulk Orders', '/bulk-orders', 3 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_company') = 2;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_company', 'Become a Distributor', '/distributors', 4 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_company') = 3;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_company', 'Contact Us', '/contact', 5 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_company') = 4;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_company', 'FAQ', '/faq', 6 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_company') = 5;

INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_legal', 'Privacy Policy', '/privacy-policy', 1 WHERE NOT EXISTS (SELECT 1 FROM navigation_menus WHERE location = 'footer_legal');
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_legal', 'Terms & Conditions', '/terms', 2 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_legal') = 1;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_legal', 'Shipping Policy', '/shipping-policy', 3 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_legal') = 2;
INSERT INTO navigation_menus (location, label, url, display_order)
SELECT 'footer_legal', 'Cancellation & Refund', '/refund-policy', 4 WHERE (SELECT COUNT(*) FROM navigation_menus WHERE location = 'footer_legal') = 3;

-- Default Shipping Zone (Pan-India fallback)
INSERT INTO shipping_zones (name, states_json, shipping_fee_paise, free_shipping_threshold_paise, min_order_paise, estimated_days_min, estimated_days_max, cod_available, is_active)
SELECT 'Pan-India Standard', '["*"]', 4900, 49900, 9900, 3, 6, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM shipping_zones);

-- Default Homepage Record
INSERT OR IGNORE INTO website_pages (title, slug, page_type, status, show_in_nav, seo_title, seo_description)
VALUES (
  'Home',
  'home',
  'home',
  'published',
  0,
  'Ekta Food Products â€” Every Shape. Every Taste. Every Moment.',
  'Discover delicious pasta shapes, family packs, recipes, and pantry combos from Ekta Food Products.'
);

-- Seed Default Homepage Sections (both published is_draft=0 and draft is_draft=1)
INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'hero-main', 'hero', 'Hero Banner', 1, 1,
'{"slides":[{"id":"s1","eyebrow":"Every Shape. Every Taste. Every Moment.","headline":"Life Is Better With Pasta.","subtext":"Discover delicious pasta for every craving, every recipe and every family moment.","imageUrl":"/images/hero-pasta-feast.jpg","primaryCtaLabel":"Shop Now","primaryCtaUrl":"/shop","secondaryCtaLabel":"Explore Our Pasta","secondaryCtaUrl":"/shop#collection"},{"id":"s2","eyebrow":"Desi Twist â€¢ Italian Heart","headline":"Bold Masala Meets Golden Spirals.","subtext":"From tangy street-style evenings to slow Sunday sauces, our shapes hold every spoonful of flavor.","imageUrl":"/images/hero-masala-pasta.jpg","primaryCtaLabel":"Explore Recipes","primaryCtaUrl":"/recipes","secondaryCtaLabel":"Find Your Mood","secondaryCtaUrl":"/#mood-finder"},{"id":"s3","eyebrow":"Made for Shared Tables","headline":"Every Family Bowl, Worth Remembering.","subtext":"Stock up on family packs and curated combos crafted for quick weeknights and joyful gatherings.","imageUrl":"/images/hero-family-pasta.jpg","primaryCtaLabel":"Shop Combos","primaryCtaUrl":"/offers","secondaryCtaLabel":"Bulk Orders","secondaryCtaUrl":"/bulk-orders"}],"autoplayMs":6500,"showFloatingShapes":true}', 0
FROM website_pages p WHERE p.slug = 'home' AND NOT EXISTS (SELECT 1 FROM page_sections WHERE page_id = p.id AND is_draft = 0);

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'explore-categories', 'categories', 'Explore the Pasta Collection', 1, 2,
'{"eyebrow":"Our Shapes","subtitle":"Pick a classic silhouette or try something new tonight â€” each shape is made to hold sauce differently.","layout":"grid","limit":12}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 1;

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'mood-finder', 'mood_finder', 'What''s Your Pasta Mood?', 1, 3,
'{"eyebrow":"Interactive Pairing","subtitle":"Tell us what you are craving and we will match you with the ideal pasta shape and recipe."}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 2;

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'bestsellers-grid', 'bestsellers', 'Bestselling Pantry Favorites', 1, 4,
'{"eyebrow":"Most Loved","subtitle":"Everyday favorites chosen by pasta lovers for weeknight dinners, tiffins, and festive feasts.","limit":8,"ctaLabel":"Shop All Products","ctaUrl":"/shop"}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 3;

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'pasta-story', 'story', 'From Our Pasta to Your Plate', 1, 5,
'{"eyebrow":"Our Craft","subtitle":"A thoughtful journey from carefully selected raw ingredients to the warm bowl on your family table. Replace these placeholder steps with your verified process details in Admin â†’ Website Builder.","imageUrl":"/images/story-wheat-to-plate.jpg","steps":[{"number":"01","title":"Careful Sourcing","description":"Edit this step in Admin to share your verified ingredient sourcing standards."},{"number":"02","title":"Precision Shaping","description":"Consistent shapes designed to cook evenly and cradle every sauce."},{"number":"03","title":"Gentle Drying","description":"Edit this step with your verified manufacturing and quality check details."},{"number":"04","title":"Ready for Your Kitchen","description":"Hygienically packed to reach homes, cafes, and retailers fresh."}]}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 4;

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'recipe-corner', 'recipes', 'Recipe Corner', 1, 6,
'{"eyebrow":"Cook With Us","subtitle":"From creamy white sauce classics to fiery Indian masala bowls â€” tap any recipe to shop the pasta inside.","limit":6,"ctaLabel":"Explore All Recipes","ctaUrl":"/recipes"}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 5;

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'promo-combo', 'promo_banner', 'Build Your Family Pasta Box', 1, 7,
'{"eyebrow":"Combo Savings","description":"Mix and match everyday favorites in our curated combo & family packs. Save more on pantry refills.","imageUrl":"/images/cat-combo.jpg","ctaLabel":"View Offers & Combos","ctaUrl":"/offers","bgColor":"#241A15","textColor":"#FAF5EB"}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 6;

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'new-arrivals', 'new_arrivals', 'Fresh on the Shelf', 1, 8,
'{"eyebrow":"New Arrivals","subtitle":"Explore our latest shapes, roasted vermicelli, and kitchen combo bundles.","limit":4}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 7;

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'why-choose', 'why_choose', 'Why Choose Ekta Food Products', 1, 9,
'{"eyebrow":"Made With Care","subtitle":"All quality details below are editable placeholders â€” update with your verified brand commitments in Admin.","items":[{"title":"Shapes for Every Sauce","description":"From ridged penne to twisting fusilli and delicate shells, find the right bite for every dish.","icon":"sparkles"},{"title":"Versatile Cooking","description":"Equally delicious in Italian classics, spicy Indian masala bowls, tiffins, and chilled salads.","icon":"flame"},{"title":"Thoughtful Pack Sizes","description":"Convenient pouches for solo cravings, family packs for gatherings, and bulk supply for businesses.","icon":"package"},{"title":"Transparent Information","description":"Clear cooking times, ingredients, storage instructions, and verified labelling managed directly by our team.","icon":"shield"}]}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 8;

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'b2b-section', 'b2b_cta', 'Partner With Ekta Food Products', 1, 10,
'{"eyebrow":"Bulk & Distribution","description":"Supplying retailers, wholesalers, restaurants, caterers, and regional distributors with reliable pasta supply and custom pack requirements.","imageUrl":"/images/hero-family-pasta.jpg","primaryCtaLabel":"Bulk Order Enquiry","primaryCtaUrl":"/bulk-orders","secondaryCtaLabel":"Become a Distributor","secondaryCtaUrl":"/distributors"}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 9;

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'faq-home', 'faq', 'Frequently Asked Questions', 1, 11,
'{"eyebrow":"Good to Know","items":[{"q":"How long does delivery take?","a":"Dispatch and delivery timelines depend on your PIN code. Enter your PIN code on any product page or at checkout to check availability."},{"q":"Which payment methods are supported?","a":"Cash on Delivery is available on serviceable PIN codes. Online payment options (UPI / cards / netbanking) appear automatically once configured in Admin."},{"q":"Do you accept bulk or wholesale orders?","a":"Yes! Use our Bulk Orders or Become a Distributor page to share your requirements and receive a custom quotation."},{"q":"How do I store uncooked pasta?","a":"Always check the storage instructions printed on your pack and keep unopened or resealed pasta in a cool, dry place away from moisture."}]}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 10;

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'social-gallery', 'social_gallery', 'From Our Kitchen Feed', 1, 12,
'{"eyebrow":"@ektafoodproducts","subtitle":"Share your bowls and inspire fellow pasta lovers.","handle":"@ektafoodproducts","images":[{"url":"/images/recipe-white-sauce.jpg","caption":"Creamy White Sauce Penne"},{"url":"/images/hero-masala-pasta.jpg","caption":"Spicy Masala Fusilli"},{"url":"/images/recipe-white-sauce.jpg","caption":"Golden Cheese Macaroni"},{"url":"/images/recipe-tandoori.jpg","caption":"Smoky Tandoori Penne"},{"url":"/images/recipe-street-style.jpg","caption":"Street-Style Macaroni"},{"url":"/images/recipe-pasta-salad.jpg","caption":"Garden Shell Salad"}]}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 11;

INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT p.id, 'newsletter-home', 'newsletter', 'Join the Pasta Table', 1, 13,
'{"eyebrow":"Recipes & Offers","subtitle":"Receive fresh pasta recipes, seasonal combos, and early access to new shapes right in your inbox.","placeholder":"Enter your email address","buttonLabel":"Subscribe"}', 0
FROM website_pages p WHERE p.slug = 'home' AND (SELECT COUNT(*) FROM page_sections WHERE page_id = p.id AND is_draft = 0) = 12;

-- Mirror published sections into draft state initially
INSERT INTO page_sections (page_id, section_key, section_type, title, is_enabled, display_order, config_json, is_draft)
SELECT page_id, section_key, section_type, title, is_enabled, display_order, config_json, 1
FROM page_sections WHERE is_draft = 0
AND NOT EXISTS (SELECT 1 FROM page_sections WHERE is_draft = 1);

