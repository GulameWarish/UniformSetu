import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';

export function PublicFooter() {
  return (
    <footer className="bg-[#080406] border-t border-white/10 text-stone-300 pt-16 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <BrandLogo variant="light" showTagline />
          <p className="text-xs text-stone-400 mt-4 leading-relaxed max-w-xs">
            Institutional school uniforms, sportswear, tracksuits, and woven accessories crafted with consistent sizing and durable colorfast fabrics.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300 mb-4">
            Uniform Collections
          </h3>
          <ul className="space-y-2 text-xs text-stone-300">
            <li><Link to="/school-uniforms" className="hover:text-amber-300 transition">School Uniforms</Link></li>
            <li><Link to="/sports-uniforms" className="hover:text-amber-300 transition">Sports Uniforms</Link></li>
            <li><Link to="/t-shirts" className="hover:text-amber-300 transition">House Polo T-Shirts</Link></li>
            <li><Link to="/tracksuits" className="hover:text-amber-300 transition">Tracksuits</Link></li>
            <li><Link to="/school-ties" className="hover:text-amber-300 transition">School Ties & Crests</Link></li>
            <li><Link to="/accessories" className="hover:text-amber-300 transition">Accessories</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300 mb-4">
            Quick Links
          </h3>
          <ul className="space-y-2 text-xs text-stone-300">
            <li><Link to="/products" className="hover:text-amber-300 transition">The Uniform Rack</Link></li>
            <li><Link to="/about" className="hover:text-amber-300 transition">Brand Story</Link></li>
            <li><Link to="/contact" className="hover:text-amber-300 transition">Institutional Enquiries</Link></li>
            <li><Link to="/privacy-policy" className="hover:text-amber-300 transition">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-amber-300 transition">Terms & Conditions</Link></li>
            <li><Link to="/admin" className="hover:text-amber-300 transition">Admin CRM Portal</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300 mb-4">
            Institutional Enquiries
          </h3>
          <ul className="space-y-3 text-xs text-stone-300">
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-rose-400 shrink-0" />
              <a href="tel:+919525532562" className="hover:text-amber-300">+91 9525532562</a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-rose-400 shrink-0" />
              <a href="mailto:gulamewarish777@gmail.com" className="hover:text-amber-300">
                gulamewarish777@gmail.com
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>Patna, Bihar, India</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-stone-500">
        <p>© {new Date().getFullYear()} UniformSetu. All rights reserved.</p>
        <p className="font-editorial italic text-sm text-stone-400">
          Every School. Every Uniform. One Place.
        </p>
      </div>
    </footer>
  );
}
