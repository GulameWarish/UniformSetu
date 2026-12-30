import { useCallback, useEffect, useState } from 'react';
import { Plus, School as SchoolIcon, Link2, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatCurrency } from '../../lib/utils';
import { useToast } from '../../context/ToastContext';
import type { Product, School, SchoolProductAssignment } from '../../types/database';

interface SchoolRequirementRow {
  productName: string;
  ordered: number;
  delivered: number;
  pending: number;
}

export function SchoolsPage() {
  const { showToast } = useToast();
  const [schools, setSchools] = useState<School[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [assignments, setAssignments] = useState<SchoolProductAssignment[]>([]);
  const [requirements, setRequirements] = useState<SchoolRequirementRow[]>([]);

  // New School Form
  const [showAddSchool, setShowAddSchool] = useState(false);
  const [schoolName, setSchoolName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [address, setAddress] = useState('');

  // Assign Product Form
  const [assignProductId, setAssignProductId] = useState('');
  const [schoolPrice, setSchoolPrice] = useState('');
  const [minStock, setMinStock] = useState(20);

  const loadSchools = useCallback(async () => {
    const [schRes, prodRes] = await Promise.all([
      supabase.from('schools').select('*').order('school_name'),
      supabase.from('products').select('id, name, product_code').neq('status', 'archived').order('name'),
    ]);
    const list = (schRes.data ?? []) as School[];
    setSchools(list);
    setProducts((prodRes.data ?? []) as Product[]);
    if (!selectedSchool && list.length > 0) setSelectedSchool(list[0]);
  }, [selectedSchool]);

  const loadSchoolDetails = useCallback(async (schoolId: string) => {
    const [spaRes, orderItemsRes] = await Promise.all([
      supabase
        .from('school_product_assignments')
        .select('*, products(id, name, product_code)')
        .eq('school_id', schoolId),
      supabase
        .from('order_items')
        .select('ordered_qty, delivered_qty, products(name), orders!inner(school_id, order_status)')
        .eq('orders.school_id', schoolId),
    ]);

    setAssignments((spaRes.data ?? []) as unknown as SchoolProductAssignment[]);

    const reqMap = new Map<string, SchoolRequirementRow>();
    ((orderItemsRes.data ?? []) as any[]).forEach((row) => {
      if (row.orders?.order_status === 'Cancelled') return;
      const pName = row.products?.name || 'Unknown';
      const cur = reqMap.get(pName) ?? { productName: pName, ordered: 0, delivered: 0, pending: 0 };
      cur.ordered += row.ordered_qty ?? 0;
      cur.delivered += row.delivered_qty ?? 0;
      cur.pending = Math.max(0, cur.ordered - cur.delivered);
      reqMap.set(pName, cur);
    });
    setRequirements(Array.from(reqMap.values()));
  }, []);

  useEffect(() => {
    loadSchools();
  }, []);

  useEffect(() => {
    if (selectedSchool) {
      loadSchoolDetails(selectedSchool.id);
    }
  }, [selectedSchool, loadSchoolDetails]);

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data, error } = await supabase
      .from('schools')
      .insert({
        school_name: schoolName.trim(),
        school_code: schoolCode.trim().toUpperCase(),
        contact_person: contactPerson.trim() || null,
        contact_phone: contactPhone.trim() || null,
        address: address.trim() || null,
      })
      .select()
      .single();

    if (error) {
      showToast(error.message, 'error');
      return;
    }
    showToast('School registered!', 'success');
    setShowAddSchool(false);
    setSchoolName('');
    setSchoolCode('');
    setContactPerson('');
    setContactPhone('');
    setAddress('');
    await loadSchools();
    if (data) setSelectedSchool(data as School);
  };

  const handleAssignProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchool || !assignProductId) return;

    const { error } = await supabase.from('school_product_assignments').upsert(
      {
        school_id: selectedSchool.id,
        product_id: assignProductId,
        school_price: schoolPrice ? Number(schoolPrice) : null,
        minimum_stock: minStock,
        is_active: true,
      },
      { onConflict: 'school_id,product_id' }
    );

    if (error) showToast(error.message, 'error');
    else {
      showToast('Product assigned to school with custom pricing', 'success');
      setAssignProductId('');
      setSchoolPrice('');
      loadSchoolDetails(selectedSchool.id);
    }
  };

  const handleRemoveAssignment = async (id: string) => {
    const { error } = await supabase.from('school_product_assignments').delete().eq('id', id);
    if (error) showToast(error.message, 'error');
    else if (selectedSchool) loadSchoolDetails(selectedSchool.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2A4A]">School-Wise Inventory & Pricing</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Register schools, set school-specific uniform prices, and track Ordered vs Delivered vs Pending quantities.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddSchool((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163a66] cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Register School
        </button>
      </div>

      {showAddSchool && (
        <form
          onSubmit={handleCreateSchool}
          className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <input
            required
            placeholder="School Name (e.g. ABC Public School)"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="School Code (e.g. ABC-01)"
            value={schoolCode}
            onChange={(e) => setSchoolCode(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
          />
          <input
            placeholder="Contact Person"
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Phone"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-amber-500 text-slate-950 font-bold text-sm py-2 hover:bg-amber-600 cursor-pointer"
          >
            Save School
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* School List */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 h-fit">
          <h2 className="text-xs font-bold text-slate-500 uppercase px-2 mb-2">Registered Schools</h2>
          {schools.length === 0 ? (
            <p className="text-xs text-slate-400 px-2">No schools registered yet.</p>
          ) : (
            schools.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSchool(s)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition cursor-pointer flex items-center gap-2 ${
                  selectedSchool?.id === s.id
                    ? 'bg-[#0F2A4A] text-white font-semibold'
                    : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <SchoolIcon className="w-4 h-4 shrink-0" />
                <div className="truncate">
                  <p className="truncate">{s.school_name}</p>
                  <p className="text-[10px] opacity-75">{s.school_code}</p>
                </div>
              </button>
            ))
          )}
        </div>

        {/* School Details */}
        {selectedSchool && (
          <div className="lg:col-span-3 space-y-6">
            {/* School-Wise Ordered / Delivered / Pending */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="text-sm font-bold text-[#0F2A4A] mb-3">
                {selectedSchool.school_name} — Stock Requirements & Deliveries
              </h2>
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Product</th>
                    <th className="px-4 py-2.5">Ordered</th>
                    <th className="px-4 py-2.5">Delivered</th>
                    <th className="px-4 py-2.5">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requirements.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                        No orders recorded for this school yet.
                      </td>
                    </tr>
                  ) : (
                    requirements.map((r) => (
                      <tr key={r.productName}>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{r.productName}</td>
                        <td className="px-4 py-2.5 font-medium">{r.ordered}</td>
                        <td className="px-4 py-2.5 text-emerald-700 font-semibold">{r.delivered}</td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold ${
                              r.pending > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {r.pending}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Assign Product & School-Specific Pricing */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h2 className="text-sm font-bold text-[#0F2A4A] flex items-center gap-2">
                <Link2 className="w-4 h-4" /> Assigned Uniforms & School-Specific Prices
              </h2>

              <form onSubmit={handleAssignProduct} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                <select
                  required
                  value={assignProductId}
                  onChange={(e) => setAssignProductId(e.target.value)}
                  className="sm:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  <option value="">Select Product to Assign...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.product_code})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  placeholder="School Price ₹"
                  value={schoolPrice}
                  onChange={(e) => setSchoolPrice(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Min Stock"
                  value={minStock}
                  onChange={(e) => setMinStock(Number(e.target.value))}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#0F2A4A] text-white text-xs font-semibold py-2 hover:bg-[#163a66] cursor-pointer"
                >
                  Assign Product
                </button>
              </form>

              <div className="divide-y divide-slate-100 text-xs">
                {assignments.map((a) => (
                  <div key={a.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-900">{a.products?.name}</span>
                      <span className="ml-2 text-slate-400 font-mono">{a.products?.product_code}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-semibold text-emerald-700">
                        {a.school_price ? formatCurrency(a.school_price) : 'Standard Price'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveAssignment(a.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
