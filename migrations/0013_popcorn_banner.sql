-- Update only the original storefront images, preserving admin uploads.
UPDATE product_lines
SET hero_image_url = '/images/popcorn-banner-v2.webp',
    updated_at = datetime('now')
WHERE slug = 'popcorn' AND hero_image_url = '/images/popcorn-banner.jpg';

UPDATE product_lines
SET card_image_url = '/images/popcorn-banner-v2.webp',
    updated_at = datetime('now')
WHERE slug = 'popcorn' AND card_image_url = '/images/popcorn-banner.jpg';
