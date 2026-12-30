import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Edit2, Boxes, Shirt } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatCurrency, formatDateTime, getBalanceFromVariant } from '../../lib/utils';
import type { Product, SchoolProductAssignment, StockMovement } from '../../types/database';

export function AdminProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [assignments, setAssignments] = useState<SchoolProductAssignment[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      supabase
        .from('products')
        .select('*, categories(*), product_images(*), product_variants(*, inventory_balances(*))')
        .eq('id', id)
        .single(),
      supabase
        .from('school_product_assignments')
        .select('*, schools(school_name, school_code)')
        .eq('product_id', id),
      supabase
        .from('stock_movements')
        .select('*, product_variants(sku, size, color), schools(school_name)')
        .eq('product_id', id)
        .order('created_at', { ascending: false })
        .limit(20),
    ]).then(([prodRes, spaRes, movRes]) => {
      setProduct(prodRes.data as unknown as Product | null);
      setAssignments((spaRes.data ?? []) as unknown as SchoolProductAssignment[]);
      setMovements((movRes.data ?? []) as unknown as StockMovement[]);
      setLoading(false);
    });
  }, [id]);

  if (loading) return <div className="p-8 text-center text-slate-500">Loading product details...</div>;
  if (!product) return <div className="p-8 text-center text-slate-500">Product not found.</div>;

  const images = product.product_images ?? [];
  const variants = product.product_variants ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/admin/products" className="p-2 rounded-xl bg-white border border-slate-200">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F2A4A]">{product.name}</h1>
            <p className="text-xs text-slate-500">
              Code: {product.product_code} • {product.categories?.name || 'Uncategorized'} • Fabric: {product.fabric || 'N/A'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            to={`/admin/inventory?product=${product.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <Boxes className="w-4 h-4" /> Manage Stock
          </Link>
          <Link
            to={`/admin/products/${product.id}/edit`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2A4A] text-white text-xs font-semibold"
          >
            <Edit2 className="w-4 h-4" /> Edit Product
          </Link>
        </div>
      </div>

      {/* Images & Description */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="flex gap-2 overflow-x-auto">
          {images.length > 0 ? (
            images.map((img) => (
              <img
                key={img.id}
                src={img.image_url}
                alt={product.name}
                className="w-32 h-32 rounded-xl object-cover border border-slate-200 shrink-0"
              />
            ))
          ) : (
            <div className="w-32 h-32 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
              <Shirt className="w-8 h-8" />
            </div>
          )}
        </div>
        <div className="md:col-span-2 text-sm text-slate-700 space-y-2">
          <p>{product.description || 'No description provided.'}</p>
          <p className="text-xs text-slate-500">
            GST: {product.gst_percentage}% • Brand: {product.brand} • Status: <strong className="capitalize">{product.status}</strong>
          </p>
        </div>
      </div>

      {/* Variant Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-[#0F2A4A]">Variant-Wise Warehouse Inventory</h2>
        </div>
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Size</th>
              <th className="px-4 py-3">Color</th>
              <th className="px-4 py-3">Purchase</th>
              <th className="px-4 py-3">Selling</th>
              <th className="px-4 py-3">Available</th>
              <th className="px-4 py-3">Reserved</th>
              <th className="px-4 py-3">Issued</th>
              <th className="px-4 py-3">Damaged</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {variants.map((v) => {
              const bal = getBalanceFromVariant(v.inventory_balances);
              return (
                <tr key={v.id}>
                  <td className="px-4 py-3 font-mono font-semibold">{v.sku}</td>
                  <td className="px-4 py-3">{v.size}</td>
                  <td className="px-4 py-3">{v.color}</td>
                  <td className="px-4 py-3">{formatCurrency(v.purchase_price)}</td>
                  <td className="px-4 py-3 font-semibold">{formatCurrency(v.selling_price)}</td>
                  <td className="px-4 py-3 font-bold text-emerald-700">{bal?.available_stock ?? 0}</td>
                  <td className="px-4 py-3 text-indigo-700">{bal?.reserved_stock ?? 0}</td>
                  <td className="px-4 py-3 text-slate-700">{bal?.issued_stock ?? 0}</td>
                  <td className="px-4 py-3 text-red-600">{bal?.damaged_stock ?? 0}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* School Assignments & Recent Movements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-[#0F2A4A] mb-3">Assigned Schools</h2>
          {assignments.length === 0 ? (
            <p className="text-xs text-slate-400">Not assigned to any school yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {assignments.map((a) => (
                <div key={a.id} className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="font-semibold text-slate-800">{a.schools?.school_name}</span>
                  <span className="text-slate-600">
                    School Price: {a.school_price ? formatCurrency(a.school_price) : 'Default'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-[#0F2A4A] mb-3">Recent Stock Movements</h2>
          {movements.length === 0 ? (
            <p className="text-xs text-slate-400">No stock movements recorded yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {movements.map((m) => (
                <div key={m.id} className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-semibold text-slate-800">
                      {m.product_variants?.sku} • {m.transaction_type.replace(/_/g, ' ')}
                    </p>
                    <p className="text-[11px] text-slate-400">{formatDateTime(m.created_at)}</p>
                  </div>
                  <span className="font-bold text-[#0F2A4A]">{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
