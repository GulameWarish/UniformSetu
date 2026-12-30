-- UniformSetu: Optional Sample Product Seed SQL
-- Run AFTER 001_initial_schema.sql, 002_rpc_and_rls.sql, and seed.sql

DO $$
DECLARE
  v_cat_polo UUID;
  v_cat_uniform UUID;
  v_cat_sports UUID;
  v_cat_track UUID;
  v_cat_tie UUID;
  v_p1 UUID;
  v_var UUID;
BEGIN
  SELECT id INTO v_cat_polo FROM public.categories WHERE slug = 'polo-t-shirts' LIMIT 1;
  SELECT id INTO v_cat_uniform FROM public.categories WHERE slug = 'school-uniform' LIMIT 1;
  SELECT id INTO v_cat_sports FROM public.categories WHERE slug = 'sports-uniform' LIMIT 1;
  SELECT id INTO v_cat_track FROM public.categories WHERE slug = 'track-suit' LIMIT 1;
  SELECT id INTO v_cat_tie FROM public.categories WHERE slug = 'school-tie' LIMIT 1;

  -- Sample Product 1: Pink School Polo T-Shirt
  INSERT INTO public.products (name, slug, product_code, category_id, description, product_type, fabric, status, is_featured, is_public)
  VALUES ('Pink School Polo T-Shirt', 'pink-school-polo-tshirt', 'PT-PNK-01', v_cat_polo, 'Soft combed cotton pique polo t-shirt with contrast striped collar and pocket crest.', 'Polo T-Shirts', '100% Combed Cotton Pique', 'active', TRUE, TRUE)
  ON CONFLICT (product_code) DO NOTHING
  RETURNING id INTO v_p1;

  IF v_p1 IS NOT NULL THEN
    INSERT INTO public.product_images (product_id, image_url, is_primary) VALUES (v_p1, '/products/pink-polo-tshirt.jpg', TRUE);
    INSERT INTO public.product_variants (product_id, sku, size, color, purchase_price, selling_price, minimum_stock_threshold)
    VALUES
      (v_p1, 'PT-PNK-28', '28', 'Pink', 180, 250, 10),
      (v_p1, 'PT-PNK-30', '30', 'Pink', 180, 250, 10),
      (v_p1, 'PT-PNK-32', '32', 'Pink', 195, 270, 10);

    FOR v_var IN SELECT id FROM public.product_variants WHERE product_id = v_p1 LOOP
      INSERT INTO public.inventory_balances (variant_id, product_id, opening_stock, physical_stock, available_stock)
      VALUES (v_var, v_p1, 25, 25, 25) ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;
END $$;
