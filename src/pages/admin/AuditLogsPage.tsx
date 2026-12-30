import { useEffect, useMemo, useState } from 'react';
import { Download, Search, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { exportToCsv, formatDateTime } from '../../lib/utils';
import type { AuditLog, School } from '../../types/database';

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);

  const [productSearch, setProductSearch] = useState('');
  const [adminSearch, setAdminSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [schoolFilter, setSchoolFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    Promise.all([
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(500),
      supabase.from('schools').select('*').order('school_name'),
    ]).then(([logRes, schRes]) => {
      setLogs((logRes.data ?? []) as AuditLog[]);
      setSchools((schRes.data ?? []) as School[]);
      setLoading(false);
    });

    const ch = supabase
      .channel('audit-logs-rt')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'audit_logs' }, (payload) => {
        setLogs((prev) => [payload.new as AuditLog, ...prev]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  const filtered = useMemo(() => {
    return logs.filter((l) => {
      if (productSearch.trim()) {
        const q = productSearch.toLowerCase();
        const m =
          (l.product_name ?? '').toLowerCase().includes(q) ||
          (l.sku ?? '').toLowerCase().includes(q);
        if (!m) return false;
      }
      if (adminSearch.trim() && !l.admin_name.toLowerCase().includes(adminSearch.toLowerCase())) {
        return false;
      }
      if (actionFilter !== 'all' && l.action_type !== actionFilter) return false;
      if (schoolFilter !== 'all' && l.school_id !== schoolFilter) return false;
      if (dateFrom && l.created_at.slice(0, 10) < dateFrom) return false;
      if (dateTo && l.created_at.slice(0, 10) > dateTo) return false;
      return true;
    });
  }, [logs, productSearch, adminSearch, actionFilter, schoolFilter, dateFrom, dateTo]);

  const actions = Array.from(new Set(logs.map((l) => l.action_type)));

  const handleExport = () => {
    exportToCsv(
      `uniformsetu-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`,
      filtered.map((l) => ({
        Timestamp: l.created_at,
        TransactionID: l.transaction_id ?? l.id,
        Admin: l.admin_name,
        Action: l.action_type,
        Product: l.product_name ?? '',
        SKU: l.sku ?? '',
        Size: l.size ?? '',
        Color: l.color ?? '',
        PrevQty: l.previous_quantity ?? '',
        QtyChanged: l.quantity_changed ?? '',
        NewQty: l.new_quantity ?? '',
        SchoolOrCustomer: l.school_or_customer ?? '',
        Reason: l.reason ?? '',
        Notes: l.notes ?? '',
      }))
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2A4A] flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" /> Permanent Audit Trail
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Append-only stock & CRM activity ledger. Records cannot be modified or deleted.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Download className="w-4 h-4" /> Export Audit CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            placeholder="Product or SKU..."
            className="w-full pl-8 pr-2 py-2 rounded-xl border border-slate-200"
          />
        </div>
        <input
          value={adminSearch}
          onChange={(e) => setAdminSearch(e.target.value)}
          placeholder="Admin name..."
          className="rounded-xl border border-slate-200 px-3 py-2"
        />
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 bg-white"
        >
          <option value="all">All Actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <select
          value={schoolFilter}
          onChange={(e) => setSchoolFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 bg-white"
        >
          <option value="all">All Schools</option>
          {schools.map((s) => (
            <option key={s.id} value={s.id}>
              {s.school_name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[1000px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Admin</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Product / SKU</th>
              <th className="px-4 py-3">Size / Color</th>
              <th className="px-4 py-3">Prev → New</th>
              <th className="px-4 py-3">Changed</th>
              <th className="px-4 py-3">School / Context</th>
              <th className="px-4 py-3">Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                  Loading audit logs...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                  No audit records match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDateTime(l.created_at)}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{l.admin_name}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px] font-semibold">
                      {l.action_type}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{l.product_name || '—'}</p>
                    <p className="text-[11px] font-mono text-slate-400">{l.sku || ''}</p>
                  </td>
                  <td className="px-4 py-3">
                    {l.size ? `${l.size} / ${l.color}` : '—'}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {l.previous_quantity !== null ? `${l.previous_quantity} → ${l.new_quantity}` : '—'}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#0F2A4A]">
                    {l.quantity_changed !== null ? l.quantity_changed : '—'}
                  </td>
                  <td className="px-4 py-3">{l.school_or_customer || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{l.reason || l.notes || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
