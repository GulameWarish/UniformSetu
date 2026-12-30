import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Layers,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { usePublicCatalog } from '../../hooks/usePublicCatalog';
import { PublicProductCard } from '../../components/PublicProductCard';
import { EnquiryForm, EnquiryModal } from '../../components/EnquiryModal';
import type { PublicProduct } from '../../types/database';

const SHOP_CATEGORIES = [
  { title: 'School Uniforms', to: '/school-uniforms', desc: 'Daily shirts, skirts & complete sets' },
  { title: 'Polo T-Shirts', to: '/t-shirts', desc: 'Breathable house & daily polos' },
  { title: 'Formal Trousers', to: '/trousers', desc: 'Stain-resistant tailored trousers' },
  { title: 'Sports Uniforms', to: '/sports-uniforms', desc: 'High-performance house jerseys' },
  { title: 'Tracksuits', to: '/tracksuits', desc: 'All-weather PT & sports tracksuits' },
  { title: 'School Ties', to: '/school-ties', desc: 'Custom woven & crested ties' },
  { title: 'Accessories', to: '/accessories', desc: 'Belts, socks, badges & blazers' },
];

export function HomePage() {
  const { products, loading } = usePublicCatalog();
  const [enquiryProduct, setEnquiryProduct] = useState<PublicProduct | null>(null);

  const featuredProducts = products.filter((p) => p.is_featured).slice(0, 4);
  const displayFeatured = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 4);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#0F2A4A] via-[#15365E] to-[#1D477A] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-semibold mb-5">
              <Sparkles className="w-3.5 h-3.5" /> Institutional & Bulk School Uniform Partner
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Every School. Every Uniform.{' '}
              <span className="text-amber-400">One Place.</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-200 max-w-xl leading-relaxed">
              UniformSetu crafts durable, colorfast, and student-friendly school uniforms, sportswear, house t-shirts, and custom accessories tailored for institutions across India.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm transition shadow-lg"
              >
                Explore Catalog <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-sm transition"
              >
                Request School Quote
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-3 gap-6 pt-8 border-t border-white/15 text-sm">
              <div>
                <p className="text-2xl font-extrabold text-amber-400">250+</p>
                <p className="text-slate-300 text-xs mt-0.5">Partner Schools</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-amber-400">22–44</p>
                <p className="text-slate-300 text-xs mt-0.5">Full Size Range</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-amber-400">100%</p>
                <p className="text-slate-300 text-xs mt-0.5">Colorfast Fabrics</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-slate-800 aspect-[4/3]">
              <img
                src="/products/red-checks-uniform.jpg"
                alt="Students in UniformSetu school uniforms"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="hidden sm:flex items-center gap-3 absolute -bottom-5 -left-5 bg-white text-slate-900 rounded-2xl p-4 shadow-xl border border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold">ISO-Grade Stitching</p>
                <p className="text-[11px] text-slate-500">Reinforced seams for daily wear</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop By Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A4A]">Shop by Category</h2>
            <p className="text-sm text-slate-600 mt-1">
              Complete institutional uniform solutions from kindergarten to senior secondary.
            </p>
          </div>
          <Link to="/products" className="text-sm font-semibold text-amber-700 hover:text-amber-800 inline-flex items-center gap-1">
            View all products <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SHOP_CATEGORIES.map((cat) => (
            <Link
              key={cat.to}
              to={cat.to}
              className="group p-5 rounded-2xl bg-white border border-slate-200 hover:border-[#0F2A4A] hover:shadow-md transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-[#0F2A4A]/5 text-[#0F2A4A] flex items-center justify-center mb-3 group-hover:bg-[#0F2A4A] group-hover:text-white transition">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 group-hover:text-[#0F2A4A]">{cat.title}</h3>
              <p className="text-xs text-slate-500 mt-1">{cat.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="bg-white py-16 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A4A]">Featured Uniforms</h2>
              <p className="text-sm text-slate-600 mt-1">
                Our most requested school uniform essentials, ready for custom school branding.
              </p>
            </div>
            <Link to="/products" className="text-sm font-semibold text-[#0F2A4A] hover:underline">
              Browse Full Catalog →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-80 rounded-2xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : displayFeatured.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {displayFeatured.map((product) => (
                <PublicProductCard
                  key={product.id}
                  product={product}
                  onEnquire={(p) => setEnquiryProduct(p)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
              <p className="font-medium">Published products from the UniformSetu catalog will appear here.</p>
              <Link to="/contact" className="inline-block mt-3 text-sm font-semibold text-[#0F2A4A] underline">
                Contact us for custom school uniform samples
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* School & Sportswear Collections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="rounded-3xl bg-[#0F2A4A] text-white p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Academic Collection
            </span>
            <h3 className="text-2xl font-extrabold mt-2">School Uniform Collections</h3>
            <p className="text-sm text-slate-300 mt-3 leading-relaxed">
              Formal shirts, pleated skirts, adjustable-waist trousers, blazers, and custom woven ties engineered for neatness from morning assembly to the final bell.
            </p>
          </div>
          <div className="mt-6">
            <Link
              to="/school-uniforms"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0F2A4A] text-sm font-bold hover:bg-amber-400 transition"
            >
              View School Uniforms <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="rounded-3xl bg-amber-50 border border-amber-200 p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Active & House Wear
            </span>
            <h3 className="text-2xl font-extrabold text-[#0F2A4A] mt-2">Sportswear Collections</h3>
            <p className="text-sm text-slate-700 mt-3 leading-relaxed">
              Breathable pique polo t-shirts, moisture-wicking house jerseys, and durable micro-peach tracksuits designed for PT, sports day, and inter-school tournaments.
            </p>
          </div>
          <div className="mt-6">
            <Link
              to="/sports-uniforms"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2A4A] text-white text-sm font-bold hover:bg-[#163a66] transition"
            >
              View Sportswear <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Why Choose Us & Quality Fabric Info */}
      <section className="bg-slate-100 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A4A]">
              Why Schools Trust UniformSetu
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Quality fabrics, consistent sizing, and reliable year-round inventory.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200">
              <Award className="w-8 h-8 text-amber-600 mb-3" />
              <h3 className="font-bold text-slate-900">Premium Combed & Poly-Cotton</h3>
              <p className="text-sm text-slate-600 mt-2">
                Low-pilling, pre-shrunk, breathable fabrics that retain color and crispness even after 100+ washes.
              </p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mb-3" />
              <h3 className="font-bold text-slate-900">Standardized Size Grading</h3>
              <p className="text-sm text-slate-600 mt-2">
                Exact size consistency from Size 22 to Size 40+ so parents and schools reorder with complete confidence.
              </p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200">
              <Truck className="w-8 h-8 text-[#0F2A4A] mb-3" />
              <h3 className="font-bold text-slate-900">Centralized Dispatch Reliability</h3>
              <p className="text-sm text-slate-600 mt-2">
                Streamlined warehouse fulfillment for bulk academic-session deliveries and mid-year replenishments.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Enquiry CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-5 gap-10 items-start">
          <div className="lg:col-span-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
              <PhoneCall className="w-4 h-4" /> Bulk & Institutional Orders
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A4A] mt-2">
              Need Custom Uniforms for Your School?
            </h2>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">
              Share your school’s uniform requirements, fabric preferences, and estimated student count. We’ll prepare fabric swatches and institutional pricing.
            </p>
            <div className="mt-6 space-y-2 text-sm text-slate-700">
              <p><strong>Phone:</strong> +91 98765 43210</p>
              <p><strong>Email:</strong> sales@uniformsetu.com</p>
              <p><strong>Hours:</strong> Mon–Sat, 9:30 AM – 6:30 PM IST</p>
            </div>
          </div>

          <div className="lg:col-span-3">
            <EnquiryForm />
          </div>
        </div>
      </section>

      <EnquiryModal
        isOpen={Boolean(enquiryProduct)}
        onClose={() => setEnquiryProduct(null)}
        productName={enquiryProduct?.name}
      />
    </div>
  );
}
