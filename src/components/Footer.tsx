import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { FAQ_ITEMS, MILL_CONTACT } from '../data/catalog';
import { BrandMark } from './BrandMark';

interface FooterProps {
  onOpenBookingPage: () => void;
}

export function Footer({ onOpenBookingPage }: FooterProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <footer className="bg-[#132218] text-[#EAE1CE]">
      {/* Compact FAQ Band */}
      <div className="border-b border-white/10">
        <div className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="text-center font-mono text-xs uppercase tracking-[0.22em] text-[#E5AA3E]">
            Frequently Asked Questions
          </p>
          <h2 className="mt-2 text-center font-display text-3xl text-white sm:text-4xl">
            Everything about your live oil-mill visit
          </h2>

          <div className="mt-10 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-white/12 bg-white/4"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-display text-lg text-[#FAF6EE]">{item.q}</span>
                    <ChevronDown
                      className={`h-4.5 w-4.5 shrink-0 text-[#E5AA3E] transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-5 text-sm leading-relaxed text-[#CFC4AE]">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 py-14 sm:px-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="flex items-center gap-4">
            <BrandMark variant="full" className="h-24 w-24 shrink-0" />
            <div>
              <p className="font-display text-2xl text-white">{MILL_CONTACT.brandName}</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E5AA3E]">
                Live Cold-Pressed Oils
              </p>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#CFC4AE]">
            Pure cold-pressed groundnut (raw &amp; roasted), raw sesame (Black, White &amp; Normal
            with 10% stone jaggery), coconut, mahua, deepam &amp; neem oils, and golden danedar ghee
            — pressed transparently in front of every customer.
          </p>
        </div>

        <div className="md:col-span-3">
          <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-[#E5AA3E]">
            Explore
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-[#DCD2BF]">
            <li>
              <a href="#live-process" className="hover:text-white">
                How Live Pressing Works
              </a>
            </li>
            <li>
              <a href="#catalog" className="hover:text-white">
                Wood-Pressed Oils
              </a>
            </li>
            <li>
              <a href="#seeds" className="hover:text-white">
                Groundnut &amp; Raw Sesame
              </a>
            </li>
            <li>
              <a href="#ghee" className="hover:text-white">
                Pure Cow Ghee
              </a>
            </li>
            <li>
              <button type="button" onClick={onOpenBookingPage} className="hover:text-white">
                Book a Live Slot (10–500 kg)
              </button>
            </li>
          </ul>
        </div>

        <div className="md:col-span-4">
          <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-[#E5AA3E]">
            Visit The Mill
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-[#DCD2BF]">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E5AA3E]" />
              <span>{MILL_CONTACT.addressLine}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E5AA3E]" />
              <span>{MILL_CONTACT.hours}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#E5AA3E]" />
              <a
                href={`tel:${MILL_CONTACT.phoneDigits}`}
                className="hover:text-white hover:underline"
              >
                {MILL_CONTACT.phoneDisplay}
              </a>
            </li>
          </ul>

          <a
            href={`https://wa.me/${MILL_CONTACT.whatsappDigits}?text=${encodeURIComponent(
              'Hi Latha Oil Mill, I would like to book a live pressing slot!'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#E5AA3E]/40 bg-[#C6831E]/20 px-5 py-2.5 text-xs font-semibold text-[#F5D692] transition hover:bg-[#C6831E] hover:text-white"
          >
            <MessageCircle className="h-4 w-4" />
            Chat on WhatsApp
          </a>
        </div>
      </div>

      <div className="border-t border-white/10 px-5 py-6 text-center text-xs text-[#A89C87]">
        © {new Date().getFullYear()} Latha Oil Mill. All placeholder contact details &amp; prices
        are easy to edit inside <code className="text-[#E5AA3E]">src/data/catalog.ts</code>.
      </div>
    </footer>
  );
}
