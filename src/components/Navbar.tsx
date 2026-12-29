import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, CalendarClock, Menu, Phone, X } from 'lucide-react';
import { MILL_CONTACT } from '../data/catalog';
import { BrandMark } from './BrandMark';

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  onBookSlot: () => void;
}

const NAV_LINKS = [
  { label: 'Live Pressing', href: '#live-process' },
  { label: 'Oils & Pantry', href: '#catalog' },
  { label: 'Groundnut & Sesame', href: '#seeds' },
  { label: 'Pure Ghee', href: '#ghee' },
];

export function Navbar({ cartCount, onOpenCart, onBookSlot }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 48);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${
          scrolled
            ? 'bg-[#FAF6EE]/92 backdrop-blur-md border-b border-[#DFD3BE]/80 shadow-[0_6px_30px_-18px_rgba(27,48,34,0.25)]'
            : 'bg-gradient-to-b from-[#132218]/65 via-[#132218]/30 to-transparent border-b border-white/10'
        }`}
      >
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          {/* Brand */}
          <a href="#top" className="group flex items-center gap-3">
            <BrandMark
              inverted={!scrolled}
              className="h-10 w-10 transition-transform duration-500 group-hover:rotate-12"
            />
            <div className="flex flex-col">
              <span
                className={`font-display text-xl font-semibold tracking-tight leading-none transition-colors ${
                  scrolled ? 'text-[#1B3022]' : 'text-[#FAF6EE]'
                }`}
              >
                Latha Oil Mill
              </span>
              <span
                className={`mt-1 text-[10px] font-medium uppercase tracking-[0.22em] transition-colors ${
                  scrolled ? 'text-[#965710]' : 'text-[#F0C878]'
                }`}
              >
                Cold-Pressed Live Mill
              </span>
            </div>
          </a>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`relative text-sm font-medium transition-colors after:absolute after:-bottom-1 after:left-0 after:h-[1.5px] after:w-0 after:bg-[#D89624] after:transition-all after:duration-300 hover:after:w-full ${
                  scrolled
                    ? 'text-[#211A14]/85 hover:text-[#1B3022]'
                    : 'text-[#FAF6EE]/90 hover:text-white'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <a
              href={`tel:${MILL_CONTACT.phoneDigits}`}
              className={`hidden xl:inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all ${
                scrolled
                  ? 'border-[#DFD3BE] bg-white/80 text-[#1B3022] hover:border-[#C6831E]'
                  : 'border-white/25 bg-white/10 text-[#FAF6EE] backdrop-blur-sm hover:bg-white/20'
              }`}
            >
              <Phone className="h-3.5 w-3.5 text-[#E5AA3E]" />
              {MILL_CONTACT.phoneDisplay}
            </a>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Open basket"
              className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-300 ${
                scrolled
                  ? 'border-[#DFD3BE] bg-white/80 text-[#1B3022] hover:border-[#C6831E]'
                  : 'border-white/25 bg-white/10 text-[#FAF6EE] backdrop-blur-sm hover:bg-white/20'
              }`}
            >
              <ShoppingBag className="h-4.5 w-4.5" />
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C6831E] px-1 text-[10px] font-bold text-white shadow"
                >
                  {cartCount}
                </motion.span>
              )}
            </button>

            <button
              type="button"
              onClick={onBookSlot}
              className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#C6831E] px-5 py-2.5 text-sm font-semibold text-[#FAF6EE] shadow-[0_8px_24px_-10px_rgba(198,131,30,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#B27316]"
            >
              <CalendarClock className="h-4 w-4" />
              Book Live Slot
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border lg:hidden ${
                scrolled
                  ? 'border-[#DFD3BE] text-[#1B3022]'
                  : 'border-white/25 text-[#FAF6EE]'
              }`}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile menu drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-x-0 top-20 z-30 border-b border-[#DFD3BE] bg-[#FAF6EE]/98 px-6 pb-7 pt-5 shadow-xl backdrop-blur-lg lg:hidden"
          >
            <nav className="flex flex-col gap-4">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="font-display text-xl text-[#1B3022] transition-colors hover:text-[#C6831E]"
                >
                  {item.label}
                </a>
              ))}
              <a
                href={`tel:${MILL_CONTACT.phoneDigits}`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B3022]"
              >
                <Phone className="h-4 w-4 text-[#C6831E]" />
                {MILL_CONTACT.phoneDisplay}
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onBookSlot();
                }}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1B3022] px-6 py-3.5 text-sm font-semibold text-[#FAF6EE]"
              >
                <CalendarClock className="h-4 w-4 text-[#E5AA3E]" />
                Book a Live Pressing Slot
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
