import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Download,
  Upload,
  Eye,
  Edit2,
  Copy,
  Archive,
  Boxes,
  FileDown,
  Shirt,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { exportToCsv, formatCurrency, formatDateTime, getBalanceFromVariant } from '../../lib/utils';
import { useToast } from '../../context/ToastContext';
import type { Category, Product, School } from '../../types/database';

const PAGE_SIZE = 10;

export function ProductsListPage() {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolAssignments, setSchoolAssignments] = useState<{ school_id: string; product_id: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [schoolFilter, setSchoolFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'price' | 'stock'>('updated');
  const [page, setPage] = useState(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [prodRes, catRes, schRes, spaRes] = await Promise.all([
      supabase
        .from('products')
        .select(
          `
          *,
          categories ( id, name, slug ),
          product_images ( id, image_url, is_primary ),
          product_variants ( *, inventory_balances (*) )
        `
        )
        .order('updated_at', { ascending: false }),
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('schools').select('*').eq('is_active', true).order('school_name'),
      supabase.from('school_product_assignments').select('school_id, product_id').eq('is_active', true),
    ]);

    if (prodRes.error) showToast(prodRes.error.message, 'error');
    else setProducts((prodRes.data ?? []) as unknown as Product[]);

    setCategories((catRes.data ?? []) as Category[]);
    setSchools((schRes.data ?? []) as School[]);
    setSchoolAssignments((spaRes.data ?? []) as { school_id: string; product_id: string }[]);
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    loadData();
    const ch = supabase
      .channel('products-list-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, loadData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_balances' }, loadData)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [loadData]);

  const enriched = useMemo(() => {
    return products.map((p) => {
      const variants = p.product_variants ?? [];
      const totalStock = variants.reduce((sum, v) => {
        const bal = getBalanceFromVariant(v.inventory_balances);
        return sum + (bal?.available_stock ?? 0);
      }, 0);
      const minThreshold = variants.reduce((min, v) => Math.min(min, v.minimum_stock_threshold), 10);
      const basePrice = variants[0]?.selling_price ?? 0;
      return { ...p, totalStock, minThreshold, basePrice };
    });
  }, [products]);

  const filtered = useMemo(() => {
    let list = enriched.filter((p) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const matches =
          p.name.toLowerCase().includes(q) ||
          p.product_code.toLowerCase().includes(q) ||
          (p.sku ?? '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (categoryFilter !== 'all' && p.category_id !== categoryFilter) return false;
      if (schoolFilter !== 'all') {
        const assigned = schoolAssignments.some(
          (a) => a.school_id === schoolFilter && a.product_id === p.id
        );
        if (!assigned) return false;
      }
      if (stockFilter === 'in_stock' && p.totalStock <= 0) return false;
      if (stockFilter === 'out_of_stock' && p.totalStock > 0) return false;
      if (stockFilter === 'low_stock' && p.totalStock > p.minThreshold) return false;
      return true;
    });

    if (sortBy === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'price') list = [...list].sort((a, b) => b.basePrice - a.basePrice);
    if (sortBy === 'stock') list = [...list].sort((a, b) => b.totalStock - a.totalStock);

    return list;
  }, [enriched, search, categoryFilter, schoolFilter, stockFilter, sortBy, schoolAssignments]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleArchive = async (p: Product) => {
    if (!window.confirm(`Archive "${p.name}"? It will be hidden from the public website.`)) return;
    const { error } = await supabase
      .from('products')
      .update({ status: p.status === 'archived' ? 'active' : 'archived', is_public: p.status === 'archived' })
      .eq('id', p.id);
    if (error) showToast(error.message, 'error');
    else {
      showToast(`Product ${p.status === 'archived' ? 'restored' : 'archived'}`, 'success');
      loadData();
    }
  };

  const handleDuplicate = async (p: Product) => {
    const newCode = `${p.product_code}-COPY-${Math.floor(100 + Math.random() * 900)}`;
    const variantsPayload = (p.product_variants ?? []).map((v) => ({
      sku: `${v.sku}-C${Math.floor(10 + Math.random() * 89)}`,
      size: v.size,
      color: v.color,
      fabric: v.fabric,
      purchase_price: v.purchase_price,
      selling_price: v.selling_price,
      discount_price: v.discount_price,
      minimum_stock_threshold: v.minimum_stock_threshold,
      opening_stock: 0,
      is_active: true,
    }));

    const { error } = await supabase.rpc('rpc_create_product_with_variants', {
      p_product: {
        name: `${p.name} (Copy)`,
        product_code: newCode,
        category_id: p.category_id,
        description: p.description,
        product_type: p.product_type,
        brand: p.brand,
        fabric: p.fabric,
        gst_percentage: p.gst_percentage,
        status: 'inactive',
        is_featured: false,
        is_public: false,
      },
      p_variants: variantsPayload,
      p_images: [],
    });

    if (error) showToast(error.message, 'error');
    else {
      showToast('Product duplicated (0 opening stock)', 'success');
      loadData();
    }
  };

  const handleExportCsv = () => {
    const rows = filtered.flatMap((p) =>
      (p.product_variants ?? []).map((v) => {
        const bal = getBalanceFromVariant(v.inventory_balances);
        return {
          ProductName: p.name,
          ProductCode: p.product_code,
          Category: p.categories?.name ?? '',
          VariantSKU: v.sku,
          Size: v.size,
          Color: v.color,
          Fabric: v.fabric ?? p.fabric ?? '',
          PurchasePrice: v.purchase_price,
          SellingPrice: v.selling_price,
          AvailableStock: bal?.available_stock ?? 0,
          Status: p.status,
        };
      })
    );
    exportToCsv(`uniformsetu-products-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    showToast('Exported products to CSV', 'success');
  };

  const handleDownloadSampleCsv = () => {
    exportToCsv('uniformsetu-sample-import.csv', [
      {
        name: 'Pink School Polo T-Shirt',
        product_code: 'PT-PNK-01',
        category_slug: 'polo-t-shirts',
        fabric: '100% Combed Cotton Pique',
        size: '28',
        color: 'Pink',
        sku: 'PT-PNK-28',
        purchase_price: 180,
        selling_price: 250,
        opening_stock: 20,
        minimum_stock_threshold: 10,
      },
      {
        name: 'Pink School Polo T-Shirt',
        product_code: 'PT-PNK-01',
        category_slug: 'polo-t-shirts',
        fabric: '100% Combed Cotton Pique',
        size: '30',
        color: 'Pink',
        sku: 'PT-PNK-30',
        purchase_price: 180,
        selling_price: 250,
        opening_stock: 30,
        minimum_stock_threshold: 10,
      },
    ]);
  };

  const handleBulkImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      showToast('CSV file is empty or missing rows', 'error');
      return;
    }

    const headers = lines[0].split(',').map((h) => h.replace(/"/g, '').trim());
    const required = ['name', 'product_code', 'size', 'color', 'sku', 'selling_price'];
    for (const req of required) {
      if (!headers.includes(req)) {
        showToast(`CSV missing required column: ${req}`, 'error');
        return;
      }
    }

    // Group rows by product_code
    const grouped = new Map<string, any[]>();
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => (row[h] = cols[idx] ?? ''));
      if (!row.product_code || !row.sku) continue;
      const arr = grouped.get(row.product_code) ?? [];
      arr.push(row);
      grouped.set(row.product_code, arr);
    }

    let importedCount = 0;
    for (const [code, rows] of grouped.entries()) {
      const first = rows[0];
      const cat = categories.find((c) => c.slug === first.category_slug);
      const { error } = await supabase.rpc('rpc_create_product_with_variants', {
        p_product: {
          name: first.name,
          product_code: code,
          category_id: cat?.id ?? null,
          fabric: first.fabric || null,
          status: 'active',
          is_public: true,
        },
        p_variants: rows.map((r) => ({
          sku: r.sku,
          size: r.size,
          color: r.color,
          fabric: r.fabric || first.fabric || null,
          purchase_price: Number(r.purchase_price || 0),
          selling_price: Number(r.selling_price || 0),
          opening_stock: Number(r.opening_stock || 0),
          minimum_stock_threshold: Number(r.minimum_stock_threshold || 10),
        })),
        p_images: [],
      });
      if (error) {
        showToast(`Import error for ${code}: ${error.message}`, 'error');
      } else {
        importedCount += 1;
      }
    }
    showToast(`Imported ${importedCount} product(s) successfully`, 'success');
    if (fileInputRef.current) fileInputRef.current.value = '';
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2A4A]">Product Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage uniforms, variants, pricing, images, and bulk CSV imports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <FileDown className="w-4 h-4" /> Sample CSV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleBulkImportCsv}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="w-4 h-4" /> Bulk Import CSV
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <Link
            to="/admin/products/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163a66]"
          >
            <Plus className="w-4 h-4" /> Add Product
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or code..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={schoolFilter}
          onChange={(e) => {
            setSchoolFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
        >
          <option value="all">All Schools</option>
          {schools.map((s) => (
            <option key={s.id} value={s.id}>
              {s.school_name}
            </option>
          ))}
        </select>

        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as any)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
        >
          <option value="all">All Stock Levels</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
        >
          <option value="updated">Sort: Last Updated</option>
          <option value="name">Sort: Name (A-Z)</option>
          <option value="price">Sort: Price (High-Low)</option>
          <option value="stock">Sort: Stock (High-Low)</option>
        </select>
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[900px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Variants</th>
              <th className="px-4 py-3">Total Stock</th>
              <th className="px-4 py-3">Selling Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Updated</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                  Loading products...
                </td>
              </tr>
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                  No products match your filters.
                </td>
              </tr>
            ) : (
              paginated.map((p) => {
                const img = p.product_images?.find((i) => i.is_primary) ?? p.product_images?.[0];
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                          {img ? (
                            <img src={img.image_url} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <Shirt className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                        <div>
                          <Link to={`/admin/products/${p.id}`} className="font-semibold text-slate-900 hover:text-[#0F2A4A]">
                            {p.name}
                          </Link>
                          {p.is_featured && (
                            <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                              Featured
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-600">{p.product_code}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{p.categories?.name || '—'}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {p.product_variants?.length ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          p.totalStock <= 0
                            ? 'bg-red-50 text-red-700'
                            : p.totalStock <= p.minThreshold
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {p.totalStock} units
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-900">
                      {formatCurrency(p.basePrice)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          p.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : p.status === 'archived'
                            ? 'bg-slate-200 text-slate-600'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-500">
                      {formatDateTime(p.updated_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/admin/products/${p.id}`}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link
                          to={`/admin/products/${p.id}/edit`}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Link>
                        <Link
                          to={`/admin/inventory?product=${p.id}`}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                          title="Manage Stock"
                        >
                          <Boxes className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(p)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                          title="Duplicate Product"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleArchive(p)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          title="Archive / Restore"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
