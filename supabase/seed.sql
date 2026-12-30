-- UniformSetu Seed Data: Categories

INSERT INTO public.categories (name, slug, description, sort_order, is_active) VALUES
  ('School Uniform', 'school-uniform', 'Complete daily school uniform sets tailored for comfort and durability.', 1, TRUE),
  ('Polo T-Shirts', 'polo-t-shirts', 'Breathable cotton and poly-cotton house & daily polo t-shirts.', 2, TRUE),
  ('Formal Shirts', 'formal-shirts', 'Crisp, wrinkle-resistant formal school shirts in half and full sleeves.', 3, TRUE),
  ('Formal Trousers', 'formal-trousers', 'Durable, stain-resistant school trousers with adjustable waistbands.', 4, TRUE),
  ('School Skirts', 'school-skirts', 'Pleated and A-line school skirts with reinforced stitching.', 5, TRUE),
  ('School Tie', 'school-tie', 'Custom woven striped and crested school ties.', 6, TRUE),
  ('School Belt', 'school-belt', 'Elastic and nylon school belts with custom metal buckles.', 7, TRUE),
  ('Sports Uniform', 'sports-uniform', 'Moisture-wicking house jerseys and athletic wear.', 8, TRUE),
  ('Track Suit', 'track-suit', 'All-season breathable school tracksuits for PT and sports.', 9, TRUE),
  ('Winter Uniform', 'winter-uniform', 'Warm wool-blend pullovers, cardigans, and winter coats.', 10, TRUE),
  ('Sweaters', 'sweaters', 'V-neck and sleeveless knitted school sweaters.', 11, TRUE),
  ('Blazers', 'blazers', 'Tailored school blazers with embroidered crest options.', 12, TRUE),
  ('Socks', 'socks', 'Cushioned cotton school socks with house stripes.', 13, TRUE),
  ('Shoes', 'shoes', 'Polishable black leather and white canvas PT school shoes.', 14, TRUE),
  ('School Accessories', 'school-accessories', 'Badges, ribbons, ID lanyards, and monsoon raincoats.', 15, TRUE),
  ('Custom Uniform', 'custom-uniform', 'Bespoke school-branded uniform manufacturing.', 16, TRUE)
ON CONFLICT (slug) DO NOTHING;
