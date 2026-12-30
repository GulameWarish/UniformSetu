import { motion } from 'framer-motion';

const PILLARS = [
  { num: '01', title: 'Quality Fabrics', desc: 'Combed cotton piques, breathable poly-cotton shirting, and stain-resistant suiting built for daily wash cycles.' },
  { num: '02', title: 'Comfortable Everyday Wear', desc: 'Skin-friendly, lightweight weaves engineered for active students from morning assembly to afternoon sports.' },
  { num: '03', title: 'Durable Stitching', desc: 'Reinforced seams, bar-tacked pockets, and colorfast dyes that hold their structure term after term.' },
  { num: '04', title: 'Consistent Sizing', desc: 'Standardized grading across Sizes 22 to 44 so reorders always match your school’s exact fit.' },
  { num: '05', title: 'Institutional Bulk Supply', desc: 'Centralized fulfillment and organized size-wise packing for smooth academic-session distribution.' },
  { num: '06', title: 'Custom School Branding', desc: 'Precision pocket crest embroidery, custom-woven striped ties, and house-color trims tailored to your school.' },
];

export function BrandStory() {
  return (
    <section className="py-24 bg-[#0d0609] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-14">
          <span className="text-xs uppercase tracking-[0.28em] text-amber-300 font-semibold">
            The UniformSetu Standard
          </span>
          <h2 className="font-editorial text-4xl sm:text-5xl font-semibold text-white mt-2">
            Crafted for <span className="italic text-amber-300">Identity & Endurance</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {PILLARS.map((p, idx) => (
            <motion.div
              key={p.num}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.05 }}
              className="p-7 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-amber-400/40 transition"
            >
              <span className="font-editorial text-2xl italic text-amber-300">{p.num}</span>
              <h3 className="text-lg font-semibold text-white mt-2">{p.title}</h3>
              <p className="text-xs text-stone-400 mt-2 leading-relaxed">{p.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
