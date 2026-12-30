import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { usePublicCatalog } from '../../hooks/usePublicCatalog';
import { ProductDetailPanel } from '../../components/public/ProductDetailPanel';
import { EnquiryModal } from '../../components/EnquiryModal';
import { formatCurrency } from '../../lib/utils';
import type { PublicProduct } from '../../types/database';

interface ProductsCatalogPageProps {
  title: string;
  subtitle: string;
  defaultCategoryKeyword?: string;
}

export function ProductsCatalogPage({
  title,
  subtitle,
  defaultCategoryKeyword,
}: ProductsCatalogPageProps) {
  const [searchParams] = useSearchParams();
  const { products, categories, loading } = usePublicCatalog();
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [detailProduct, setDetailProduct] = useState<PublicProduct | null>(null);
  const [quoteProduct, setQuoteProduct] = useState<PublicProduct | null>(null);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) setSearch(q);
  }, [searchParams]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catName = p.categories?.name?.toLowerCase() ?? '';
      const catSlug = p.categories?.slug?.toLowerCase() ?? '';
      const pType = p.product_type?.toLowerCase() ?? '';
      const pName = p.name.toLowerCase();

      if (defaultCategoryKeyword) {
        const kw = defaultCategoryKeyword.toLowerCase();
        const matchesRoute =
          catName.includes(kw) ||
          catSlug.includes(kw) ||
          pType.includes(kw) ||
          pName.includes(kw);
        if (!matchesRoute) return false;
      }

      if (selectedCategory !== 'all' && p.category_id !== selectedCategory) {
        return false;
      }

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesSearch =
          pName.includes(q) ||
          (p.description ?? '').toLowerCase().includes(q) ||
          catName.includes(q) ||
          (p.fabric ?? '').toLowerCase().includes(q);
        if (!matchesSearch) return false;
      }

      return true;
    });
  }, [products, defaultCategoryKeyword, selectedCategory, search]);

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-10">
        <span className="text-xs uppercase tracking-[0.28em] text-amber-300 font-semibold">
          UniformSetu Collection
        </span>
        <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-white mt-2">{title}</h1>
        <p className="text-sm text-stone-300 mt-2 max-w-2xl">{subtitle}</p>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 mb-10 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search uniforms, fabrics, or colors..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        {!defaultCategoryKeyword && (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <SlidersHorizontal className="w-4 h-4 text-amber-300 shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full sm:w-56 rounded-xl bg-black/60 border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading && products.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-96 rounded-2xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product, idx) => {
            const img = product.product_images?.find((i) => i.is_primary) ?? product.product_images?.[0];
            const variants = product.public_catalog_variants ?? [];
            const prices = variants.map((v) => v.selling_price).filter((n) => n > 0);
            const minPrice = prices.length > 0 ? Math.min(...prices) : null;
            return (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                onClick={() => setDetailProduct(product)}
                className="group cursor-pointer rounded-2xl overflow-hidden bg-[#15080e] border border-white/10 hover:border-amber-400/50 transition-all flex flex-col"
              >
                <div className="relative aspect-[3/4] overflow-hidden bg-black/40">
                  {img && (
                    <img
                      src={img.image_url}
                      alt={product.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur text-[10px] uppercase tracking-wider text-amber-300 font-semibold border border-white/10">
                    {product.categories?.name || product.product_type}
                  </span>
                  <span className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-white group-hover:bg-amber-400 group-hover:text-black transition">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-editorial text-xl font-semibold text-white group-hover:text-amber-300 transition">
                      {product.name}
                    </h3>
                    <p className="text-xs text-stone-400 mt-1 line-clamp-2">{product.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-300">
                      {minPrice ? `From ${formatCurrency(minPrice)}` : 'Institutional Quote'}
                    </span>
                    <span className="text-stone-400">{variants.length} variant(s)</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center">
          <p className="text-white font-semibold">No matching uniforms found.</p>
          <p className="text-xs text-stone-400 mt-1">
            Try clearing your search filter or request a custom institutional uniform quote.
          </p>
        </div>
      )}

      <ProductDetailPanel
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        onRequestQuote={(p) => setQuoteProduct(p)}
      />

      <EnquiryModal
        isOpen={Boolean(quoteProduct)}
        onClose={() => setQuoteProduct(null)}
        productName={quoteProduct?.name}
      />
    </div>
  );
}
