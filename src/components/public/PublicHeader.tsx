import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, Search, User, ShoppingBag, Trash2 } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { useEnquiryBag } from '../../context/EnquiryBagContext';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/#the-rack', label: 'The Rack' },
  { to: '/products', label: 'Collections' },
  { to: '/school-uniforms', label: 'School Uniforms' },
  { to: '/sports-uniforms', label: 'Sportswear' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function PublicHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const { items, isOpen, setIsOpen, removeItem, clearBag, totalCount } = useEnquiryBag();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearchOpen(false);
    navigate(`/products?q=${encodeURIComponent(searchTerm.trim())}`);
    setSearchTerm('');
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-[#0d070a]/90 backdrop-blur-md border-b border-white/10 shadow-lg'
            : 'bg-gradient-to-b from-black/75 to-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandLogo variant="light" showTagline />
          </Link>

          <nav className="hidden xl:flex items-center gap-6 text-[13px] font-medium tracking-wide text-stone-200">
            {NAV_LINKS.map((item) =>
              item.to.includes('#') ? (
                <a
                  key={item.to}
                  href={item.to}
                  className="hover:text-amber-300 transition-colors whitespace-nowrap"
                >
                  {item.label}
                </a>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `whitespace-nowrap transition-colors ${
                      isActive ? 'text-amber-300 font-semibold' : 'hover:text-amber-300'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 rounded-full text-stone-200 hover:text-amber-300 hover:bg-white/10 transition cursor-pointer"
              aria-label="Search uniforms"
            >
              <Search className="w-4 h-4" />
            </button>

            <Link
              to="/admin"
              className="p-2 rounded-full text-stone-200 hover:text-amber-300 hover:bg-white/10 transition"
              aria-label="Admin Account"
              title="Admin CRM"
            >
              <User className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="relative p-2 rounded-full text-stone-200 hover:text-amber-300 hover:bg-white/10 transition cursor-pointer"
              aria-label="Enquiry Bag"
            >
              <ShoppingBag className="w-4 h-4" />
              {totalCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {totalCount}
                </span>
              )}
            </button>

            <Link
              to="/contact"
              className="hidden sm:inline-flex items-center px-4 py-1.5 rounded-full border border-amber-400/50 bg-white/5 text-xs font-semibold text-amber-200 hover:bg-amber-400 hover:text-black transition whitespace-nowrap"
            >
              School Bulk Enquiry
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="xl:hidden p-2 rounded-lg text-stone-200 hover:bg-white/10"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="xl:hidden bg-[#12070c]/95 backdrop-blur-xl border-t border-white/10 px-6 py-5 space-y-3 text-sm">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block py-1.5 text-stone-200 hover:text-amber-300 font-medium"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-3 border-t border-white/10 flex gap-3">
              <Link
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 text-white text-xs font-semibold"
              >
                School Bulk Enquiry
              </Link>
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-2.5 rounded-full border border-white/20 text-xs font-medium text-stone-200"
              >
                Admin
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-28 px-4">
          <div className="max-w-xl w-full bg-[#1a0910] border border-white/15 rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs uppercase tracking-widest text-amber-300 font-semibold">
                Search UniformSetu Catalog
              </span>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                autoFocus
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search polo, checks uniform, tracksuit, school tie..."
                className="flex-1 bg-black/50 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 text-white text-sm font-semibold cursor-pointer"
              >
                Search
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Enquiry Bag Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#16070d] border-l border-white/10 text-white h-full flex flex-col p-6">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div>
                <h2 className="font-editorial text-2xl font-semibold">Enquiry Bag</h2>
                <p className="text-xs text-stone-400">Selected uniforms for institutional quote</p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-stone-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {items.length === 0 ? (
                <div className="text-center py-16 text-stone-400 text-sm">
                  Your enquiry bag is empty. Select any garment from The Rack to add it here.
                </div>
              ) : (
                items.map((item) => {
                  const img = item.product.product_images?.[0]?.image_url;
                  return (
                    <div
                      key={`${item.product.id}-${item.size}-${item.color}`}
                      className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
                    >
                      {img && (
                        <img
                          src={img}
                          alt={item.product.name}
                          className="w-14 h-16 object-cover rounded-lg shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{item.product.name}</p>
                        <p className="text-xs text-stone-400">
                          Size {item.size} • {item.color} • Qty: {item.quantity}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.product.id, item.size, item.color)}
                        className="p-1.5 text-stone-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {items.length > 0 && (
              <div className="pt-4 border-t border-white/10 space-y-2">
                <Link
                  to="/contact"
                  onClick={() => setIsOpen(false)}
                  className="block w-full text-center py-3 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 text-white text-sm font-semibold"
                >
                  Proceed to Institutional Quote
                </Link>
                <button
                  type="button"
                  onClick={clearBag}
                  className="w-full py-2 text-xs text-stone-400 hover:text-white"
                >
                  Clear Bag
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
