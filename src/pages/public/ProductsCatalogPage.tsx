import { useMemo, useState } from 'react';
import { Search, Filter } from 'lucide-react';
import { usePublicCatalog } from '../../hooks/usePublicCatalog';
import { PublicProductCard } from '../../components/PublicProductCard';
import { EnquiryModal } from '../../components/EnquiryModal';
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
  const { products, categories, loading } = usePublicCatalog();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [enquiryProduct, setEnquiryProduct] = useState<PublicProduct | null>(null);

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-[#0F2A4A]">{title}</h1>
        <p className="text-sm text-slate-600 mt-1.5">{subtitle}</p>
      </div>

      {/* Search & Category Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-8 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search uniforms by name, fabric, or category..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2A4A]"
          />
        </div>

        {!defaultCategoryKeyword && (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-4 h-4 text-slate-500 shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full sm:w-56 rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2A4A]"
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

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <PublicProductCard
              key={product.id}
              product={product}
              onEnquire={(p) => setEnquiryProduct(p)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-slate-700 font-semibold">No matching uniforms found.</p>
          <p className="text-sm text-slate-500 mt-1">
            Try clearing your search filter or contact us for custom school uniform manufacturing.
          </p>
        </div>
      )}

      <EnquiryModal
        isOpen={Boolean(enquiryProduct)}
        onClose={() => setEnquiryProduct(null)}
        productName={enquiryProduct?.name}
      />
    </div>
  );
}
