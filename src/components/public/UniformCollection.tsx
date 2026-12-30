import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

const COLLECTIONS = [
  { title: 'Boys School Uniforms', tag: 'Shirts & Trousers', img: '/products/red-checks-uniform.jpg', to: '/school-uniforms', span: 'lg:col-span-6 lg:row-span-2' },
  { title: 'Girls School Uniforms', tag: 'Checks & Pleated Skirts', img: '/products/green-checks-uniform.jpg', to: '/school-uniforms', span: 'lg:col-span-3' },
  { title: 'House T-Shirts', tag: 'Combed Cotton Polos', img: '/products/pink-polo-tshirt.jpg', to: '/t-shirts', span: 'lg:col-span-3' },
  { title: 'Sports Uniforms', tag: 'Active House Kits', img: '/products/navy-sports-uniform.jpg', to: '/sports-uniforms', span: 'lg:col-span-3' },
  { title: 'Tracksuits', tag: 'All-Weather PT Wear', img: '/products/black-tracksuit.jpg', to: '/tracksuits', span: 'lg:col-span-3' },
  { title: 'Primary School Uniforms', tag: 'Sizes 22–28', img: '/products/yellow-sports-uniform.jpg', to: '/school-uniforms', span: 'lg:col-span-4' },
  { title: 'Secondary School Uniforms', tag: 'Sizes 30–42', img: '/products/red-sports-uniform.jpg', to: '/school-uniforms', span: 'lg:col-span-4' },
  { title: 'School Ties & Crests', tag: 'Custom Woven', img: '/products/navy-striped-tie.jpg', to: '/school-ties', span: 'lg:col-span-4' },
  { title: 'Sweaters & Winter Wear', tag: 'Fleece & Knit', img: '/products/yellow-black-tracksuit.jpg', to: '/tracksuits', span: 'lg:col-span-4' },
  { title: 'School Blazers', tag: 'Tailored Crested', img: '/products/grey-yellow-tracksuit.jpg', to: '/school-uniforms', span: 'lg:col-span-4' },
  { title: 'School Accessories', tag: 'Ties, Belts & More', img: '/products/striped-ties-collection.jpg', to: '/accessories', span: 'lg:col-span-2' },
  { title: 'Custom Institutional', tag: 'Bespoke Branding', img: '/products/maroon-velvet-tie.jpg', to: '/contact', span: 'lg:col-span-2' },
];

export function UniformCollection() {
  return (
    <section className="py-24 bg-[#0b0508]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <span className="text-xs uppercase tracking-[0.28em] text-amber-300 font-semibold">
              Editorial Categories
            </span>
            <h2 className="font-editorial text-4xl sm:text-5xl font-semibold text-white mt-2">
              Curated <span className="italic text-amber-300">Collections</span>
            </h2>
          </div>
          <Link
            to="/products"
            className="text-xs uppercase tracking-widest text-stone-300 hover:text-amber-300 inline-flex items-center gap-1.5"
          >
            View Complete Catalog <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 auto-rows-[220px]">
          {COLLECTIONS.map((col, idx) => (
            <motion.div
              key={col.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.03, duration: 0.4 }}
              className={`${col.span} group relative rounded-2xl overflow-hidden border border-white/10 bg-[#180910]`}
            >
              <Link to={col.to} className="block w-full h-full">
                <img
                  src={col.img}
                  alt={col.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <div>
                    <span className="block text-[10px] uppercase tracking-[0.2em] text-amber-300 font-semibold">
                      {col.tag}
                    </span>
                    <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-white mt-0.5">
                      {col.title}
                    </h3>
                  </div>
                  <span className="w-8 h-8 rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-white group-hover:bg-amber-400 group-hover:text-black transition">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
