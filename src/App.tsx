import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { HeroSection } from './components/HeroSection';
import { PurityMarquee } from './components/PurityMarquee';
import { LivePressJourney } from './components/LivePressJourney';
import { ProductCatalog } from './components/ProductCatalog';
import { SeedsShowcase } from './components/SeedsShowcase';
import { GheeSpotlight } from './components/GheeSpotlight';
import { BookingCtaBanner } from './components/BookingCtaBanner';
import { MillIdeasSection } from './components/MillIdeasSection';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { ProductModal } from './components/ProductModal';
import { Footer } from './components/Footer';
import { BookingPage, BookingPreselect } from './pages/BookingPage';
import { Product } from './data/catalog';

function isBookingHash(): boolean {
  return window.location.hash.startsWith('#/book-slot');
}

export default function App() {
  const [route, setRoute] = useState<'home' | 'booking'>(() =>
    isBookingHash() ? 'booking' : 'home'
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [bookingPreselect, setBookingPreselect] = useState<BookingPreselect | null>(null);

  useEffect(() => {
    const syncFromHash = () => {
      setRoute(isBookingHash() ? 'booking' : 'home');
    };
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const openBookingPage = (seedId?: string, roast?: 'Raw' | 'Roasted') => {
    setBookingPreselect(seedId ? { seedId, roast } : null);
    window.location.hash = '#/book-slot';
    setRoute('booking');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const goHome = () => {
    window.location.hash = '#/';
    setRoute('home');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleAddToCart = (product: Product, variantIndex: number) => {
    const variant = product.variants[variantIndex];
    const key = `${product.id}-${variant.label}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          image: product.image,
          variantLabel: variant.label,
          price: variant.price,
          qty: 1,
        },
      ];
    });
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemove = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#211A14]">
      <ScrollProgressBar />

      <AnimatePresence mode="wait">
        {route === 'booking' ? (
          <motion.div
            key="booking-route"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
          >
            <BookingPage preselect={bookingPreselect} onBackHome={goHome} />
          </motion.div>
        ) : (
          <motion.div
            key="home-route"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Navbar
              cartCount={cartCount}
              onOpenCart={() => setCartOpen(true)}
              onBookSlot={() => openBookingPage('gn-classic', 'Raw')}
            />

            <main>
              <HeroSection onBookSlot={() => openBookingPage('gn-classic', 'Raw')} />
              <PurityMarquee />
              <LivePressJourney />
              <ProductCatalog
                onAddToCart={handleAddToCart}
                onInspectProduct={setInspectedProduct}
                onBookForProduct={(seedId, roast) => openBookingPage(seedId, roast)}
              />
              <SeedsShowcase onOpenBookingPage={() => openBookingPage('gn-classic', 'Raw')} />
              <GheeSpotlight onAddToCart={handleAddToCart} />
              <BookingCtaBanner onOpenBookingPage={() => openBookingPage('gn-classic', 'Raw')} />
              <MillIdeasSection />
            </main>

            <Footer onOpenBookingPage={() => openBookingPage('gn-classic', 'Raw')} />

            <CartDrawer
              open={cartOpen}
              items={cart}
              onClose={() => setCartOpen(false)}
              onUpdateQty={handleUpdateQty}
              onRemove={handleRemove}
              onClear={() => setCart([])}
            />

            <ProductModal
              product={inspectedProduct}
              onClose={() => setInspectedProduct(null)}
              onAddToCart={handleAddToCart}
              onBookForProduct={(seedId, roast) => openBookingPage(seedId, roast)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
