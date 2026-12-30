import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, Phone, Mail, MapPin, ShieldCheck, ChevronDown } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

const CATEGORY_LINKS = [
  { to: '/school-uniforms', label: 'School Uniforms' },
  { to: '/sports-uniforms', label: 'Sports Uniforms' },
  { to: '/t-shirts', label: 'T-Shirts' },
  { to: '/trousers', label: 'Trousers' },
  { to: '/tracksuits', label: 'Tracksuits' },
  { to: '/school-ties', label: 'School Ties' },
  { to: '/accessories', label: 'Accessories' },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <div className="bg-[#0F2A4A] text-slate-200 text-xs py-2 px-4 hidden sm:block">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p className="font-medium">
            Every School. Every Uniform. One Place. — Direct Institutional Supply Across India
          </p>
          <div className="flex items-center gap-5">
            <a href="tel:+919876543210" className="inline-flex items-center gap-1.5 hover:text-amber-400">
              <Phone className="w-3.5 h-3.5" /> +91 98765 43210
            </a>
            <a href="mailto:sales@uniformsetu.com" className="inline-flex items-center gap-1.5 hover:text-amber-400">
              <Mail className="w-3.5 h-3.5" /> sales@uniformsetu.com
            </a>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="shrink-0">
            <BrandLogo variant="dark" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-700">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                isActive ? 'text-[#0F2A4A] font-semibold' : 'hover:text-[#0F2A4A]'
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/products"
              className={({ isActive }) =>
                isActive ? 'text-[#0F2A4A] font-semibold' : 'hover:text-[#0F2A4A]'
              }
            >
              All Products
            </NavLink>

            <div
              className="relative"
              onMouseEnter={() => setCollectionsOpen(true)}
              onMouseLeave={() => setCollectionsOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCollectionsOpen((v) => !v)}
                className="inline-flex items-center gap-1 hover:text-[#0F2A4A] py-2 cursor-pointer"
              >
                Collections <ChevronDown className="w-4 h-4" />
              </button>
              {collectionsOpen && (
                <div className="absolute left-0 top-full w-56 rounded-xl bg-white shadow-xl border border-slate-200 py-2 z-50">
                  {CATEGORY_LINKS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setCollectionsOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0F2A4A]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <NavLink
              to="/about"
              className={({ isActive }) =>
                isActive ? 'text-[#0F2A4A] font-semibold' : 'hover:text-[#0F2A4A]'
              }
            >
              About Us
            </NavLink>
            <NavLink
              to="/contact"
              className={({ isActive }) =>
                isActive ? 'text-[#0F2A4A] font-semibold' : 'hover:text-[#0F2A4A]'
              }
            >
              Contact Us
            </NavLink>
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            <Link
              to="/contact"
              className="px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 transition"
            >
              Bulk Enquiry
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-100 transition"
            >
              <ShieldCheck className="w-4 h-4 text-[#0F2A4A]" />
              Admin CRM
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="block py-2 font-medium">
              Home
            </Link>
            <Link to="/products" onClick={() => setMobileOpen(false)} className="block py-2 font-medium">
              All Products
            </Link>
            <div className="pl-3 border-l-2 border-slate-200 space-y-1">
              {CATEGORY_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="block py-1.5 text-sm text-slate-600"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="block py-2 font-medium">
              About Us
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="block py-2 font-medium">
              Contact Us
            </Link>
            <div className="pt-3 flex gap-2">
              <Link
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-amber-600 text-white text-sm font-semibold"
              >
                Bulk Enquiry
              </Link>
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl border border-slate-300 text-sm font-medium"
              >
                Admin CRM
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Professional Footer */}
      <footer className="bg-[#0F2A4A] text-slate-300 pt-14 pb-8 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <BrandLogo variant="light" showTagline />
            <p className="text-sm text-slate-300 mt-4 leading-relaxed">
              Trusted institutional school uniform partner delivering durable, colorfast, and comfortable uniforms for schools, colleges, and sports academies.
            </p>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Collections</h3>
            <ul className="space-y-2 text-sm">
              {CATEGORY_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-amber-400 transition">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Company</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-amber-400 transition">
                  About UniformSetu
                </Link>
              </li>
              <li>
                <Link to="/products" className="hover:text-amber-400 transition">
                  Product Catalog
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-amber-400 transition">
                  Bulk & School Enquiry
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-amber-400 transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-amber-400 transition">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Contact Us</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-1" />
                <span>Central Warehouse & Dispatch Hub, Industrial Textile Estate, India</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                <a href="tel:+919876543210" className="hover:text-amber-400">
                  +91 98765 43210
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                <a href="mailto:sales@uniformsetu.com" className="hover:text-amber-400">
                  sales@uniformsetu.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-6 border-t border-slate-700/70 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} UniformSetu. All rights reserved.</p>
          <p>Every School. Every Uniform. One Place.</p>
        </div>
      </footer>
    </div>
  );
}
