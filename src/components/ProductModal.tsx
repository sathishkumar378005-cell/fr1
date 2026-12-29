import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarClock, CheckCircle2, Info, ShoppingBag, Sparkles, X } from 'lucide-react';
import { Product } from '../data/catalog';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, variantIndex: number) => void;
  onBookForProduct: (seedId: string, roast?: 'Raw' | 'Roasted') => void;
}

export function ProductModal({
  product,
  onClose,
  onAddToCart,
  onBookForProduct,
}: ProductModalProps) {
  const [variantIdx, setVariantIdx] = useState(0);

  if (!product) return null;

  const safeIdx = variantIdx < product.variants.length ? variantIdx : 0;
  const activeVariant = product.variants[safeIdx];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#132218]/65 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.3 }}
          className="relative z-10 grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-[2rem] border border-[#DFD3BE] bg-[#FAF6EE] shadow-2xl md:grid-cols-12"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-[#DFD3BE] bg-[#FAF6EE]/90 text-[#1B3022] backdrop-blur-sm transition hover:bg-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>

          <div className="bg-[#ECE3D3] md:col-span-5">
            <img
              src={product.image}
              alt={product.name}
              className="h-72 w-full object-cover md:h-full"
            />
          </div>

          <div className="p-6 sm:p-8 md:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B3022]/8 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#965710]">
              <Sparkles className="h-3 w-3" /> {product.badge}
            </span>

            <h3 className="mt-3 font-display text-3xl text-[#1B3022]">{product.name}</h3>
            <p className="text-sm font-medium text-[#965710]">{product.subtitle}</p>
            <p className="mt-3 text-sm leading-relaxed text-[#5F5449]">{product.description}</p>
            <p className="mt-2 text-xs italic text-[#736455]">{product.originNote}</p>

            {product.category === 'sesame' || product.id === 'sesame-oil' ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#D89B22]/50 bg-[#FBF2DC] px-3.5 py-2.5 text-xs text-[#4D3A1F]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#965710]" />
                <span>
                  Pressed strictly <strong>raw</strong> (no roasted sesame) with{' '}
                  <strong>10% stone jaggery</strong>. Live extraction takes{' '}
                  <strong>17 mins per 15 kg</strong>.
                </span>
              </div>
            ) : null}

            <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {product.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2 text-xs text-[#211A14]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C6831E]" />
                  {h}
                </li>
              ))}
            </ul>

            <div className="mt-5 rounded-2xl border border-[#E5DAC8] bg-[#F2EAE0] p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#965710]">
                Best Used For
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.bestFor.map((use) => (
                  <span
                    key={use}
                    className="rounded-full bg-[#FAF6EE] px-3 py-1 text-xs font-medium text-[#1B3022]"
                  >
                    {use}
                  </span>
                ))}
              </div>
            </div>

            {product.varietyTags && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#1B3022]">Varieties:</span>
                {product.varietyTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#DFD3BE] bg-white px-3 py-1 text-xs font-medium text-[#5F5449]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {product.variants.map((v, idx) => (
                <button
                  key={v.label}
                  type="button"
                  onClick={() => setVariantIdx(idx)}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    safeIdx === idx
                      ? 'border-[#1B3022] bg-[#1B3022] text-[#FAF6EE]'
                      : 'border-[#DFD3BE] bg-white text-[#1B3022]'
                  }`}
                >
                  {v.label} · ₹{v.price}
                </button>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, safeIdx);
                  onClose();
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1B3022] px-6 py-3.5 text-sm font-semibold text-[#FAF6EE] transition hover:bg-[#965710]"
              >
                <ShoppingBag className="h-4 w-4 text-[#F0C878]" />
                Add · ₹{activeVariant.price}
              </button>

              {product.pressable && product.pressSeedId && (
                <button
                  type="button"
                  onClick={() => {
                    onBookForProduct(product.pressSeedId!, product.pressRoast);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-[#C6831E] bg-[#C6831E]/12 px-5 py-3.5 text-sm font-semibold text-[#965710] transition hover:bg-[#C6831E] hover:text-white"
                >
                  <CalendarClock className="h-4 w-4" />
                  Book Live (15–500 kg)
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
