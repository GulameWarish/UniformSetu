import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

export function CollectionShowcase() {
  return (
    <section className="relative py-24 sm:py-32 overflow-hidden bg-[#12060b]">
      {/* Cinematic Parallax Background */}
      <motion.div
        initial={{ scale: 1.08 }}
        whileInView={{ scale: 1 }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
        viewport={{ once: true }}
        className="absolute inset-0"
      >
        <img
          src="/products/red-checks-uniform.jpg"
          alt="Designed for Every School Day"
          className="w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090406] via-[#260814]/85 to-[#090406]/70" />
      </motion.div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-7 space-y-6"
        >
          <span className="text-xs uppercase tracking-[0.28em] text-amber-300 font-semibold">
            Editorial Campaign 2026
          </span>
          <h2 className="font-editorial text-4xl sm:text-6xl font-semibold text-white leading-[1.08]">
            Designed for Every <span className="italic text-amber-300">School Day</span>
          </h2>
          <p className="text-sm sm:text-base text-stone-300 max-w-xl leading-relaxed">
            Comfort, durability and identity — uniforms crafted for students and institutions. From crisp morning assemblies to active sports fields, every stitch is built to last.
          </p>

          <div className="flex flex-wrap gap-4 pt-2">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 text-white text-xs font-semibold tracking-wide hover:brightness-110 transition shadow-xl"
            >
              Explore Collections <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#bulk-enquiry"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-white/25 bg-white/5 text-white text-xs font-semibold tracking-wide hover:bg-white/15 transition"
            >
              Request School Catalogue
            </a>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="lg:col-span-5 grid grid-cols-2 gap-4"
        >
          <div className="rounded-2xl overflow-hidden border border-white/15 aspect-[3/4] shadow-2xl translate-y-4">
            <img src="/products/green-checks-uniform.jpg" alt="Green Checks Uniform" className="w-full h-full object-cover" />
          </div>
          <div className="rounded-2xl overflow-hidden border border-white/15 aspect-[3/4] shadow-2xl -translate-y-4">
            <img src="/products/pink-polo-tshirt.jpg" alt="Pink Polo Uniform" className="w-full h-full object-cover" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
