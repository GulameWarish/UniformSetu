import { Award, CheckCircle2, Factory, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-700">About UniformSetu</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2A4A] mt-2">
          Every School. Every Uniform. One Place.
        </h1>
        <p className="text-slate-600 mt-4 leading-relaxed text-base">
          UniformSetu is a dedicated school uniform manufacturing and institutional supply partner. We bridge the gap between textile precision and school administration needs—delivering consistent sizing, breathable fabrics, and dependable year-round stock availability.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <Factory className="w-8 h-8 text-[#0F2A4A] mb-3" />
          <h2 className="font-bold text-lg text-slate-900">Centralized Quality Control</h2>
          <p className="text-sm text-slate-600 mt-2">
            Every shirt, trouser, polo, and tracksuit passes multi-stage stitching, colorfastness, and size-grading inspection at our central facility.
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <Users className="w-8 h-8 text-amber-600 mb-3" />
          <h2 className="font-bold text-lg text-slate-900">Built for Institutions</h2>
          <p className="text-sm text-slate-600 mt-2">
            We partner directly with school managements, trusts, and uniform distributors to guarantee timely academic-session dispatches.
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <Award className="w-8 h-8 text-emerald-600 mb-3" />
          <h2 className="font-bold text-lg text-slate-900">Comfort-First Fabrics</h2>
          <p className="text-sm text-slate-600 mt-2">
            From summer-friendly combed cotton polos to winter wool-blend sweaters, our garments are engineered for active school days.
          </p>
        </div>
      </div>

      <div className="bg-[#0F2A4A] text-white rounded-3xl p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-bold">Partner with UniformSetu for the Upcoming Session</h2>
          <ul className="mt-3 space-y-1.5 text-sm text-slate-300">
            <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-amber-400" /> Custom school crest embroidery & woven ties</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-amber-400" /> Dedicated school-wise pricing & size matrices</li>
          </ul>
        </div>
        <Link
          to="/contact"
          className="px-6 py-3.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm hover:bg-amber-600 transition shrink-0"
        >
          Contact Our Team
        </Link>
      </div>
    </div>
  );
}
