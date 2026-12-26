-- Make footer link label line-agnostic (no longer hardcoded to Pasta when Pasta line is hidden).
UPDATE navigation_menus SET label = 'Shop All Products' WHERE location = 'footer_shop' AND label = 'Shop All Pasta';
