-- FraganUS, selección del 26 de noviembre de 2026. Precios finales en céntimos.
-- Aplicar sobre el catálogo existente después de las migraciones D1.
-- La lista del proveedor no especifica unidades. Las altas empiezan con stock cero.
-- Fichas consultadas: https://lattafa.com/product/ y https://armaf.com/products/

WITH selected (
  slug, name, brand, price, volume, concentration, audience, family, tone, climate, occasions, opening, heart, base
) AS (
  VALUES
  ('ana-abiyedh', 'Ana Abiyedh', 'Lattafa', 7500, 60, 'EDP', 'Unisex', 'Cítrico · Ambarado', 'ice', '["calido"]', '["diario"]',
   'Naranja y bergamota', 'Pera y vainilla', 'Almizcle y ámbar seco'),
  ('opulent-dubai', 'Opulent Dubai', 'Lattafa', 11500, 100, 'EDP', 'Unisex', 'Cítrico · Frutal', 'peach', '["calido"]', '["diario"]',
   'Limón, jengibre, toronja y mango', 'Jazmín, violeta y cedro', 'Ámbar gris, maderas, musgo de roble y benjuí'),
  ('eclaire-pistache', 'Eclaire Pistache', 'Lattafa', 11900, 100, 'EDP', '', 'Gourmand', 'sage', '["fresco"]', '["noche"]',
   'Crema de pistacho y pistacho tostado', 'Crema pastelera, coco y cacao', 'Vainilla, leche y almizcle'),
  ('rave-now-women', 'Rave Now Women', 'Lattafa', 11900, 100, 'EDP', 'Para ella', 'Frutal · Dulce', 'rose', '["calido"]', '["diario"]',
   'Frutos rojos y naranja', 'Malvavisco, lirio del valle y jazmín', 'Vainilla, musgo y almizcle'),
  ('hayaati-florence', 'Hayaati Florence', 'Lattafa', 12000, 100, 'EDP', 'Para ella', 'Floral · Frutal', 'rose', '["calido"]', '["diario"]',
   'Lichi, toronja y grosella roja', 'Rosa, durazno y cedro', 'Vainilla, praliné y ámbar'),
  ('yara-moi', 'Yara Moi', 'Lattafa', 12000, 100, 'EDP', 'Para ella', 'Floral · Dulce', 'sand', '["fresco"]', '["diario"]',
   'Pera, pimienta rosa y grosella negra', 'Nardo, jazmín y almendra', 'Vainilla, cachemirán y pachulí'),
  ('yara-tous', 'Yara Tous', 'Lattafa', 12000, 100, 'EDP', 'Para ella', 'Frutal · Floral', 'peach', '["calido"]', '["diario"]',
   'Mango, coco y maracuyá', 'Jazmín, heliotropo y flor de azahar', 'Vainilla, almizcle y cachemirán'),
  ('eclaire-banoffi', 'Eclaire Banoffi', 'Lattafa', 12500, 100, 'EDP', '', 'Gourmand', 'sand', '["fresco"]', '["noche"]',
   'Crema de plátano, nata montada y crema pastelera', 'Plátano y dulce de leche', 'Vainilla, praliné, galleta y almizcle'),
  ('odyssey-homme-black', 'Odyssey Homme Black', 'Armaf', 12500, 0, 'EDP', 'Para él', 'Ambarado', 'lilac', '["fresco"]', '["noche"]',
   'Mandarina, neroli y cardamomo', 'Rosa y flor de azahar', 'Sándalo, vainilla, ámbar y maderas'),
  ('odyssey-spectra', 'Odyssey Spectra', 'Armaf', 12500, 0, 'EDP', 'Para él', 'Especiado · Cuero', 'ice', '["fresco"]', '["noche"]',
   'Canela, bergamota y manzana', 'Lavanda, canela, lirio del valle y flor de azahar', 'Tabaco, ámbar, haba tonka, pachulí y vainilla')
)
INSERT INTO products (
  slug, name, brand, price_cents, stock, image_url, volume, concentration, audience, family, tone,
  collections, climate, occasions, notes, description, position, active
)
SELECT slug, name, brand, price, 0, '/brand/perfume-sin-foto.svg', volume, concentration, audience, family, tone,
  '["arabes"]', climate, occasions, json_object('opening', opening, 'heart', heart, 'base', base), '',
  (SELECT COALESCE(MAX(position), 0) FROM products) + ROW_NUMBER() OVER (ORDER BY price, name), 1
FROM selected
WHERE true
ON CONFLICT(slug) DO UPDATE SET price_cents = excluded.price_cents, edit_version = products.edit_version + 1
WHERE products.price_cents <> excluded.price_cents;

-- Tres perfumes ya existen. Actualizar sólo el precio y conservar unidades, ficha y foto.
UPDATE products
SET price_cents = CASE slug
  WHEN 'hayaati' THEN 12000
  WHEN 'asad' THEN 12500
  WHEN 'odyssey-mandarin-sky' THEN 13000
END, edit_version = edit_version + 1
WHERE (slug = 'hayaati' AND price_cents <> 12000)
   OR (slug = 'asad' AND price_cents <> 12500)
   OR (slug = 'odyssey-mandarin-sky' AND price_cents <> 13000);

-- Fotos de referencia verificadas. Se conserva una foto que ya haya cargado el administrador.
-- ana-abiyedh: https://www.lattafa.pt/image/cache/catalog/produtos/062024/ana-abiyedh-white-2-1080x1080.jpeg
UPDATE products SET image_url = '/imagenes/perfumes/fa5dcdb0-c7b0-4ae6-8552-5a055fb6c72b.webp', edit_version = edit_version + 1
WHERE slug = 'ana-abiyedh' AND image_url = '/brand/perfume-sin-foto.svg';
-- eclaire-banoffi: https://cdn.shopify.com/s/files/1/0754/4936/8799/files/LattafaEclaireBanoffiBottle.png?v=1755279168&width=850
UPDATE products SET image_url = '/imagenes/perfumes/3f750fdb-fd12-47f2-9536-33db43bd049d.webp', edit_version = edit_version + 1
WHERE slug = 'eclaire-banoffi' AND image_url = '/brand/perfume-sin-foto.svg';
-- eclaire-pistache: https://cdn.shopify.com/s/files/1/0754/4936/8799/files/LattafaEclairePistacheBottle.png?v=1755277744&width=850
UPDATE products SET image_url = '/imagenes/perfumes/cc7942e7-3619-495e-8ee6-47c26c724ec2.webp', edit_version = edit_version + 1
WHERE slug = 'eclaire-pistache' AND image_url = '/brand/perfume-sin-foto.svg';
-- hayaati-florence: https://www.perfumenz.co.nz/cdn/shop/files/lattafa-hayaati-florence_57e2c8b4-adc6-4df5-9b9b-611b0bf9f604_1200x1200.png?v=1717542557&width=850
UPDATE products SET image_url = '/imagenes/perfumes/bc1658b6-2e94-4d12-8858-8cb6c9af245c.webp', edit_version = edit_version + 1
WHERE slug = 'hayaati-florence' AND image_url = '/brand/perfume-sin-foto.svg';
-- odyssey-homme-black: https://cdn.shopify.com/s/files/1/0875/1513/6299/files/image-2023-05-19T090307.426.jpg?v=1739111580&width=850
UPDATE products SET image_url = '/imagenes/perfumes/a66e99fb-39b6-4569-aec0-16da92aff53b.webp', edit_version = edit_version + 1
WHERE slug = 'odyssey-homme-black' AND image_url = '/brand/perfume-sin-foto.svg';
-- odyssey-spectra: https://cdn.shopify.com/s/files/1/0875/1513/6299/files/514MTBtPnoL.jpg?v=1744398353&width=850
UPDATE products SET image_url = '/imagenes/perfumes/c51b91d5-af53-4a88-b5f9-2b5bc3a91cb0.webp', edit_version = edit_version + 1
WHERE slug = 'odyssey-spectra' AND image_url = '/brand/perfume-sin-foto.svg';
-- opulent-dubai: https://cdn.shopify.com/s/files/1/0754/4936/8799/files/1_7d5801be-0a5e-4ac4-bffc-3bee4a3c7a6b.png?v=1756143162&width=850
UPDATE products SET image_url = '/imagenes/perfumes/97ff45ea-528a-4f0f-9852-7db50135c6b5.webp', edit_version = edit_version + 1
WHERE slug = 'opulent-dubai' AND image_url = '/brand/perfume-sin-foto.svg';
-- rave-now-women: https://samawa.ae/cdn/shop/files/LattafaRaveNowWoman_Pink_Edp100ml_1c2d6b93-3185-4406-8356-40580270da45.jpg?v=1776338169&width=850
UPDATE products SET image_url = '/imagenes/perfumes/f52eb045-f733-47e9-b99f-6ef86d420a45.webp', edit_version = edit_version + 1
WHERE slug = 'rave-now-women' AND image_url = '/brand/perfume-sin-foto.svg';
-- yara-moi: https://cdn.shopify.com/s/files/1/0754/4936/8799/files/Yara-Moi-1_81ec2a74-066f-45ef-b35a-465dfda22eac.png?v=1747422182&width=850
UPDATE products SET image_url = '/imagenes/perfumes/0b5e079c-832a-49a6-acae-6c98f5408e66.webp', edit_version = edit_version + 1
WHERE slug = 'yara-moi' AND image_url = '/brand/perfume-sin-foto.svg';
-- yara-tous: https://cdn.shopify.com/s/files/1/0754/4936/8799/files/1_5fe75433-0467-4d06-87e9-d9e81ac2da00.png?v=1749487600&width=850
UPDATE products SET image_url = '/imagenes/perfumes/6c25976e-1768-4b16-be13-8a8458918f9e.webp', edit_version = edit_version + 1
WHERE slug = 'yara-tous' AND image_url = '/brand/perfume-sin-foto.svg';
