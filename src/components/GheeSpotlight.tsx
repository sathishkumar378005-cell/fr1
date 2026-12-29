import { motion } from 'framer-motion';
import { Award, ShieldCheck, ShoppingBag, Sparkles } from 'lucide-react';
import { MEDIA, PRODUCTS, Product } from '../data/catalog';

interface GheeSpotlightProps {
  onAddToCart: (product: Product, variantIndex: number) => void;
}

const GHEE_POINTS = [
  {
    title: 'Small-Batch Slow Clarified',
    body: 'Gentle flame simmering builds that unmistakable festive aroma and golden colour without scorching.',
  },
  {
    title: 'Classic Grainy Danedar',
    body: 'Naturally crystalline golden texture that melts warmly over steamed rice, sambar, and hot dosas.',
  },
  {
    title: '100% Pure, Zero Adulteration',
    body: 'No vegetable oils, no dalda, no artificial essence — tested every lot for honest household purity.',
  },
];

export function GheeSpotlight({ onAddToCart }: GheeSpotlightProps) {
  const gheeProduct = PRODUCTS.find((p) => p.id === 'pure-ghee')!;

  return (
    <section
      id="ghee"
      className="relative overflow-hidden bg-gradient-to-br from-[#FBF4E4] via-[#F6E8CC] to-[#EFE0BE] py-20 sm:py-28"
    >
      {/* Subtle warm radial glow */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#E5AA3E]/20 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.75 }}
            className="lg:col-span-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C6831E]/35 bg-[#FAF6EE]/80 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[#965710]">
              <Award className="h-3.5 w-3.5" /> Pantry Gold · Now Available
            </span>

            <h2 className="mt-4 font-display text-4xl font-normal leading-[1.06] text-[#1B3022] sm:text-5xl">
              Pure golden ghee, made the patient way.
            </h2>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4F4336]">
              When you visit Latha Oil Mill to pick up your freshly pressed oils or purified seeds,
              add a jar of our rich, aromatic pure cow ghee — crafted with the same uncompromising
              standard of purity our customers trust for oil.
            </p>

            <div className="mt-7 space-y-4">
              {GHEE_POINTS.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-[#DFC99B]/80 bg-[#FAF6EE]/75 p-4 backdrop-blur-sm"
                >
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#965710]" />
                  <div>
                    <h3 className="font-display text-lg font-medium text-[#1B3022]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-sm text-[#5F5449]">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick size buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {gheeProduct.variants.map((variant, idx) => (
                <button
                  key={variant.label}
                  type="button"
                  onClick={() => onAddToCart(gheeProduct, idx)}
                  className="group inline-flex items-center gap-2 rounded-full border border-[#1B3022]/20 bg-[#1B3022] px-5 py-3 text-sm font-semibold text-[#FAF6EE] shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#965710]"
                >
                  <ShoppingBag className="h-4 w-4 text-[#F0C878]" />
                  <span>{variant.label}</span>
                  <span className="font-mono text-xs text-[#F5D692]">₹{variant.price}</span>
                </button>
              ))}
            </div>
          </motion.div>

          {/* Image Column */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.8 }}
            className="relative lg:col-span-6"
          >
            <div className="relative mx-auto max-w-md overflow-hidden rounded-[2.25rem] border border-[#E2CCA2] bg-[#FAF6EE] p-3 shadow-[0_30px_70px_-30px_rgba(150,87,16,0.45)]">
              <div className="relative overflow-hidden rounded-[1.75rem]">
                <img
                  src={MEDIA.pureGhee}
                  alt="Pure golden grainy cow ghee lifted on a hammered brass spoon from a clear glass jar"
                  className="aspect-[3/4] w-full object-cover transition-transform duration-700 hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1B3022]/80 via-[#1B3022]/25 to-transparent p-6 text-[#FAF6EE]">
                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#F5D692]">
                    <Sparkles className="h-3 w-3" /> Fresh Batch Jar
                  </p>
                  <p className="mt-1 font-display text-2xl">Pure Danedar Cow Ghee</p>
                  <p className="mt-0.5 text-xs text-[#EAE1CE]">
                    Pick up alongside your live oil slot or add to your basket
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
