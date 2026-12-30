import { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import type { Customer, School } from '../../types/database';

export function CustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [search, setSearch] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [schoolInput, setSchoolInput] = useState('');
  const [address, setAddress] = useState('');

  const load = async () => {
    const [cRes, sRes] = await Promise.all([
      supabase.from('customers').select('*, schools(school_name)').order('created_at', { ascending: false }),
      supabase.from('schools').select('*').eq('is_active', true).order('school_name'),
    ]);
    setCustomers((cRes.data ?? []) as unknown as Customer[]);
    setSchools((sRes.data ?? []) as School[]);
  };

  useEffect(() => {
    load();
  }, []);

  const resolveOrCreateSchoolId = async (schoolNameText: string): Promise<string | null> => {
    const clean = schoolNameText.trim();
    if (!clean) return null;
    const existing = schools.find((s) => s.school_name.toLowerCase() === clean.toLowerCase());
    if (existing) return existing.id;

    const code = `${clean.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 5)}-${Math.floor(100 + Math.random() * 900)}`;
    const { data, error } = await supabase
      .from('schools')
      .insert({ school_name: clean, school_code: code, is_active: true })
      .select('id')
      .single();

    if (error || !data) return null;
    return data.id;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedSchoolId = await resolveOrCreateSchoolId(schoolInput);

    const { error } = await supabase.from('customers').insert({
      customer_name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || null,
      school_id: resolvedSchoolId,
      address: address.trim() || null,
    });
    if (error) showToast(error.message, 'error');
    else {
      showToast('Customer added', 'success');
      setName('');
      setPhone('');
      setEmail('');
      setSchoolInput('');
      setAddress('');
      load();
    }
  };

  const filtered = customers.filter(
    (c) =>
      c.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      (c.schools?.school_name ?? '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F2A4A]">Customer Management</h1>
        <p className="text-xs text-slate-500 mt-0.5">Maintain institutional buyers, parents, and distributor records.</p>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-6 gap-3">
        <input
          required
          placeholder="Customer Name *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <input
          required
          placeholder="Phone *"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <div>
          <input
            list="customer-schools-list"
            placeholder="Type or Select School..."
            value={schoolInput}
            onChange={(e) => setSchoolInput(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <datalist id="customer-schools-list">
            {schools.map((s) => (
              <option key={s.id} value={s.school_name} />
            ))}
          </datalist>
        </div>
        <input
          placeholder="Address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F2A4A] text-white text-xs font-semibold py-2 hover:bg-[#163a66] cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="relative max-w-sm mb-4">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>

        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Phone</th>
              <th className="px-4 py-2.5">Email</th>
              <th className="px-4 py-2.5">School</th>
              <th className="px-4 py-2.5">Address</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-2.5 font-semibold text-slate-900">{c.customer_name}</td>
                <td className="px-4 py-2.5">{c.phone}</td>
                <td className="px-4 py-2.5 text-slate-600">{c.email || '—'}</td>
                <td className="px-4 py-2.5">{c.schools?.school_name || '—'}</td>
                <td className="px-4 py-2.5 text-slate-500">{c.address || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
