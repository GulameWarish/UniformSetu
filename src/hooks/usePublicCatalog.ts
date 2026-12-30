import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Category, PublicProduct } from '../types/database';

const CURATED_CATEGORIES: Category[] = [
  { id: 'cat-1', name: 'School Uniform', slug: 'school-uniform', description: null, image_url: null, sort_order: 1, is_active: true, created_at: '', updated_at: '' },
  { id: 'cat-2', name: 'Polo T-Shirts', slug: 'polo-t-shirts', description: null, image_url: null, sort_order: 2, is_active: true, created_at: '', updated_at: '' },
  { id: 'cat-3', name: 'Sports Uniform', slug: 'sports-uniform', description: null, image_url: null, sort_order: 3, is_active: true, created_at: '', updated_at: '' },
  { id: 'cat-4', name: 'Track Suit', slug: 'track-suit', description: null, image_url: null, sort_order: 4, is_active: true, created_at: '', updated_at: '' },
  { id: 'cat-5', name: 'School Tie', slug: 'school-tie', description: null, image_url: null, sort_order: 5, is_active: true, created_at: '', updated_at: '' },
];

export const CURATED_PRODUCTS: PublicProduct[] = [
  {
    id: 'prod-pink-polo',
    name: 'Pink School Polo T-Shirt',
    slug: 'pink-school-polo-tshirt',
    product_code: 'PT-PNK-01',
    category_id: 'cat-2',
    description: 'Soft combed cotton pique polo t-shirt with contrast striped collar, pocket crest, and reinforced cuffs.',
    product_type: 'Polo T-Shirts',
    brand: 'UniformSetu',
    fabric: '100% Combed Cotton Pique',
    is_featured: true,
    categories: { id: 'cat-2', name: 'Polo T-Shirts', slug: 'polo-t-shirts' },
    product_images: [{ id: 'img-1', product_id: 'prod-pink-polo', image_url: '/products/pink-polo-tshirt.jpg', storage_path: null, alt_text: 'Pink School Polo T-Shirt', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-1', product_id: 'prod-pink-polo', sku: 'PT-PNK-28', size: '28', color: 'Pink', fabric: null, selling_price: 250, discount_price: null, is_active: true },
      { id: 'v-2', product_id: 'prod-pink-polo', sku: 'PT-PNK-30', size: '30', color: 'Pink', fabric: null, selling_price: 250, discount_price: null, is_active: true },
      { id: 'v-3', product_id: 'prod-pink-polo', sku: 'PT-PNK-32', size: '32', color: 'Pink', fabric: null, selling_price: 270, discount_price: null, is_active: true },
      { id: 'v-4', product_id: 'prod-pink-polo', sku: 'PT-PNK-34', size: '34', color: 'Pink', fabric: null, selling_price: 280, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-green-checks',
    name: 'British Checks Green School Uniform Set',
    slug: 'british-checks-green-uniform',
    product_code: 'SU-GRN-01',
    category_id: 'cat-1',
    description: 'British Checks PC shirting paired with Scottish fibre-dyed bottle green shorts and pleated skirts.',
    product_type: 'School Uniform',
    brand: 'UniformSetu',
    fabric: 'PC Shirting & Fibre Dyed Suiting',
    is_featured: true,
    categories: { id: 'cat-1', name: 'School Uniform', slug: 'school-uniform' },
    product_images: [{ id: 'img-2', product_id: 'prod-green-checks', image_url: '/products/green-checks-uniform.jpg', storage_path: null, alt_text: 'Green Checks School Uniform', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-5', product_id: 'prod-green-checks', sku: 'SU-GRN-24', size: '24', color: 'Green', fabric: null, selling_price: 650, discount_price: null, is_active: true },
      { id: 'v-6', product_id: 'prod-green-checks', sku: 'SU-GRN-28', size: '28', color: 'Green', fabric: null, selling_price: 700, discount_price: null, is_active: true },
      { id: 'v-7', product_id: 'prod-green-checks', sku: 'SU-GRN-32', size: '32', color: 'Green', fabric: null, selling_price: 750, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-red-checks',
    name: 'British Checks Red & Navy School Uniform Set',
    slug: 'british-checks-red-navy-uniform',
    product_code: 'SU-RED-02',
    category_id: 'cat-1',
    description: 'Classic red-navy check shirt with Starline & Scottish Raymond Blue formal trousers and skirts.',
    product_type: 'School Uniform',
    brand: 'UniformSetu',
    fabric: 'PC Shirting & Raymond Blue Suiting',
    is_featured: true,
    categories: { id: 'cat-1', name: 'School Uniform', slug: 'school-uniform' },
    product_images: [{ id: 'img-3', product_id: 'prod-red-checks', image_url: '/products/red-checks-uniform.jpg', storage_path: null, alt_text: 'Red Checks School Uniform', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-8', product_id: 'prod-red-checks', sku: 'SU-RED-26', size: '26', color: 'Navy Blue', fabric: null, selling_price: 720, discount_price: null, is_active: true },
      { id: 'v-9', product_id: 'prod-red-checks', sku: 'SU-RED-30', size: '30', color: 'Navy Blue', fabric: null, selling_price: 780, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-navy-sports',
    name: 'Navy & White House Sports Uniform Set',
    slug: 'navy-white-sports-uniform',
    product_code: 'SP-NVY-01',
    category_id: 'cat-3',
    description: 'Breathable navy blue polo with white striped collar and matching twin-stripe track pants.',
    product_type: 'Sports Uniform',
    brand: 'UniformSetu',
    fabric: 'Dry-Fit Poly Cotton',
    is_featured: true,
    categories: { id: 'cat-3', name: 'Sports Uniform', slug: 'sports-uniform' },
    product_images: [{ id: 'img-4', product_id: 'prod-navy-sports', image_url: '/products/navy-sports-uniform.jpg', storage_path: null, alt_text: 'Navy Sports Uniform', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-10', product_id: 'prod-navy-sports', sku: 'SP-NVY-28', size: '28', color: 'Navy Blue', fabric: null, selling_price: 490, discount_price: null, is_active: true },
      { id: 'v-11', product_id: 'prod-navy-sports', sku: 'SP-NVY-32', size: '32', color: 'Navy Blue', fabric: null, selling_price: 520, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-yellow-sports',
    name: 'Yellow & Black House Sports Uniform',
    slug: 'yellow-black-sports-uniform',
    product_code: 'SP-YLW-02',
    category_id: 'cat-3',
    description: 'Vibrant yellow house polo with black contrast collar and side-striped sports lowers.',
    product_type: 'Sports Uniform',
    brand: 'UniformSetu',
    fabric: 'Moisture-Wicking Mesh',
    is_featured: false,
    categories: { id: 'cat-3', name: 'Sports Uniform', slug: 'sports-uniform' },
    product_images: [{ id: 'img-5', product_id: 'prod-yellow-sports', image_url: '/products/yellow-sports-uniform.jpg', storage_path: null, alt_text: 'Yellow Sports Uniform', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-12', product_id: 'prod-yellow-sports', sku: 'SP-YLW-28', size: '28', color: 'Yellow', fabric: null, selling_price: 480, discount_price: null, is_active: true },
      { id: 'v-13', product_id: 'prod-yellow-sports', sku: 'SP-YLW-30', size: '30', color: 'Yellow', fabric: null, selling_price: 480, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-red-sports',
    name: 'Red & Black Striped Sports Uniform',
    slug: 'red-black-sports-uniform',
    product_code: 'SP-RED-03',
    category_id: 'cat-3',
    description: 'Athletic red polo with triple white vertical stripes and black striped track pant.',
    product_type: 'Sports Uniform',
    brand: 'UniformSetu',
    fabric: 'Breathable Sports Knit',
    is_featured: false,
    categories: { id: 'cat-3', name: 'Sports Uniform', slug: 'sports-uniform' },
    product_images: [{ id: 'img-6', product_id: 'prod-red-sports', image_url: '/products/red-sports-uniform.jpg', storage_path: null, alt_text: 'Red Sports Uniform', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-14', product_id: 'prod-red-sports', sku: 'SP-RED-28', size: '28', color: 'Red', fabric: null, selling_price: 510, discount_price: null, is_active: true },
      { id: 'v-14b', product_id: 'prod-red-sports', sku: 'SP-RED-32', size: '32', color: 'Red', fabric: null, selling_price: 540, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-black-tracksuit',
    name: 'Classic Black Triple-Stripe Tracksuit',
    slug: 'black-triple-stripe-tracksuit',
    product_code: 'TS-BLK-01',
    category_id: 'cat-4',
    description: 'Full-zipper black winter & PT tracksuit with triple white shoulder and leg stripes.',
    product_type: 'Track Suit',
    brand: 'UniformSetu',
    fabric: 'Super Poly / Micro Fleece',
    is_featured: true,
    categories: { id: 'cat-4', name: 'Track Suit', slug: 'track-suit' },
    product_images: [{ id: 'img-7', product_id: 'prod-black-tracksuit', image_url: '/products/black-tracksuit.jpg', storage_path: null, alt_text: 'Black Tracksuit', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-15', product_id: 'prod-black-tracksuit', sku: 'TS-BLK-30', size: '30', color: 'Black', fabric: null, selling_price: 890, discount_price: null, is_active: true },
      { id: 'v-16', product_id: 'prod-black-tracksuit', sku: 'TS-BLK-34', size: '34', color: 'Black', fabric: null, selling_price: 940, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-yellow-tracksuit',
    name: 'Yellow & Black Raglan School Tracksuit',
    slug: 'yellow-black-raglan-tracksuit',
    product_code: 'TS-YLW-02',
    category_id: 'cat-4',
    description: 'High-visibility yellow & black raglan sleeve tracksuit with piped trouser.',
    product_type: 'Track Suit',
    brand: 'UniformSetu',
    fabric: 'Heavy Super Poly',
    is_featured: false,
    categories: { id: 'cat-4', name: 'Track Suit', slug: 'track-suit' },
    product_images: [{ id: 'img-8', product_id: 'prod-yellow-tracksuit', image_url: '/products/yellow-black-tracksuit.jpg', storage_path: null, alt_text: 'Yellow Black Tracksuit', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-17', product_id: 'prod-yellow-tracksuit', sku: 'TS-YLW-30', size: '30', color: 'Yellow', fabric: null, selling_price: 880, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-grey-yellow-tracksuit',
    name: 'Slate Grey & Yellow Sports Tracksuit',
    slug: 'grey-yellow-sports-tracksuit',
    product_code: 'TS-GRY-03',
    category_id: 'cat-4',
    description: 'Custom-crested slate grey and yellow panel sports tracksuit for school teams.',
    product_type: 'Track Suit',
    brand: 'UniformSetu',
    fabric: 'Micro Peach',
    is_featured: false,
    categories: { id: 'cat-4', name: 'Track Suit', slug: 'track-suit' },
    product_images: [{ id: 'img-9', product_id: 'prod-grey-yellow-tracksuit', image_url: '/products/grey-yellow-tracksuit.jpg', storage_path: null, alt_text: 'Grey Yellow Tracksuit', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-18', product_id: 'prod-grey-yellow-tracksuit', sku: 'TS-GRY-32', size: '32', color: 'Yellow', fabric: null, selling_price: 920, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-navy-red-tracksuit',
    name: 'Navy & Red Cadet Tracksuit',
    slug: 'navy-red-cadet-tracksuit',
    product_code: 'TS-NVY-04',
    category_id: 'cat-4',
    description: 'Glossy navy tracksuit with red & sky-blue side stripes and embroidered school emblem.',
    product_type: 'Track Suit',
    brand: 'UniformSetu',
    fabric: 'Nylon Taffeta',
    is_featured: false,
    categories: { id: 'cat-4', name: 'Track Suit', slug: 'track-suit' },
    product_images: [{ id: 'img-10', product_id: 'prod-navy-red-tracksuit', image_url: '/products/navy-red-tracksuit.jpg', storage_path: null, alt_text: 'Navy Red Tracksuit', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-19', product_id: 'prod-navy-red-tracksuit', sku: 'TS-NVY-32', size: '32', color: 'Navy Blue', fabric: null, selling_price: 950, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-navy-tie',
    name: 'Navy Striped Crested School Tie',
    slug: 'navy-striped-crested-tie',
    product_code: 'TIE-NVY-01',
    category_id: 'cat-5',
    description: 'Woven navy blue tie with red & white diagonal stripes and custom school monogram.',
    product_type: 'School Tie',
    brand: 'UniformSetu',
    fabric: 'Microfiber Jacquard',
    is_featured: false,
    categories: { id: 'cat-5', name: 'School Tie', slug: 'school-tie' },
    product_images: [{ id: 'img-11', product_id: 'prod-navy-tie', image_url: '/products/navy-striped-tie.jpg', storage_path: null, alt_text: 'Navy Striped Tie', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-20', product_id: 'prod-navy-tie', sku: 'TIE-NVY-STD', size: 'Standard', color: 'Navy Blue', fabric: null, selling_price: 120, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-maroon-striped-tie',
    name: 'Maroon Striped Crested School Tie',
    slug: 'maroon-striped-crested-tie',
    product_code: 'TIE-MRN-02',
    category_id: 'cat-5',
    description: 'Maroon woven tie with crisp white stripes and circular institutional crest.',
    product_type: 'School Tie',
    brand: 'UniformSetu',
    fabric: 'Polyester Jacquard',
    is_featured: false,
    categories: { id: 'cat-5', name: 'School Tie', slug: 'school-tie' },
    product_images: [{ id: 'img-12', product_id: 'prod-maroon-striped-tie', image_url: '/products/maroon-striped-tie.jpg', storage_path: null, alt_text: 'Maroon Striped Tie', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-21', product_id: 'prod-maroon-striped-tie', sku: 'TIE-MRN-STD', size: 'Standard', color: 'Maroon', fabric: null, selling_price: 125, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-maroon-velvet-tie',
    name: 'Maroon Crest Embroidered Tie',
    slug: 'maroon-crest-embroidered-tie',
    product_code: 'TIE-MRN-03',
    category_id: 'cat-5',
    description: 'Solid deep maroon school tie with golden-bordered institutional crest embroidery.',
    product_type: 'School Tie',
    brand: 'UniformSetu',
    fabric: 'Matte Twill',
    is_featured: false,
    categories: { id: 'cat-5', name: 'School Tie', slug: 'school-tie' },
    product_images: [{ id: 'img-13', product_id: 'prod-maroon-velvet-tie', image_url: '/products/maroon-velvet-tie.jpg', storage_path: null, alt_text: 'Maroon Velvet Tie', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-22', product_id: 'prod-maroon-velvet-tie', sku: 'TIE-MVL-STD', size: 'Standard', color: 'Maroon', fabric: null, selling_price: 135, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-maroon-crest-long-tie',
    name: 'Maroon Institutional Long School Tie',
    slug: 'maroon-institutional-long-tie',
    product_code: 'TIE-MRN-04',
    category_id: 'cat-5',
    description: 'Classic full-length maroon school tie with golden woven institutional emblem.',
    product_type: 'School Tie',
    brand: 'UniformSetu',
    fabric: 'Woven Twill',
    is_featured: false,
    categories: { id: 'cat-5', name: 'School Tie', slug: 'school-tie' },
    product_images: [{ id: 'img-14b', product_id: 'prod-maroon-crest-long-tie', image_url: '/products/maroon-crest-tie.jpg', storage_path: null, alt_text: 'Maroon Institutional Tie', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-22b', product_id: 'prod-maroon-crest-long-tie', sku: 'TIE-LNG-STD', size: 'Standard', color: 'Maroon', fabric: null, selling_price: 140, discount_price: null, is_active: true },
    ],
  },
  {
    id: 'prod-ties-collection',
    name: 'Custom Woven Striped School Ties (Multi-Color)',
    slug: 'custom-striped-school-ties',
    product_code: 'TIE-MIX-05',
    category_id: 'cat-5',
    description: 'Custom-woven diagonal striped ties in navy, sky blue, grey, maroon, and black.',
    product_type: 'School Tie',
    brand: 'UniformSetu',
    fabric: 'Woven Polyester',
    is_featured: false,
    categories: { id: 'cat-5', name: 'School Tie', slug: 'school-tie' },
    product_images: [{ id: 'img-15', product_id: 'prod-ties-collection', image_url: '/products/striped-ties-collection.jpg', storage_path: null, alt_text: 'Striped Ties Collection', is_primary: true, sort_order: 0, created_at: '' }],
    public_catalog_variants: [
      { id: 'v-23', product_id: 'prod-ties-collection', sku: 'TIE-MIX-STD', size: 'Standard', color: 'Multi', fabric: null, selling_price: 110, discount_price: null, is_active: true },
    ],
  },
];

export function usePublicCatalog() {
  const [products, setProducts] = useState<PublicProduct[]>(CURATED_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(CURATED_CATEGORIES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setCategories(CURATED_CATEGORIES);
      setProducts(CURATED_PRODUCTS);
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function load() {
      setLoading(true);
      const [catRes, prodRes] = await Promise.all([
        supabase
          .from('categories')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('products')
          .select(
            `
            id, name, slug, product_code, category_id, description, product_type, brand, fabric, is_featured,
            categories ( id, name, slug ),
            product_images ( id, product_id, image_url, alt_text, is_primary, sort_order, created_at ),
            public_catalog_variants ( id, product_id, sku, size, color, fabric, selling_price, discount_price, is_active )
          `
          )
          .eq('status', 'active')
          .eq('is_public', true)
          .order('created_at', { ascending: false }),
      ]);

      if (!cancelled) {
        const dbCats = (!catRes.error && catRes.data ? catRes.data : []) as Category[];
        const dbProds = (!prodRes.error && prodRes.data ? prodRes.data : []) as unknown as PublicProduct[];

        // Merge live Supabase products with curated 15-image catalog by product_code
        const seenCodes = new Set(dbProds.map((p) => p.product_code));
        const mergedProducts = [
          ...dbProds,
          ...CURATED_PRODUCTS.filter((cp) => !seenCodes.has(cp.product_code)),
        ];

        setCategories(dbCats.length > 0 ? dbCats : CURATED_CATEGORIES);
        setProducts(mergedProducts);
        setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { products, categories, loading };
}
