import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Boxes,
  AlertTriangle,
  ShoppingCart,
  TrendingUp,
  RotateCcw,
  ShieldAlert,
  Layers,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import type { AuditLog, Order, StockMovement } from '../../types/database';

interface DashboardMetrics {
  totalProducts: number;
  totalVariants: number;
  physicalStock: number;
  availableStock: number;
  reservedStock: number;
  issuedStock: number;
  returnedStock: number;
  damagedStock: number;
  lowStockCount: number;
  pendingOrders: number;
  totalSales: number;
}

const PIE_COLORS = ['#0F2A4A', '#D97706', '#059669', '#2563EB', '#7C3AED', '#DC2626'];

export function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalProducts: 0,
    totalVariants: 0,
    physicalStock: 0,
    availableStock: 0,
    reservedStock: 0,
    issuedStock: 0,
    returnedStock: 0,
    damagedStock: 0,
    lowStockCount: 0,
    pendingOrders: 0,
    totalSales: 0,
  });
  const [monthlySales, setMonthlySales] = useState<{ month: string; sales: number }[]>([]);
  const [dailyMovements, setDailyMovements] = useState<{ day: string; inQty: number; outQty: number }[]>([]);
  const [schoolDeliveries, setSchoolDeliveries] = useState<{ school: string; delivered: number; pending: number }[]>([]);
  const [productDist, setProductDist] = useState<{ name: string; stock: number }[]>([]);
  const [recentMovements, setRecentMovements] = useState<StockMovement[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [recentAudits, setRecentAudits] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    const [
      prodRes,
      varRes,
      ordersRes,
      movementsRes,
      auditRes,
      orderItemsRes,
    ] = await Promise.all([
      supabase.from('products').select('id, name, status').neq('status', 'archived'),
      supabase
        .from('product_variants')
        .select('id, product_id, minimum_stock_threshold, products(name), inventory_balances(*)'),
      supabase
        .from('orders')
        .select('*, schools(school_name), customers(customer_name)')
        .order('created_at', { ascending: false }),
      supabase
        .from('stock_movements')
        .select('*, products(name, product_code), product_variants(sku, size, color), schools(school_name)')
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(8),
      supabase
        .from('order_items')
        .select('ordered_qty, delivered_qty, orders(school_id, order_status, schools(school_name))'),
    ]);

    const products = prodRes.data ?? [];
    const variants = (varRes.data ?? []) as any[];
    const orders = (ordersRes.data ?? []) as Order[];
    const movements = (movementsRes.data ?? []) as StockMovement[];
    const audits = (auditRes.data ?? []) as AuditLog[];
    const orderItems = (orderItemsRes.data ?? []) as any[];

    let physicalStock = 0;
    let availableStock = 0;
    let reservedStock = 0;
    let issuedStock = 0;
    let returnedStock = 0;
    let damagedStock = 0;
    let lowStockCount = 0;
    const distMap = new Map<string, number>();

    variants.forEach((v) => {
      const bal = Array.isArray(v.inventory_balances) ? v.inventory_balances[0] : v.inventory_balances;
      if (bal) {
        physicalStock += bal.physical_stock ?? 0;
        availableStock += bal.available_stock ?? 0;
        reservedStock += bal.reserved_stock ?? 0;
        issuedStock += bal.issued_stock ?? 0;
        returnedStock += bal.returned_stock ?? 0;
        damagedStock += bal.damaged_stock ?? 0;
        if ((bal.available_stock ?? 0) <= (v.minimum_stock_threshold ?? 10)) {
          lowStockCount += 1;
        }
        const pName = v.products?.name ?? 'Other';
        distMap.set(pName, (distMap.get(pName) ?? 0) + (bal.available_stock ?? 0));
      }
    });

    const activeOrders = orders.filter((o) => o.order_status !== 'Cancelled');
    const pendingOrders = orders.filter((o) =>
      ['Pending', 'Confirmed', 'Processing', 'Ready'].includes(o.order_status)
    ).length;
    const totalSales = activeOrders.reduce((acc, o) => acc + Number(o.total_amount || 0), 0);

    // Monthly Sales Chart
    const salesByMonth = new Map<string, number>();
    activeOrders.forEach((o) => {
      const m = new Date(o.created_at).toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      salesByMonth.set(m, (salesByMonth.get(m) ?? 0) + Number(o.total_amount || 0));
    });
    setMonthlySales(
      Array.from(salesByMonth.entries())
        .slice(-6)
        .map(([month, sales]) => ({ month, sales }))
    );

    // Daily Stock Movement Chart
    const movByDay = new Map<string, { inQty: number; outQty: number }>();
    movements.forEach((m) => {
      const d = new Date(m.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      const cur = movByDay.get(d) ?? { inQty: 0, outQty: 0 };
      if (['OPENING_STOCK', 'STOCK_RECEIVED', 'STOCK_RETURNED'].includes(m.transaction_type)) {
        cur.inQty += Math.abs(m.quantity);
      } else if (['STOCK_ISSUED', 'DAMAGED_STOCK'].includes(m.transaction_type)) {
        cur.outQty += Math.abs(m.quantity);
      }
      movByDay.set(d, cur);
    });
    setDailyMovements(
      Array.from(movByDay.entries())
        .slice(0, 7)
        .reverse()
        .map(([day, val]) => ({ day, ...val }))
    );

    // School-wise Deliveries
    const schoolMap = new Map<string, { delivered: number; pending: number }>();
    orderItems.forEach((item) => {
      if (item.orders?.order_status === 'Cancelled') return;
      const sName = item.orders?.schools?.school_name || 'Direct / Walk-in';
      const cur = schoolMap.get(sName) ?? { delivered: 0, pending: 0 };
      cur.delivered += item.delivered_qty ?? 0;
      cur.pending += Math.max(0, (item.ordered_qty ?? 0) - (item.delivered_qty ?? 0));
      schoolMap.set(sName, cur);
    });
    setSchoolDeliveries(
      Array.from(schoolMap.entries())
        .slice(0, 6)
        .map(([school, val]) => ({ school, ...val }))
    );

    // Product-wise stock distribution
    setProductDist(
      Array.from(distMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([name, stock]) => ({ name, stock }))
    );

    setMetrics({
      totalProducts: products.length,
      totalVariants: variants.length,
      physicalStock,
      availableStock,
      reservedStock,
      issuedStock,
      returnedStock,
      damagedStock,
      lowStockCount,
      pendingOrders,
      totalSales,
    });
    setRecentMovements(movements.slice(0, 6));
    setRecentOrders(orders.slice(0, 6));
    setRecentAudits(audits);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();

    const channel = supabase
      .channel('dashboard-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_balances' }, loadDashboard)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_movements' }, loadDashboard)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, loadDashboard)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'audit_logs' }, loadDashboard)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') loadDashboard();
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadDashboard]);

  const statCards = [
    { label: 'Total Products', value: metrics.totalProducts, sub: `${metrics.totalVariants} variants`, icon: Package, color: 'text-[#0F2A4A] bg-blue-50' },
    { label: 'Physical Stock', value: metrics.physicalStock, sub: `${metrics.availableStock} available`, icon: Boxes, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Reserved Stock', value: metrics.reservedStock, sub: `${metrics.issuedStock} issued`, icon: Layers, color: 'text-indigo-700 bg-indigo-50' },
    { label: 'Low-Stock Variants', value: metrics.lowStockCount, sub: 'Below min threshold', icon: AlertTriangle, color: 'text-amber-700 bg-amber-50' },
    { label: 'Pending Orders', value: metrics.pendingOrders, sub: 'Awaiting dispatch', icon: ShoppingCart, color: 'text-violet-700 bg-violet-50' },
    { label: 'Total Sales', value: formatCurrency(metrics.totalSales), sub: 'Confirmed & active', icon: TrendingUp, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Returned Items', value: metrics.returnedStock, sub: 'Restocked to ledger', icon: RotateCcw, color: 'text-sky-700 bg-sky-50' },
    { label: 'Damaged Items', value: metrics.damagedStock, sub: 'Written off', icon: ShieldAlert, color: 'text-red-700 bg-red-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2A4A]">Warehouse & CRM Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live authoritative metrics from Supabase PostgreSQL & Realtime Ledger
          </p>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 mt-2">{card.value}</p>
              <p className="text-[11px] text-slate-500 mt-1">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-[#0F2A4A] mb-4">Monthly Sales (INR)</h2>
          <div className="h-64">
            {monthlySales.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlySales}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val: any) => formatCurrency(Number(val))} />
                  <Area type="monotone" dataKey="sales" stroke="#0F2A4A" fill="#0F2A4A" fillOpacity={0.15} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No sales orders recorded yet
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-[#0F2A4A] mb-4">Daily Stock Movement (In vs Out)</h2>
          <div className="h-64">
            {dailyMovements.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyMovements}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="inQty" name="Stock In" fill="#059669" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="outQty" name="Stock Out" fill="#D97706" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No stock movements recorded yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-[#0F2A4A] mb-4">School-wise Deliveries vs Pending</h2>
          <div className="h-64">
            {schoolDeliveries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={schoolDeliveries} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis dataKey="school" type="category" width={110} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="delivered" name="Delivered" stackId="a" fill="#0F2A4A" />
                  <Bar dataKey="pending" name="Pending" stackId="a" fill="#F59E0B" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No school orders recorded yet
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-[#0F2A4A] mb-4">Product-wise Available Stock Distribution</h2>
          <div className="h-64">
            {productDist.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={productDist} dataKey="stock" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                    {productDist.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Add products with opening stock to see distribution
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#0F2A4A]">Recent Stock Movements</h2>
            <Link to="/admin/inventory" className="text-xs font-semibold text-amber-700 hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {recentMovements.length === 0 ? (
              <p className="text-xs text-slate-400">No movements yet.</p>
            ) : (
              recentMovements.map((m) => (
                <div key={m.id} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-semibold text-slate-800">{m.products?.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {m.product_variants?.sku} • {m.transaction_type.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <span className="font-bold text-[#0F2A4A]">{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#0F2A4A]">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-amber-700 hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {recentOrders.length === 0 ? (
              <p className="text-xs text-slate-400">No orders yet.</p>
            ) : (
              recentOrders.map((o) => (
                <div key={o.id} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-semibold text-slate-800">{o.order_number}</p>
                    <p className="text-[11px] text-slate-500">
                      {o.schools?.school_name || o.customers?.customer_name || 'Walk-in'} • {o.order_status}
                    </p>
                  </div>
                  <span className="font-bold text-slate-900">{formatCurrency(o.total_amount)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#0F2A4A]">Recent Admin Activities</h2>
            <Link to="/admin/audit-logs" className="text-xs font-semibold text-amber-700 hover:underline">Audit Trail</Link>
          </div>
          <div className="space-y-3">
            {recentAudits.length === 0 ? (
              <p className="text-xs text-slate-400">No audit entries yet.</p>
            ) : (
              recentAudits.map((a) => (
                <div key={a.id} className="text-xs border-b border-slate-100 pb-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{a.action_type}</span>
                    <span className="text-[10px] text-slate-400">{formatDateTime(a.created_at)}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {a.admin_name} • {a.product_name || a.reason}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
