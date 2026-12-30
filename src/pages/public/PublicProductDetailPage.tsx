import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MessageSquare, ShieldCheck, Shirt } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { PublicProduct } from '../../types/database';
import { EnquiryModal } from '../../components/EnquiryModal';

export function PublicProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<PublicProduct | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEnquiry, setShowEnquiry] = useState(false);

  useEffect(() => {
    if (!id) return;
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
        const prod = data as unknown as PublicProduct | null;
        setProduct(prod);
        const imgs = prod?.product_images ?? [];
        const primary = imgs.find((i) => i.is_primary) ?? imgs[0];
        setActiveImage(primary?.image_url ?? null);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="h-96 rounded-3xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Product Not Found</h1>
        <p className="text-slate-600 mt-2">This uniform may have been archived or moved.</p>
        <Link to="/products" className="inline-block mt-6 px-5 py-2.5 rounded-xl bg-[#0F2A4A] text-white text-sm font-semibold">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const images = product.product_images ?? [];
  const variants = product.public_catalog_variants ?? [];
  const sizes = Array.from(new Set(variants.map((v) => v.size)));
  const colors = Array.from(new Set(variants.map((v) => v.color)));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Link to="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F2A4A] mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Products
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Gallery */}
        <div>
          <div className="aspect-square rounded-2xl bg-slate-100 overflow-hidden border border-slate-200">
            {activeImage ? (
              <img src={activeImage} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                <Shirt className="w-16 h-16 mb-2" />
                <span className="text-sm">No image uploaded</span>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(img.image_url)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    activeImage === img.image_url ? 'border-[#0F2A4A]' : 'border-slate-200'
                  }`}
                >
                  <img src={img.image_url} alt={img.alt_text || product.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 uppercase tracking-wider">
            <span>{product.categories?.name || product.product_type}</span>
            <span>•</span>
            <span>Code: {product.product_code}</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#0F2A4A] mt-2">{product.name}</h1>
          <p className="text-slate-600 mt-4 leading-relaxed">
            {product.description || 'Crafted with breathable, colorfast fabric tailored for daily school wear.'}
          </p>

          <div className="mt-6 space-y-4 border-t border-slate-100 pt-6 text-sm">
            {product.fabric && (
              <div>
                <span className="font-semibold text-slate-700">Fabric: </span>
                <span className="text-slate-600">{product.fabric}</span>
              </div>
            )}

            <div>
              <span className="block font-semibold text-slate-700 mb-2">Available Sizes</span>
              <div className="flex flex-wrap gap-2">
                {sizes.length > 0 ? (
                  sizes.map((s) => (
                    <span key={s} className="px-3 py-1 rounded-lg bg-slate-100 text-slate-800 font-medium text-xs">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-500 text-xs">Custom sizes available on order</span>
                )}
              </div>
            </div>

            <div>
              <span className="block font-semibold text-slate-700 mb-2">Available Colors</span>
              <div className="flex flex-wrap gap-2">
                {colors.length > 0 ? (
                  colors.map((c) => (
                    <span key={c} className="px-3 py-1 rounded-lg border border-slate-200 text-slate-800 font-medium text-xs">
                      {c}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-500 text-xs">School-specific colors available</span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => setShowEnquiry(true)}
              className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0F2A4A] text-white font-semibold hover:bg-[#163a66] transition cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              Enquire for School / Bulk Order
            </button>
          </div>

          <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Custom school logo embroidery & institutional pricing available.</span>
          </div>
        </div>
      </div>

      <EnquiryModal
        isOpen={showEnquiry}
        onClose={() => setShowEnquiry(false)}
        productName={product.name}
      />
    </div>
  );
}
