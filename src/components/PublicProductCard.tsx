import { Link } from 'react-router-dom';
import { MessageSquare, Shirt } from 'lucide-react';
import type { PublicProduct } from '../types/database';

interface PublicProductCardProps {
  product: PublicProduct;
  onEnquire: (product: PublicProduct) => void;
}

export function PublicProductCard({ product, onEnquire }: PublicProductCardProps) {
  const images = product.product_images ?? [];
  const primaryImage = images.find((img) => img.is_primary) ?? images[0];
  const variants = product.public_catalog_variants ?? [];
  const sizes = Array.from(new Set(variants.map((v) => v.size)));
  const colors = Array.from(new Set(variants.map((v) => v.color)));

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col">
      <Link to={`/products/${product.id}`} className="block relative aspect-[4/3] bg-slate-100 overflow-hidden">
        {primaryImage ? (
          <img
            src={primaryImage.image_url}
            alt={primaryImage.alt_text || product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
            <Shirt className="w-12 h-12 mb-2 stroke-1.5" />
            <span className="text-xs font-medium">UniformSetu Quality</span>
          </div>
        )}
        {product.categories?.name && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur text-[11px] font-semibold text-[#0F2A4A] shadow-xs">
            {product.categories.name}
          </span>
        )}
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <Link to={`/products/${product.id}`}>
          <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0F2A4A] line-clamp-1">
            {product.name}
          </h3>
        </Link>

        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 flex-1">
          {product.description || 'Premium, durable school uniform tailored for all-day comfort.'}
        </p>

        <div className="mt-4 space-y-2 text-xs">
          {sizes.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-slate-500">Sizes:</span>
              {sizes.slice(0, 5).map((sz) => (
                <span key={sz} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                  {sz}
                </span>
              ))}
              {sizes.length > 5 && <span className="text-slate-400">+{sizes.length - 5}</span>}
            </div>
          )}

          {colors.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-slate-500">Colors:</span>
              <span className="text-slate-700">{colors.join(', ')}</span>
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
          <Link
            to={`/products/${product.id}`}
            className="flex-1 text-center py-2 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            View Details
          </Link>
          <button
            type="button"
            onClick={() => onEnquire(product)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163a66] transition cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Enquire
          </button>
        </div>
      </div>
    </div>
  );
}
