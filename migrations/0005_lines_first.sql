-- Make Product Lines Brand Hub the very first section visitors see on the homepage (above the fold).
UPDATE page_sections SET display_order = 2 WHERE section_key = 'hero-main';
UPDATE page_sections SET display_order = 1,
  title = 'Choose What You''re Craving Today.',
  config_json = '{"eyebrow":"Ekta Food Products","subtitle":"Select a product line below to step into its dedicated store — explore pasta today, popcorn soon, and more lines as we grow."}'
WHERE section_key = 'product-lines-hub';
