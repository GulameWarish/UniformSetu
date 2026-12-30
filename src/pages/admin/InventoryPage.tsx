import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownCircle, ArrowUpCircle, AlertTriangle, Search, RefreshCw, X, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { getBalanceFromVariant } from '../../lib/utils';
import { useToast } from '../../context/ToastContext';
import type { School, StockTransactionType } from '../../types/database';

interface VariantRow {
  id: string;
  product_id: string;
  sku: string;
  size: string;
  color: string;
  minimum_stock_threshold: number;
  products: { name: string; product_code: string };
  inventory_balances: any;
}

export function InventoryPage() {
  const [searchParams] = useSearchParams();
  const productFilterId = searchParams.get('product');
  const { showToast } = useToast();

  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Stock Transaction Modal
  const [activeVariant, setActiveVariant] = useState<VariantRow | null>(null);
  const [txType, setTxType] = useState<StockTransactionType>('STOCK_RECEIVED');
  const [quantity, setQuantity] = useState<number>(10);
  const [referenceNumber, setReferenceNumber] = useState('');
  const [schoolId, setSchoolId] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('product_variants')
      .select('id, product_id, sku, size, color, minimum_stock_threshold, products!inner(name, product_code, status), inventory_balances(*)')
      .neq('products.status', 'archived')
      .order('sku');

    if (productFilterId) {
      query = query.eq('product_id', productFilterId);
    }

    const [varRes, schRes] = await Promise.all([
      query,
      supabase.from('schools').select('*').eq('is_active', true).order('school_name'),
    ]);

    if (varRes.error) showToast(varRes.error.message, 'error');
    else setVariants((varRes.data ?? []) as unknown as VariantRow[]);
    setSchools((schRes.data ?? []) as School[]);
    setLoading(false);
  }, [productFilterId, showToast]);

  useEffect(() => {
    loadInventory();
    const ch = supabase
      .channel('inventory-page-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_balances' }, loadInventory)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_movements' }, loadInventory)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [loadInventory]);

  const filtered = useMemo(() => {
    return variants.filter((v) => {
      const bal = getBalanceFromVariant(v.inventory_balances);
      const avail = bal?.available_stock ?? 0;
      if (lowStockOnly && avail > v.minimum_stock_threshold) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          v.sku.toLowerCase().includes(q) ||
          v.products.name.toLowerCase().includes(q) ||
          v.size.toLowerCase().includes(q) ||
          v.color.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [variants, search, lowStockOnly]);

  const totals = useMemo(() => {
    return variants.reduce(
      (acc, v) => {
        const bal = getBalanceFromVariant(v.inventory_balances);
        acc.physical += bal?.physical_stock ?? 0;
        acc.available += bal?.available_stock ?? 0;
        acc.reserved += bal?.reserved_stock ?? 0;
        acc.issued += bal?.issued_stock ?? 0;
        acc.returned += bal?.returned_stock ?? 0;
        acc.damaged += bal?.damaged_stock ?? 0;
        return acc;
      },
      { physical: 0, available: 0, reserved: 0, issued: 0, returned: 0, damaged: 0 }
    );
  }, [variants]);

  const openModal = (v: VariantRow, defaultType: StockTransactionType) => {
    setActiveVariant(v);
    setTxType(defaultType);
    setQuantity(1);
    setReferenceNumber(`TX-${Date.now().toString().slice(-6)}`);
    setSchoolId('');
    setReason('');
    setNotes('');
  };

  const handleTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVariant) return;
    setSubmitting(true);

    const idempotencyKey = `${activeVariant.id}-${txType}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const { data, error } = await supabase.rpc('rpc_record_stock_movement', {
      p_variant_id: activeVariant.id,
      p_transaction_type: txType,
      p_quantity: Number(quantity),
      p_reference_number: referenceNumber.trim() || null,
      p_idempotency_key: idempotencyKey,
      p_school_id: schoolId || null,
      p_reason: reason.trim() || null,
      p_notes: notes.trim() || null,
    });

    setSubmitting(false);
    if (error) {
      showToast(error.message, 'error');
      return;
    }

    const res = data as { status?: string; new_available?: number };
    showToast(
      `Stock updated! New available quantity: ${res.new_available ?? 'updated'}`,
      'success'
    );
    setActiveVariant(null);
    loadInventory();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2A4A]">Central Warehouse Inventory</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Single-location atomic ledger. All stock updates create permanent audit records.
          </p>
        </div>
        <button
          type="button"
          onClick={loadInventory}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Warehouse Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Physical Stock', val: totals.physical, color: 'text-[#0F2A4A]' },
          { label: 'Available', val: totals.available, color: 'text-emerald-700' },
          { label: 'Reserved', val: totals.reserved, color: 'text-indigo-700' },
          { label: 'Issued / Sold', val: totals.issued, color: 'text-slate-800' },
          { label: 'Returned', val: totals.returned, color: 'text-sky-700' },
          { label: 'Damaged', val: totals.damaged, color: 'text-red-700' },
        ].map((item) => (
          <div key={item.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">{item.label}</p>
            <p className={`text-xl font-extrabold mt-1 ${item.color}`}>{item.val}</p>
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by SKU, product name, size, or color..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
            className="rounded"
          />
          Show Low-Stock Alerts Only
        </label>
      </div>

      {/* Variant Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[950px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Size / Color</th>
              <th className="px-4 py-3">Available</th>
              <th className="px-4 py-3">Reserved</th>
              <th className="px-4 py-3">Physical</th>
              <th className="px-4 py-3">Issued</th>
              <th className="px-4 py-3">Returned</th>
              <th className="px-4 py-3">Damaged</th>
              <th className="px-4 py-3 text-right">Stock Operations</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-slate-400">
                  Loading warehouse balances...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-slate-400">
                  No variants found.
                </td>
              </tr>
            ) : (
              filtered.map((v) => {
                const bal = getBalanceFromVariant(v.inventory_balances);
                const avail = bal?.available_stock ?? 0;
                const isLow = avail <= v.minimum_stock_threshold;
                return (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-semibold text-slate-800">{v.sku}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{v.products.name}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold mr-1">{v.size}</span>
                      <span className="text-slate-600">{v.color}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold ${
                          avail <= 0
                            ? 'bg-red-50 text-red-700'
                            : isLow
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {isLow && <AlertTriangle className="w-3 h-3" />}
                        {avail}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-indigo-700 font-medium">{bal?.reserved_stock ?? 0}</td>
                    <td className="px-4 py-3 font-medium">{bal?.physical_stock ?? 0}</td>
                    <td className="px-4 py-3">{bal?.issued_stock ?? 0}</td>
                    <td className="px-4 py-3 text-sky-700">{bal?.returned_stock ?? 0}</td>
                    <td className="px-4 py-3 text-red-600">{bal?.damaged_stock ?? 0}</td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openModal(v, 'STOCK_RECEIVED')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold cursor-pointer"
                      >
                        <ArrowDownCircle className="w-3.5 h-3.5" /> In / Return
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal(v, 'STOCK_ISSUED')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold cursor-pointer"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5" /> Issue / Damage
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Stock Transaction Modal */}
      {activeVariant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-[#0F2A4A]">Record Stock Transaction</h2>
                <p className="text-xs text-slate-500">
                  {activeVariant.products.name} • {activeVariant.sku} ({activeVariant.size} / {activeVariant.color})
                </p>
              </div>
              <button type="button" onClick={() => setActiveVariant(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTransaction} className="mt-4 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Transaction Type *</label>
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value as StockTransactionType)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="OPENING_STOCK">Opening Stock (+)</option>
                  <option value="STOCK_RECEIVED">Stock Received (+)</option>
                  <option value="STOCK_RETURNED">Stock Returned (+)</option>
                  <option value="STOCK_ISSUED">Stock Issued / Sold (-)</option>
                  <option value="DAMAGED_STOCK">Damaged Stock (-)</option>
                  <option value="STOCK_ADJUSTMENT">Stock Adjustment (+/-)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Quantity * {txType === 'STOCK_ADJUSTMENT' && '(use - for reduction)'}
                  </label>
                  <input
                    type="number"
                    required
                    min={txType === 'STOCK_ADJUSTMENT' ? undefined : 1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Reference Number</label>
                  <input
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Related School (Optional)</label>
                <select
                  value={schoolId}
                  onChange={(e) => setSchoolId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">Central Warehouse / General</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.school_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Reason *</label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Supplier delivery, School dispatch, Quality check damage"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0F2A4A] text-white font-semibold hover:bg-[#163a66] disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Commit Atomic Transaction
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
