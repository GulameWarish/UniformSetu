import { useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { exportToCsv, formatCurrency, formatDateTime, getBalanceFromVariant } from '../../lib/utils';

type ReportType =
  | 'daily_stock'
  | 'monthly_stock'
  | 'sales'
  | 'product_wise'
  | 'school_wise'
  | 'size_wise'
  | 'low_stock'
  | 'damaged_stock'
  | 'returns'
  | 'stock_movement';

const REPORT_TABS: { key: ReportType; label: string }[] = [
  { key: 'daily_stock', label: 'Daily Stock' },
  { key: 'monthly_stock', label: 'Monthly Stock' },
  { key: 'sales', label: 'Sales Report' },
  { key: 'product_wise', label: 'Product-wise' },
  { key: 'school_wise', label: 'School-wise' },
  { key: 'size_wise', label: 'Size-wise Stock' },
  { key: 'low_stock', label: 'Low-Stock' },
  { key: 'damaged_stock', label: 'Damaged Stock' },
  { key: 'returns', label: 'Returns Report' },
  { key: 'stock_movement', label: 'Stock Movements' },
];

export function ReportsPage() {
  const [activeReport, setActiveReport] = useState<ReportType>('product_wise');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [variants, setVariants] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      supabase
        .from('product_variants')
        .select('*, products(name, product_code), inventory_balances(*)'),
      supabase
        .from('stock_movements')
        .select('*, products(name), product_variants(sku, size, color), schools(school_name)')
        .order('created_at', { ascending: false }),
      supabase
        .from('orders')
        .select('*, schools(school_name), customers(customer_name)')
        .order('created_at', { ascending: false }),
    ]).then(([vRes, mRes, oRes]) => {
      setVariants(vRes.data ?? []);
      setMovements(mRes.data ?? []);
      setOrders(oRes.data ?? []);
    });
  }, []);

  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      const d = m.created_at.slice(0, 10);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [movements, dateFrom, dateTo]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const d = o.created_at.slice(0, 10);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [orders, dateFrom, dateTo]);

  const reportRows = useMemo((): Record<string, unknown>[] => {
    switch (activeReport) {
      case 'product_wise':
      case 'size_wise':
        return variants.map((v) => {
          const bal = getBalanceFromVariant(v.inventory_balances);
          return {
            Product: v.products?.name ?? '',
            SKU: v.sku,
            Size: v.size,
            Color: v.color,
            Available: bal?.available_stock ?? 0,
            Reserved: bal?.reserved_stock ?? 0,
            Issued: bal?.issued_stock ?? 0,
            Damaged: bal?.damaged_stock ?? 0,
            SellingPrice: formatCurrency(v.selling_price),
          };
        });
      case 'low_stock':
        return variants
          .filter((v) => (getBalanceFromVariant(v.inventory_balances)?.available_stock ?? 0) <= v.minimum_stock_threshold)
          .map((v) => {
            const bal = getBalanceFromVariant(v.inventory_balances);
            return {
              Product: v.products?.name ?? '',
              SKU: v.sku,
              Size: v.size,
              Color: v.color,
              Available: bal?.available_stock ?? 0,
              MinThreshold: v.minimum_stock_threshold,
            };
          });
      case 'damaged_stock':
        return filteredMovements
          .filter((m) => m.transaction_type === 'DAMAGED_STOCK')
          .map((m) => ({
            Date: formatDateTime(m.created_at),
            Product: m.products?.name ?? '',
            SKU: m.product_variants?.sku ?? '',
            Quantity: m.quantity,
            Reason: m.reason ?? '',
          }));
      case 'returns':
        return filteredMovements
          .filter((m) => m.transaction_type === 'STOCK_RETURNED')
          .map((m) => ({
            Date: formatDateTime(m.created_at),
            Product: m.products?.name ?? '',
            SKU: m.product_variants?.sku ?? '',
            Quantity: m.quantity,
            School: m.schools?.school_name ?? 'Central Warehouse',
            Reason: m.reason ?? '',
          }));
      case 'sales':
      case 'school_wise':
        return filteredOrders.map((o) => ({
          OrderNumber: o.order_number,
          Date: formatDateTime(o.created_at),
          School: o.schools?.school_name ?? 'Direct',
          Customer: o.customers?.customer_name ?? 'Walk-in',
          Status: o.order_status,
          TotalAmount: formatCurrency(o.total_amount),
        }));
      case 'daily_stock':
      case 'monthly_stock':
      case 'stock_movement':
      default:
        return filteredMovements.map((m) => ({
          Date: formatDateTime(m.created_at),
          Type: m.transaction_type,
          Product: m.products?.name ?? '',
          SKU: m.product_variants?.sku ?? '',
          Qty: m.quantity,
          PrevAvail: m.previous_quantity,
          NewAvail: m.new_quantity,
          Reference: m.reference_number ?? '',
        }));
    }
  }, [activeReport, variants, filteredMovements, filteredOrders]);

  const headers = reportRows.length > 0 ? Object.keys(reportRows[0]) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2A4A] flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-amber-600" /> Reports & CSV Export
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Authoritative stock, sales, school, size, damage, and return reports.
          </p>
        </div>

        <button
          type="button"
          disabled={reportRows.length === 0}
          onClick={() =>
            exportToCsv(`uniformsetu-${activeReport}-${new Date().toISOString().slice(0, 10)}.csv`, reportRows)
          }
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163a66] disabled:opacity-50 cursor-pointer"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Report Selector Tabs */}
      <div className="flex flex-wrap gap-2">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveReport(tab.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeReport === tab.key
                ? 'bg-[#0F2A4A] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Date Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-600">From:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-1.5"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-600">To:</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-1.5"
          />
        </div>
      </div>

      {/* Report Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        {reportRows.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No records found for the selected report and date range.
          </div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                {headers.map((h) => (
                  <th key={h} className="px-4 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reportRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70">
                  {headers.map((h) => (
                    <td key={h} className="px-4 py-2.5 text-slate-700">
                      {String(row[h] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
