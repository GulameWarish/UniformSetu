import { useCallback, useEffect, useState } from 'react';
import { Plus, Truck, Lock, XCircle, X, Loader2, Edit2, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import { useToast } from '../../context/ToastContext';
import type { Customer, Order, OrderStatus, PaymentStatus, ProductVariant, School } from '../../types/database';

interface VariantOption extends ProductVariant {
  products: { name: string };
}

export function OrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [variants, setVariants] = useState<VariantOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  const [schoolInput, setSchoolInput] = useState('');
  const [customerInput, setCustomerInput] = useState('');
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('Pending');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Unpaid');
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<{ variant_id: string; qty: number; unit_price: number }[]>([
    { variant_id: '', qty: 1, unit_price: 0 },
  ]);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [ordRes, schRes, custRes, varRes] = await Promise.all([
      supabase
        .from('orders')
        .select('*, schools(school_name), customers(customer_name), order_items(*, products(name), product_variants(sku, size, color))')
        .order('created_at', { ascending: false }),
      supabase.from('schools').select('*').eq('is_active', true).order('school_name'),
      supabase.from('customers').select('*').order('customer_name'),
      supabase
        .from('product_variants')
        .select('*, products!inner(name, status)')
        .neq('products.status', 'archived')
        .order('sku'),
    ]);

    setOrders((ordRes.data ?? []) as unknown as Order[]);
    setSchools((schRes.data ?? []) as School[]);
    setCustomers((custRes.data ?? []) as Customer[]);
    setVariants((varRes.data ?? []) as unknown as VariantOption[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    const ch = supabase
      .channel('orders-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, loadData)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [loadData]);

  const openCreateModal = () => {
    setEditingOrder(null);
    setSchoolInput('');
    setCustomerInput('');
    setOrderStatus('Pending');
    setPaymentStatus('Unpaid');
    setDiscount(0);
    setNotes('');
    setItems([{ variant_id: '', qty: 1, unit_price: 0 }]);
    setShowModal(true);
  };

  const openEditModal = (order: Order) => {
    setEditingOrder(order);
    setSchoolInput(order.schools?.school_name || '');
    setCustomerInput(order.customers?.customer_name || '');
    setOrderStatus(order.order_status);
    setPaymentStatus(order.payment_status);
    setDiscount(Number(order.discount || 0));
    setNotes(order.notes || '');
    setItems(
      (order.order_items ?? []).length > 0
        ? (order.order_items ?? []).map((oi) => ({
            variant_id: oi.variant_id,
            qty: oi.ordered_qty,
            unit_price: Number(oi.unit_price),
          }))
        : [{ variant_id: '', qty: 1, unit_price: 0 }]
    );
    setShowModal(true);
  };

  const resolveOrCreateSchoolId = async (text: string): Promise<string | null> => {
    const clean = text.trim();
    if (!clean) return null;
    const found = schools.find((s) => s.school_name.toLowerCase() === clean.toLowerCase());
    if (found) return found.id;
    const code = `${clean.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 5)}-${Math.floor(100 + Math.random() * 900)}`;
    const { data } = await supabase
      .from('schools')
      .insert({ school_name: clean, school_code: code, is_active: true })
      .select('id')
      .single();
    return data?.id ?? null;
  };

  const resolveOrCreateCustomerId = async (text: string, resolvedSchoolId: string | null): Promise<string | null> => {
    const clean = text.trim();
    if (!clean) return null;
    const found = customers.find((c) => c.customer_name.toLowerCase() === clean.toLowerCase());
    if (found) return found.id;
    const { data } = await supabase
      .from('customers')
      .insert({ customer_name: clean, phone: 'N/A', school_id: resolvedSchoolId })
      .select('id')
      .single();
    return data?.id ?? null;
  };

  const handleVariantChange = (idx: number, variantId: string) => {
    const found = variants.find((v) => v.id === variantId);
    setItems((prev) =>
      prev.map((it, i) =>
        i === idx ? { ...it, variant_id: variantId, unit_price: found?.selling_price ?? 0 } : it
      )
    );
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((i) => i.variant_id && i.qty > 0);
    if (!validItems.length) {
      showToast('Add at least one valid order item', 'error');
      return;
    }

    setSaving(true);
    const resolvedSchoolId = await resolveOrCreateSchoolId(schoolInput);
    const resolvedCustomerId = await resolveOrCreateCustomerId(customerInput, resolvedSchoolId);

    const subtotal = validItems.reduce((sum, i) => sum + i.qty * i.unit_price, 0);
    const totalAmount = Math.max(0, subtotal - discount);

    if (editingOrder) {
      const { error: updErr } = await supabase
        .from('orders')
        .update({
          school_id: resolvedSchoolId,
          customer_id: resolvedCustomerId,
          order_status: orderStatus,
          payment_status: paymentStatus,
          subtotal,
          discount,
          total_amount: totalAmount,
          notes: notes.trim() || null,
        })
        .eq('id', editingOrder.id);

      if (updErr) {
        setSaving(false);
        showToast(updErr.message, 'error');
        return;
      }

      if (!editingOrder.stock_deducted) {
        await supabase.from('order_items').delete().eq('order_id', editingOrder.id);
        await supabase.from('order_items').insert(
          validItems.map((i) => {
            const v = variants.find((vr) => vr.id === i.variant_id)!;
            return {
              order_id: editingOrder.id,
              product_id: v.product_id,
              variant_id: v.id,
              ordered_qty: i.qty,
              unit_price: i.unit_price,
              total_price: i.qty * i.unit_price,
            };
          })
        );
      }

      setSaving(false);
      showToast(`Order ${editingOrder.order_number} updated!`, 'success');
      setShowModal(false);
      loadData();
      return;
    }

    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;
    const { data: order, error: ordErr } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        school_id: resolvedSchoolId,
        customer_id: resolvedCustomerId,
        order_status: orderStatus,
        payment_status: paymentStatus,
        subtotal,
        discount,
        total_amount: totalAmount,
        notes: notes.trim() || null,
      })
      .select()
      .single();

    if (ordErr || !order) {
      setSaving(false);
      showToast(ordErr?.message || 'Failed to create order', 'error');
      return;
    }

    const orderItemsPayload = validItems.map((i) => {
      const v = variants.find((vr) => vr.id === i.variant_id)!;
      return {
        order_id: order.id,
        product_id: v.product_id,
        variant_id: v.id,
        ordered_qty: i.qty,
        unit_price: i.unit_price,
        total_price: i.qty * i.unit_price,
      };
    });

    const { error: itemsErr } = await supabase.from('order_items').insert(orderItemsPayload);
    setSaving(false);
    if (itemsErr) {
      showToast(itemsErr.message, 'error');
      return;
    }

    showToast(`Order ${orderNumber} created!`, 'success');
    setShowModal(false);
    loadData();
  };

  const handleReserve = async (orderId: string) => {
    const { error } = await supabase.rpc('rpc_reserve_order_stock', { p_order_id: orderId });
    if (error) showToast(error.message, 'error');
    else {
      showToast('Stock reserved for order', 'success');
      loadData();
    }
  };

  const handleDispatch = async (orderId: string) => {
    const { error } = await supabase.rpc('rpc_dispatch_order', { p_order_id: orderId });
    if (error) showToast(error.message, 'error');
    else {
      showToast('Order dispatched & stock deducted atomically', 'success');
      loadData();
    }
  };

  const handleCancel = async (orderId: string) => {
    if (!window.confirm('Cancel this order? Reserved or issued stock will be safely reversed once.')) return;
    const { error } = await supabase.rpc('rpc_cancel_order', {
      p_order_id: orderId,
      p_reason: 'Cancelled by administrator',
    });
    if (error) showToast(error.message, 'error');
    else {
      showToast('Order cancelled safely', 'success');
      loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2A4A]">Orders & Dispatch</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Reserve stock on confirmation, deduct stock exactly once on dispatch, and prevent duplicate reversals.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163a66] cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create Order
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[950px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">School / Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Order Status</th>
              <th className="px-4 py-3">Stock State</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Workflow Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                  Loading orders...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                  No orders yet.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-[#0F2A4A]">{o.order_number}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{o.schools?.school_name || 'Direct'}</p>
                    <p className="text-[11px] text-slate-500">{o.customers?.customer_name || 'Walk-in'}</p>
                  </td>
                  <td className="px-4 py-3">{o.order_items?.length ?? 0} line(s)</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{formatCurrency(o.total_amount)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        o.order_status === 'Cancelled'
                          ? 'bg-red-50 text-red-700'
                          : o.order_status === 'Dispatched' || o.order_status === 'Delivered'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {o.order_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[11px]">
                    {o.stock_deducted ? (
                      <span className="text-emerald-700 font-semibold">Deducted (Issued)</span>
                    ) : o.stock_reserved ? (
                      <span className="text-indigo-700 font-semibold">Reserved</span>
                    ) : (
                      <span className="text-slate-400">Not Reserved</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatDateTime(o.created_at)}</td>
                  <td className="px-4 py-3 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(o)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" /> Edit
                    </button>
                    {o.order_status !== 'Cancelled' && !o.stock_deducted && (
                      <>
                        {!o.stock_reserved && (
                          <button
                            type="button"
                            onClick={() => handleReserve(o.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold cursor-pointer"
                          >
                            <Lock className="w-3 h-3" /> Reserve
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDispatch(o.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold cursor-pointer"
                        >
                          <Truck className="w-3 h-3" /> Dispatch
                        </button>
                      </>
                    )}
                    {o.order_status !== 'Cancelled' && (
                      <button
                        type="button"
                        onClick={() => handleCancel(o.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-semibold cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" /> Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Order Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-lg font-bold text-[#0F2A4A]">
                {editingOrder ? `Edit Order (${editingOrder.order_number})` : 'Create New Order'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOrder} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">School (Type or Select)</label>
                  <input
                    list="order-schools-list"
                    value={schoolInput}
                    onChange={(e) => setSchoolInput(e.target.value)}
                    placeholder="Type school name or select..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                  <datalist id="order-schools-list">
                    {schools.map((s) => (
                      <option key={s.id} value={s.school_name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Customer (Type or Select)</label>
                  <input
                    list="order-customers-list"
                    value={customerInput}
                    onChange={(e) => setCustomerInput(e.target.value)}
                    placeholder="Type customer name or select..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                  <datalist id="order-customers-list">
                    {customers.map((c) => (
                      <option key={c.id} value={c.customer_name} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-600">
                    Order Items {editingOrder?.stock_deducted ? '(Locked after dispatch)' : ''}
                  </label>
                  {!editingOrder?.stock_deducted && (
                    <button
                      type="button"
                      onClick={() => setItems((prev) => [...prev, { variant_id: '', qty: 1, unit_price: 0 }])}
                      className="text-[#0F2A4A] font-bold hover:underline cursor-pointer"
                    >
                      + Add Line
                    </button>
                  )}
                </div>

                {items.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      required
                      disabled={Boolean(editingOrder?.stock_deducted)}
                      value={it.variant_id}
                      onChange={(e) => handleVariantChange(idx, e.target.value)}
                      className="col-span-6 rounded-xl border border-slate-300 px-2.5 py-2 bg-white"
                    >
                      <option value="">Select Variant...</option>
                      {variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.products.name} — {v.sku} ({v.size} / {v.color})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      disabled={Boolean(editingOrder?.stock_deducted)}
                      value={it.qty}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, qty: Number(e.target.value) } : row))
                        )
                      }
                      className="col-span-2 rounded-xl border border-slate-300 px-2.5 py-2"
                      placeholder="Qty"
                    />
                    <input
                      type="number"
                      min={0}
                      disabled={Boolean(editingOrder?.stock_deducted)}
                      value={it.unit_price}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, unit_price: Number(e.target.value) } : row
                          )
                        )
                      }
                      className="col-span-3 rounded-xl border border-slate-300 px-2.5 py-2"
                      placeholder="Price ₹"
                    />
                    {!editingOrder?.stock_deducted && items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-1 p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Order Status</label>
                  <select
                    value={orderStatus}
                    onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Processing">Processing</option>
                    <option value="Ready">Ready</option>
                    <option value="Dispatched">Dispatched</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Payment Status</label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white"
                  >
                    <option value="Unpaid">Unpaid</option>
                    <option value="Partial">Partial</option>
                    <option value="Paid">Paid</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Discount ₹</label>
                  <input
                    type="number"
                    min={0}
                    value={discount}
                    onChange={(e) => setDiscount(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Notes</label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0F2A4A] text-white font-semibold hover:bg-[#163a66] cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingOrder ? 'Update Order' : 'Save Order'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
