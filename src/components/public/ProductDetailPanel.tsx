import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, ShoppingBag, MessageSquare, ArrowUpRight, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import type { PublicProduct } from '../../types/database';
import { formatCurrency } from '../../lib/utils';
import { useEnquiryBag } from '../../context/EnquiryBagContext';
import { useToast } from '../../context/ToastContext';

interface ProductDetailPanelProps {
  product: PublicProduct | null;
  onClose: () => void;
  onRequestQuote: (product: PublicProduct) => void;
}

export function ProductDetailPanel({ product, onClose, onRequestQuote }: ProductDetailPanelProps) {
  const { addItem, setIsOpen: openBag } = useEnquiryBag();
  const { showToast } = useToast();

  const images = product?.product_images ?? [];
  const variants = product?.public_catalog_variants ?? [];
  const sizes = Array.from(new Set(variants.map((v) => v.size)));
  const colors = Array.from(new Set(variants.map((v) => v.color)));

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>(sizes[0] || 'Standard');
  const [selectedColor, setSelectedColor] = useState<string>(colors[0] || 'Standard');
  const [qty, setQty] = useState(25);

  if (!product) return null;

  const activeImg = selectedImage || images.find((i) => i.is_primary)?.image_url || images[0]?.image_url;
  const activeVariant =
    variants.find((v) => v.size === selectedSize && v.color === selectedColor) ?? variants[0];

  const handleAddToEnquiry = () => {
    addItem({
      product,
      size: selectedSize || sizes[0] || 'Standard',
      color: selectedColor || colors[0] || 'Standard',
      quantity: qty,
    });
    showToast(`${product.name} added to Enquiry Bag`, 'success');
    onClose();
    openBag(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-6 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative max-w-5xl w-full rounded-3xl overflow-hidden shadow-2xl border border-white/15 grid grid-cols-1 lg:grid-cols-12 bg-[#14070c]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product detail"
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-black/60 text-white hover:bg-black flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left: Dark Studio Image Gallery */}
        <div className="lg:col-span-6 p-6 flex flex-col justify-between bg-[#14070c]">
          <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-black/40 border border-white/10">
            {activeImg ? (
              <img src={activeImg} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-stone-500 text-sm">
                No image available
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-4 flex gap-2 overflow-x-auto">
              {images.map((im) => (
                <button
                  key={im.id}
                  type="button"
                  onClick={() => setSelectedImage(im.image_url)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    activeImg === im.image_url ? 'border-amber-400' : 'border-white/15'
                  }`}
                >
                  <img src={im.image_url} alt={product.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Warm Cream / Off-White Editorial Panel */}
        <div className="lg:col-span-6 bg-[#FAF6F0] text-[#1c1316] p-6 sm:p-8 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-rose-800 font-bold">
              <span>{product.categories?.name || product.product_type}</span>
              <span className="font-mono text-stone-500">{product.product_code}</span>
            </div>

            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight text-[#1a0910]">
              {product.name}
            </h2>

            {activeVariant?.selling_price ? (
              <p className="text-xl font-bold text-[#2A0813]">
                {formatCurrency(activeVariant.selling_price)}{' '}
                <span className="text-xs font-normal text-stone-500">/ unit (institutional pricing available)</span>
              </p>
            ) : null}

            <p className="text-sm text-stone-700 leading-relaxed">
              {product.description ||
                'Comfortable, breathable and durable school uniform designed for everyday student wear.'}
            </p>

            {/* Colors */}
            {colors.length > 0 && (
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                  Available Colors
                </span>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer inline-flex items-center gap-1 ${
                        selectedColor === c
                          ? 'bg-[#2A0813] text-white border-[#2A0813]'
                          : 'bg-white text-stone-700 border-stone-300 hover:border-stone-500'
                      }`}
                    >
                      {selectedColor === c && <Check className="w-3 h-3" />}
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes */}
            {sizes.length > 0 && (
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                  Available Sizes
                </span>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSize(s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                        selectedSize === s
                          ? 'bg-[#2A0813] text-white border-[#2A0813]'
                          : 'bg-white text-stone-700 border-stone-300 hover:border-stone-500'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Fabric & Fit + Quantity */}
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-stone-200 text-xs">
              <div>
                <span className="text-stone-500 block">Fabric</span>
                <span className="font-semibold text-stone-900">{product.fabric || 'Breathable School Blend'}</span>
              </div>
              <div>
                <span className="text-stone-500 block">Fit & Care</span>
                <span className="font-semibold text-stone-900">Regular Comfort • Colorfast</span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">Enquiry Qty:</span>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                className="w-24 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-sm font-semibold"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 pt-5 border-t border-stone-200 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleAddToEnquiry}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#2A0813] text-white text-xs font-semibold hover:bg-[#410e1f] transition cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" /> Add to Enquiry
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestQuote(product);
                }}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 text-white text-xs font-semibold hover:brightness-110 transition cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" /> Request Bulk Quote
              </button>
            </div>
            <Link
              to={`/products/${product.id}`}
              onClick={onClose}
              className="flex items-center justify-center gap-1 text-xs font-semibold text-stone-600 hover:text-[#2A0813] pt-1"
            >
              View Full Product Page <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
