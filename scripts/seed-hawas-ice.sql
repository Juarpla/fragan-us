-- Foto y ficha de Rasasi: https://rasasionline.com/products/hawas-ice
INSERT INTO products (
  slug, name, brand, price_cents, stock, image_url, volume, concentration, audience, family, tone,
  collections, climate, occasions, notes, description, position, active
) VALUES (
  'hawas-ice', 'Hawas Ice', 'Rasasi', 15000, 2, '/imagenes/perfumes/eacc1fed-fc39-4f12-b529-5b3b75a4461a.webp', 100, 'EDP',
  'Para él', 'Aromático · Acuático', 'ice', '["arabes","frescos"]', '["calido"]', '["diario"]',
  '{"opening":"Manzana, limón italiano, bergamota siciliana y anís estrellado","heart":"Ciruela, flor de azahar y cardamomo","base":"Almizcle, ámbar, madera flotante y musgo"}',
  'Manzana y cítricos con un toque de anís y un corazón acuático. La ciruela y el azahar dan paso a un fondo de maderas, musgo y almizcle. Una fragancia fresca para días cálidos.',
  (SELECT COALESCE(MAX(position), 0) + 1 FROM products), 1
)
ON CONFLICT(slug) DO NOTHING;
