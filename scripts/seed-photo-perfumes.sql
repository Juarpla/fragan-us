-- Altas seleccionadas de las fotos del proveedor. Precios finales en céntimos.
-- Las imágenes están alojadas en R2. El stock inicial es cero hasta confirmar el inventario.
WITH selected (slug, name, brand, price, image, volume, concentration, audience, family, tone, collections, notes) AS (
  VALUES
  ('dareful-homme-sport', 'Dareful Homme Sport', 'Vürv', 4500, '/imagenes/perfumes/c6be0430-1a32-4641-8f04-7d2dddcf73df.webp', 100, 'EDP', 'Para él', '', 'ice', '["arabes"]', '{"opening":"","heart":"","base":""}'),
  ('pantherette', 'Pantherette', 'Vürv', 4500, '/imagenes/perfumes/fe83808d-faf6-485f-85db-b33e6b135ffc.webp', 85, 'EDP', '', '', 'sand', '["arabes"]', '{"opening":"","heart":"","base":""}'),
  ('opal-noir-rouge-intense', 'Opal Noir Rouge Intense', 'Vürv', 4500, '/imagenes/perfumes/5f5f0be7-6f8e-47b5-bf20-6d7c26f44ecd.webp', 100, 'EDP', '', '', 'lilac', '["arabes"]', '{"opening":"","heart":"","base":""}'),
  ('timeline-for-men', 'Timeline for Men', 'Vürv', 4500, '/imagenes/perfumes/962708d2-20a6-45c0-821c-48938562927e.webp', 100, 'EDP', 'Para él', '', 'sand', '["arabes"]', '{"opening":"","heart":"","base":""}'),
  ('tubbees-sweet-mango-melody', 'Sweet Mango Melody', 'Tubbees', 5500, '/imagenes/perfumes/3eb39dfd-ae46-4156-9ffd-3922fc310fbf.webp', 50, 'EDP', '', '', 'peach', '[]', '{"opening":"","heart":"","base":""}'),
  ('tubbees-candy-apple', 'Candy Apple', 'Tubbees', 5500, '/imagenes/perfumes/71eee9b4-b91b-48e2-975b-4979621a650d.webp', 50, 'EDP', '', '', 'rose', '[]', '{"opening":"","heart":"","base":""}'),
  ('abraaj', 'Abraaj', 'Lattafa', 6900, '/imagenes/perfumes/a2878c91-0a83-46bb-aab8-9a7fc3020e43.webp', 20, 'Aceite perfumado', 'Unisex', '', 'sand', '["arabes"]', '{"opening":"Grosella negra, frutas tropicales y cardamomo","heart":"Rosa, ámbar y nardo","base":"Cachemirán, sándalo y caramelo"}'),
  ('qaed-al-fursan-untamed', 'Qaed Al Fursan Untamed', 'Lattafa', 7900, '/imagenes/perfumes/172c578f-168d-4eb4-a15d-3d3ed0e36a46.webp', 90, 'EDP', '', '', 'sand', '["arabes"]', '{"opening":"","heart":"","base":""}'),
  ('nautica-voyage', 'Voyage', 'Nautica', 9800, '/imagenes/perfumes/0dc1fd6e-a717-40fe-9432-ad5132f0f871.webp', 100, 'EDT', '', '', 'ice', '[]', '{"opening":"","heart":"","base":""}'),
  ('his-power', 'His Power', 'Farmasi', 9900, '/imagenes/perfumes/716cd5c8-ae93-46be-b84a-c12013fdeb92.webp', 100, 'EDP', 'Para él', 'Amaderado · Aromático', 'sand', '[]', '{"opening":"Mandarina, jengibre y piña","heart":"Canela, sándalo y lavanda","base":"Almizcle, ámbar, vainilla y café"}'),
  ('jorge-di-profumo-deep-blue', 'Jorge Di Profumo Deep Blue', 'Maison Alhambra', 10900, '/imagenes/perfumes/6c8acc70-be98-4c49-9a18-16f45c019640.webp', 100, 'EDP', '', '', 'ice', '["arabes"]', '{"opening":"","heart":"","base":""}'),
  ('qimmah-for-women', 'Qimmah for Women', 'Lattafa', 10900, '/imagenes/perfumes/64195be9-ee39-45bf-bb77-72d3f96eea08.webp', 100, 'EDP', 'Para ella', '', 'sage', '["arabes"]', '{"opening":"","heart":"","base":""}')
)
INSERT INTO products (
  slug, name, brand, price_cents, stock, image_url, volume, concentration, audience, family, tone,
  collections, climate, occasions, notes, description, position, active
)
SELECT slug, name, brand, price, 0, image, volume, concentration, audience, family, tone,
  collections, '[]', '[]', notes, '',
  (SELECT COALESCE(MAX(position), 0) FROM products) + ROW_NUMBER() OVER (ORDER BY price, name), 1
FROM selected
WHERE true
ON CONFLICT(slug) DO NOTHING;
