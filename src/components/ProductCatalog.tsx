import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarClock, Info, ShoppingBag, Sparkles } from 'lucide-react';
import { CategoryId, PRODUCTS, Product } from '../data/catalog';

interface ProductCatalogProps {
  onAddToCart: (product: Product, variantIndex: number) => void;
  onInspectProduct: (product: Product) => void;
  onBookForProduct: (seedId: string, roast?: 'Raw' | 'Roasted') => void;
}

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'all', label: 'All Offerings' },
  { id: 'oils', label: 'Wood-Pressed Oils' },
  { id: 'groundnut', label: 'Groundnut (Raw & Roasted)' },
  { id: 'sesame', label: 'Raw Sesame (3 Types)' },
  { id: 'punnaku', label: 'Oil Cakes (Punnaku)' },
  { id: 'ghee', label: 'Pure Ghee' },
];

export function ProductCatalog({
  onAddToCart,
  onInspectProduct,
  onBookForProduct,
}: ProductCatalogProps) {
  const [activeCat, setActiveCat] = useState<CategoryId>('all');

  const filtered =
    activeCat === 'all' ? PRODUCTS : PRODUCTS.filter((p) => p.category === activeCat);

  return (
    <section id="catalog" className="paper-grain bg-[#FAF6EE] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Header + Filter Tabs */}
        <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#965710]">
              Our Pure Pantry
            </p>
            <h2 className="mt-3 font-display text-4xl font-normal leading-[1.08] text-[#1B3022] sm:text-5xl">
              Separate, honest oils, seeds &amp; golden ghee.
            </h2>
            <p className="mt-3 text-base text-[#5F5449]">
              Groundnut is offered raw &amp; roasted separately. Sesame is offered strictly raw in
              Black, White &amp; Normal varieties. Fresh <strong>Oil Cakes (Punnaku)</strong> are
              also sold separately. Tap{' '}
              <span className="font-semibold text-[#1B3022]">Book a Slot</span> to open the separate
              live pressing page.
            </p>
          </div>
        </div>

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="Filter product categories"
          className="mt-8 flex flex-wrap gap-2 rounded-2xl border border-[#DFD3BE] bg-[#F2EAE0] p-1.5 sm:inline-flex sm:rounded-full"
        >
          {CATEGORIES.map((cat) => {
            const selected = activeCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveCat(cat.id)}
                className={`relative rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  selected ? 'text-[#FAF6EE]' : 'text-[#5F5449] hover:text-[#1B3022]'
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="catalogFilterPill"
                    className="absolute inset-0 rounded-full bg-[#1B3022]"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        <motion.div
          layout
          className="mt-10 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {filtered.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
                onInspect={() => onInspectProduct(product)}
                onBookForProduct={onBookForProduct}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product, variantIndex: number) => void;
  onInspect: () => void;
  onBookForProduct: (seedId: string, roast?: 'Raw' | 'Roasted') => void;
}

function ProductCard({ product, onAddToCart, onInspect, onBookForProduct }: ProductCardProps) {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(
    product.category === 'punnaku' ? 0 : product.variants.length > 1 ? 1 : 0
  );
  const [justAdded, setJustAdded] = useState(false);

  const variant = product.variants[selectedVariantIdx];

  const handleAdd = () => {
    onAddToCart(product, selectedVariantIdx);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1100);
  };

  // Focus the dual raw/roasted groundnut photo cleanly per separate card!
  const imgCropClass =
    product.id === 'groundnut-raw-seeds'
      ? 'scale-[1.4] origin-[24%_52%] group-hover:scale-[1.48]'
      : product.id === 'groundnut-roasted-seeds'
      ? 'scale-[1.4] origin-[76%_52%] group-hover:scale-[1.48]'
      : 'group-hover:scale-105';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.38 }}
      className="group flex flex-col overflow-hidden rounded-[1.8rem] border border-[#E3D7C3] bg-[#FFFDF8] shadow-[0_14px_40px_-28px_rgba(27,48,34,0.28)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C6831E]/60 hover:shadow-[0_22px_50px_-26px_rgba(150,87,16,0.3)]"
    >
      {/* Product Photo */}
      <div className="relative overflow-hidden bg-[#ECE3D3]">
        <button
          type="button"
          onClick={onInspect}
          aria-label={`View details for ${product.name}`}
          className="block w-full overflow-hidden text-left"
        >
          <img
            src={product.image}
            alt={product.name}
            className={`aspect-[4/3] w-full object-cover transition-transform duration-700 ${imgCropClass}`}
          />
        </button>

        {/* Top Badge */}
        <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-[#1B3022]/85 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#F5D692] backdrop-blur-sm">
          <Sparkles className="h-3 w-3" />
          {product.badge}
        </span>

        {/* Info button */}
        <button
          type="button"
          onClick={onInspect}
          aria-label={`Learn more about ${product.name}`}
          className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF6EE]/88 text-[#1B3022] backdrop-blur-sm transition hover:bg-[#FAF6EE]"
        >
          <Info className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-medium leading-tight text-[#1B3022]">
              {product.name}
            </h3>
            <p className="mt-0.5 text-xs font-medium text-[#965710]">{product.subtitle}</p>
          </div>
          <div className="text-right">
            <span className="font-display text-2xl font-semibold text-[#1B3022]">
              ₹{variant.price}
            </span>
          </div>
        </div>

        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B5F52]">
          {product.purifiedTag}
        </p>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#5F5449]">
          {product.description}
        </p>

        {/* Variety Badges */}
        {product.varietyTags && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {product.varietyTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[#F2EAE0] px-2.5 py-0.5 text-[10px] font-medium text-[#5F5449]"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Pack Size Pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {product.variants.map((v, idx) => (
            <button
              key={v.label}
              type="button"
              onClick={() => setSelectedVariantIdx(idx)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                idx === selectedVariantIdx
                  ? 'border-[#1B3022] bg-[#1B3022] text-[#FAF6EE]'
                  : 'border-[#DFD3BE] bg-[#FAF6EE] text-[#4F4336] hover:border-[#C6831E]'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="mt-auto flex items-center gap-2.5 pt-5">
          <button
            type="button"
            onClick={handleAdd}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${
              justAdded
                ? 'bg-[#284632] text-[#F5D692]'
                : 'bg-[#1B3022] text-[#FAF6EE] hover:bg-[#965710]'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            {justAdded ? 'Added' : 'Add to Basket'}
          </button>

          {product.pressable && product.pressSeedId && (
            <button
              type="button"
              onClick={() => onBookForProduct(product.pressSeedId!, product.pressRoast)}
              title="Open dedicated live booking page"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C6831E] bg-[#C6831E]/10 px-3.5 py-2.5 text-xs font-semibold text-[#965710] transition hover:bg-[#C6831E] hover:text-white"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              Book a Slot
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
