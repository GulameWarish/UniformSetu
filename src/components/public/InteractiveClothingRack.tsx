import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { PublicProduct } from '../../types/database';
import { formatCurrency } from '../../lib/utils';

interface RackProductProps {
  product: PublicProduct;
  offset: number;
  onSelect: () => void;
}

export function RackProduct({ product, offset, onSelect }: RackProductProps) {
  const isCenter = offset === 0;
  const img = product.product_images?.find((i) => i.is_primary) ?? product.product_images?.[0];

  // Perspective depth & spacing along the horizontal rail
  const xPercent = offset * 105;
  const scale = isCenter ? 1.08 : Math.max(0.68, 0.86 - Math.abs(offset) * 0.1);
  const opacity = isCenter ? 1 : Math.max(0.35, 0.82 - Math.abs(offset) * 0.22);
  const zIndex = 30 - Math.abs(offset) * 5;

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      initial={false}
      animate={{
        x: `${xPercent}%`,
        scale,
        opacity,
      }}
      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      style={{ zIndex }}
      className="absolute left-1/2 -translate-x-1/2 top-0 flex flex-col items-center focus:outline-none cursor-pointer group"
      aria-label={`Select ${product.name}`}
    >
      {/* Realistic metallic hanger hook & shoulders */}
      <div className="flex flex-col items-center -mb-2 z-10 pointer-events-none">
        <div className="w-3 h-4 border-t-2 border-l-2 border-r-2 border-amber-200/80 rounded-t-full" />
        <div className="w-24 sm:w-28 h-3 border-t-2 border-stone-300/75 rounded-t-[100%]" />
      </div>

      {/* Hanging Garment Card */}
      <div
        className={`relative w-44 sm:w-56 md:w-64 aspect-[3/4] rounded-xl overflow-hidden transition-shadow duration-300 ${
          isCenter
            ? 'ring-2 ring-amber-300/70 shadow-[0_28px_70px_-10px_rgba(234,88,12,0.45)]'
            : 'ring-1 ring-white/15 shadow-xl group-hover:ring-white/40'
        } bg-[#1c0c13]`}
      >
        {img ? (
          <img
            src={img.image_url}
            alt={product.name}
            className="w-full h-full object-cover object-top"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-stone-500 text-xs">
            UniformSetu
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
        {isCenter && (
          <span className="absolute bottom-3 left-3 right-3 text-left text-[11px] font-medium text-amber-200/90 tracking-wide uppercase">
            {product.categories?.name || product.product_type}
          </span>
        )}
      </div>
    </motion.button>
  );
}

interface InteractiveClothingRackProps {
  products: PublicProduct[];
  onExploreProduct: (product: PublicProduct) => void;
}

const RACK_TABS = ['All', 'School Uniform', 'Polo T-Shirts', 'Sports Uniform', 'Track Suit', 'School Tie'];

export function InteractiveClothingRack({ products, onExploreProduct }: InteractiveClothingRackProps) {
  const [activeTab, setActiveTab] = useState('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const rackProducts = useMemo(() => {
    if (activeTab === 'All') return products;
    return products.filter(
      (p) =>
        (p.categories?.name ?? '').toLowerCase().includes(activeTab.toLowerCase()) ||
        (p.product_type ?? '').toLowerCase().includes(activeTab.toLowerCase())
    );
  }, [products, activeTab]);

  useEffect(() => {
    setActiveIndex(0);
  }, [activeTab]);

  const count = rackProducts.length;
  const safeIndex = count > 0 ? ((activeIndex % count) + count) % count : 0;
  const selected = rackProducts[safeIndex];

  const prev = () => setActiveIndex((i) => (i - 1 + count) % count);
  const next = () => setActiveIndex((i) => (i + 1) % count);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!selected) return null;

  const variants = selected.public_catalog_variants ?? [];
  const prices = variants.map((v) => v.selling_price).filter((n) => n > 0);
  const minPrice = prices.length > 0 ? Math.min(...prices) : null;
  const colors = Array.from(new Set(variants.map((v) => v.color)));
  const sizes = Array.from(new Set(variants.map((v) => v.size)));

  return (
    <section
      id="the-rack"
      className="relative min-h-[92vh] pt-24 pb-16 overflow-hidden bg-[radial-gradient(ellipse_at_top,#4c0d24_0%,#1c0610_45%,#090507_100%)]"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        if (dx > 45) prev();
        else if (dx < -45) next();
        touchStartX.current = null;
      }}
    >
      {/* Warm Sunset Ambient Glow */}
      <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 w-[680px] h-[340px] rounded-full bg-gradient-to-r from-rose-600/25 via-amber-500/20 to-fuchsia-600/20 blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Heading */}
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.28em] text-amber-300/90 font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> Curated Institutional Wardrobe
          </span>
          <h1 className="font-editorial text-4xl sm:text-6xl font-semibold tracking-tight text-white mt-2">
            THE UNIFORM <span className="italic text-amber-300">RACK</span>
          </h1>
          <p className="text-xs sm:text-sm text-stone-300 mt-2">
            Every School. Every Uniform. One Place. — Select any garment along the rail to inspect fabric, sizes & institutional pricing.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-7 flex items-center justify-center gap-2 flex-wrap">
          {RACK_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                activeTab === tab
                  ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-lg'
                  : 'bg-white/5 border border-white/15 text-stone-300 hover:bg-white/10'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Horizontal Metallic Clothing Rail */}
        <div className="relative mt-10">
          {/* The Rail Bar */}
          <div className="h-1.5 w-full rounded-full bg-gradient-to-r from-transparent via-stone-300/70 to-transparent shadow-[0_2px_12px_rgba(255,255,255,0.25)]" />

          {/* Hanging Garments Stage */}
          <div className="relative h-[300px] sm:h-[360px] md:h-[400px] mt-1 overflow-hidden">
            {rackProducts.map((prod, idx) => {
              let offset = idx - safeIndex;
              if (count > 4) {
                if (offset > count / 2) offset -= count;
                if (offset < -count / 2) offset += count;
              }
              if (Math.abs(offset) > 3) return null;
              return (
                <RackProduct
                  key={prod.id}
                  product={prod}
                  offset={offset}
                  onSelect={() => {
                    if (offset === 0) onExploreProduct(prod);
                    else setActiveIndex(idx);
                  }}
                />
              );
            })}
          </div>

          {/* Left / Right Rack Controls */}
          <button
            type="button"
            onClick={prev}
            aria-label="Previous garment"
            className="absolute left-1 sm:left-4 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white hover:bg-amber-400 hover:text-black transition flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next garment"
            className="absolute right-1 sm:right-4 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white hover:bg-amber-400 hover:text-black transition flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Selected Garment Details Bar */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="mt-6 max-w-4xl mx-auto rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/15 p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-[11px] uppercase tracking-[0.2em] text-amber-300 font-semibold">
                  {selected.categories?.name || selected.product_type}
                </span>
                {minPrice !== null && (
                  <span className="text-sm font-bold text-white bg-white/10 px-3 py-0.5 rounded-full">
                    Starting {formatCurrency(minPrice)}
                  </span>
                )}
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
                {selected.name}
              </h2>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-stone-300">
                {colors.length > 0 && (
                  <span>
                    <strong className="text-stone-400">Colors:</strong> {colors.join(', ')}
                  </span>
                )}
                {sizes.length > 0 && (
                  <span>
                    <strong className="text-stone-400">Sizes:</strong> {sizes.join(', ')}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <button
                type="button"
                onClick={() => onExploreProduct(selected)}
                className="flex-1 md:flex-none px-6 py-3 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 text-white text-xs font-semibold tracking-wide hover:brightness-110 transition shadow-lg cursor-pointer"
              >
                Explore Product
              </button>
              <span className="text-xs text-stone-400 font-mono">
                {safeIndex + 1} / {count}
              </span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
