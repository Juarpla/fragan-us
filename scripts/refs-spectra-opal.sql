-- Referencias olfativas de Odyssey Spectra y Opal Noir Rouge Intense.

-- Comparación: https://fragnatique.app/perfume-dupes/ultra-male
-- Foto: https://beautyhouse.com/cdn/shop/files/01_17058ee3-d823-41db-a89b-d2fd7af2e850.jpg?v=1723922146
UPDATE products SET inspiration_name = 'Ultra Male de Jean Paul Gaultier', inspiration_image_url = '/imagenes/perfumes/f376814a-5a9f-4375-94c1-e1f4ac4f8f03.webp', edit_version = edit_version + 1
WHERE slug = 'odyssey-spectra' AND active = 1 AND inspiration_name IS NULL AND inspiration_image_url IS NULL;

-- Comparación: https://sensparfum.site/products/opal-noir-rouge-intense-vurv-feminino-100ml
-- Foto: https://scentopia.com/cdn/shop/files/ysl_dmi_fraw_bo_edp-over-red_packshot_with-box_threequarter_90ml_3614274076202_rgb.jpg?v=1769778511
UPDATE products SET inspiration_name = 'Black Opium Over Red de Yves Saint Laurent', inspiration_image_url = '/imagenes/perfumes/0cbfe211-c50f-4f93-b978-0c6787dd7acc.webp', edit_version = edit_version + 1
WHERE slug = 'opal-noir-rouge-intense' AND active = 1 AND inspiration_name IS NULL AND inspiration_image_url IS NULL;
