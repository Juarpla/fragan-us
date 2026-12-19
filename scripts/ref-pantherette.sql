-- Referencia olfativa aprobada para Pantherette.
-- Comparación: https://www.marjanemall.ma/p/vurv-pantherette-est-une-eau-de-parfum-unisexe-85-ml-ac4800211140300799
-- Foto: https://www.perfumenz.co.nz/cdn/shop/files/ysl-babycat-125ml_1200x1200.png?v=1732490023
UPDATE products
SET inspiration_name = 'Babycat de Yves Saint Laurent',
    inspiration_image_url = '/imagenes/perfumes/02000328-08fb-49f7-973a-21a317adf448.webp',
    edit_version = edit_version + 1
WHERE slug = 'pantherette' AND volume = 85 AND active = 1
  AND inspiration_name IS NULL AND inspiration_image_url IS NULL;
