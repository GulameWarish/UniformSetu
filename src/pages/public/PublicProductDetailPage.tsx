import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MessageSquare, ShoppingBag, Check } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { CURATED_PRODUCTS } from '../../hooks/usePublicCatalog';
import type { PublicProduct } from '../../types/database';
import { formatCurrency } from '../../lib/utils';
import { EnquiryModal } from '../../components/EnquiryModal';
import { useEnquiryBag } from '../../context/EnquiryBagContext';
import { useToast } from '../../context/ToastContext';

export function PublicProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { addItem, setIsOpen: openBag } = useEnquiryBag();
  const { showToast } = useToast();

  const [product, setProduct] = useState<PublicProduct | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [qty, setQty] = useState(25);
  const [loading, setLoading] = useState(true);
  const [showEnquiry, setShowEnquiry] = useState(false);

  useEffect(() => {
    if (!id) return;

    const curatedMatch = CURATED_PRODUCTS.find((p) => p.id === id || p.slug === id);
    if (!isSupabaseConfigured || curatedMatch) {
      if (curatedMatch) {
        setProduct(curatedMatch);
        setActiveImage(curatedMatch.product_images?.[0]?.image_url ?? null);
        setSelectedSize(curatedMatch.public_catalog_variants?.[0]?.size ?? 'Standard');
        setSelectedColor(curatedMatch.public_catalog_variants?.[0]?.color ?? 'Standard');
        setLoading(false);
        if (!isSupabaseConfigured) return;
      }
    }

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
      .eq('id', id)
      .eq('status', 'active')
      .eq('is_public', true)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          const prod = data as unknown as PublicProduct;
          setProduct(prod);
          const imgs = prod.product_images ?? [];
          const primary = imgs.find((i) => i.is_primary) ?? imgs[0];
          setActiveImage(primary?.image_url ?? null);
          setSelectedSize(prod.public_catalog_variants?.[0]?.size ?? 'Standard');
          setSelectedColor(prod.public_catalog_variants?.[0]?.color ?? 'Standard');
        }
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <div className="pt-28 max-w-6xl mx-auto px-4 py-16">
        <div className="h-96 rounded-3xl bg-white/5 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pt-32 max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-white">Product Not Found</h1>
        <Link to="/products" className="inline-block mt-6 px-6 py-3 rounded-full bg-amber-400 text-black text-xs font-semibold">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const images = product.product_images ?? [];
  const variants = product.public_catalog_variants ?? [];
  const sizes = Array.from(new Set(variants.map((v) => v.size)));
  const colors = Array.from(new Set(variants.map((v) => v.color)));
  const activeVar = variants.find((v) => v.size === selectedSize && v.color === selectedColor) ?? variants[0];

  return (
    <div className="pt-28 pb-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      <Link to="/products" className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-300 hover:text-amber-300 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Collections
      </Link>

      <div className="rounded-3xl overflow-hidden border border-white/15 grid grid-cols-1 lg:grid-cols-12 bg-[#14070c] shadow-2xl">
        {/* Left: Studio Image */}
        <div className="lg:col-span-6 p-6">
          <div className="aspect-[4/5] rounded-2xl bg-black/40 overflow-hidden border border-white/10">
            {activeImage && (
              <img src={activeImage} alt={product.name} className="w-full h-full object-cover" />
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto">
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(img.image_url)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    activeImage === img.image_url ? 'border-amber-400' : 'border-white/15'
                  }`}
                >
                  <img src={img.image_url} alt={product.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Warm Cream Panel */}
        <div className="lg:col-span-6 bg-[#FAF6F0] text-[#1c1316] p-6 sm:p-10 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] text-rose-800 font-bold">
              <span>{product.categories?.name || product.product_type}</span>
              <span className="font-mono text-stone-500">{product.product_code}</span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1a0910]">
              {product.name}
            </h1>

            {activeVar?.selling_price ? (
              <p className="text-xl font-bold text-[#2A0813]">{formatCurrency(activeVar.selling_price)}</p>
            ) : null}

            <p className="text-sm text-stone-700 leading-relaxed">{product.description}</p>

            {colors.length > 0 && (
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Colors</span>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer inline-flex items-center gap-1 ${
                        selectedColor === c ? 'bg-[#2A0813] text-white border-[#2A0813]' : 'bg-white text-stone-700 border-stone-300'
                      }`}
                    >
                      {selectedColor === c && <Check className="w-3 h-3" />} {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sizes.length > 0 && (
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Sizes</span>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSize(s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        selectedSize === s ? 'bg-[#2A0813] text-white border-[#2A0813]' : 'bg-white text-stone-700 border-stone-300'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-stone-200 text-xs">
              <div>
                <span className="text-stone-500 block">Fabric</span>
                <span className="font-semibold">{product.fabric || 'School-Grade Cotton Blend'}</span>
              </div>
              <div>
                <span className="text-stone-500 block">Quantity</span>
                <input
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                  className="mt-1 w-24 rounded-lg border border-stone-300 bg-white px-2.5 py-1 font-semibold"
                />
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                addItem({
                  product,
                  size: selectedSize || sizes[0] || 'Standard',
                  color: selectedColor || colors[0] || 'Standard',
                  quantity: qty,
                });
                showToast(`${product.name} added to Enquiry Bag`, 'success');
                openBag(true);
              }}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#2A0813] text-white text-xs font-semibold cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" /> Add to Enquiry
            </button>
            <button
              type="button"
              onClick={() => setShowEnquiry(true)}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 text-white text-xs font-semibold cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" /> Request Bulk Quote
            </button>
          </div>
        </div>
      </div>

      <EnquiryModal isOpen={showEnquiry} onClose={() => setShowEnquiry(false)} productName={product.name} />
    </div>
  );
}
