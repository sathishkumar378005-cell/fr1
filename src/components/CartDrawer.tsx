import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { MILL_CONTACT } from '../data/catalog';

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  image: string;
  variantLabel: string;
  roast?: 'Raw' | 'Roasted';
  price: number;
  qty: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
}: CartDrawerProps) {
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = fulfillment === 'delivery' && subtotal > 0 && subtotal < 1200 ? 60 : 0;
  const total = subtotal + deliveryFee;

  const orderLines = items
    .map(
      (i) =>
        `• ${i.qty}x ${i.name}${i.roast ? ` (${i.roast})` : ''} - ${i.variantLabel} = ₹${i.price * i.qty}`
    )
    .join('\n');

  const whatsappUrl = `https://wa.me/${MILL_CONTACT.whatsappDigits}?text=${encodeURIComponent(
    `Hi Latha Oil Mill! I'd like to place an order:\n\n${orderLines}\n\nFulfillment: ${
      fulfillment === 'pickup' ? 'Collect at Mill' : 'Home Delivery'
    }\nTotal: ₹${total}`
  )}`;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[#132218]/60 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-[#FAF6EE] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#DFD3BE] px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#C6831E]" />
                <h2 className="font-display text-2xl text-[#1B3022]">Your Mill Basket</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close basket"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DFD3BE] text-[#1B3022] transition hover:bg-[#ECE3D3]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#ECE3D3] text-[#965710]">
                  <ShoppingBag className="h-7 w-7" />
                </div>
                <p className="mt-4 font-display text-2xl text-[#1B3022]">Your basket is empty</p>
                <p className="mt-2 text-sm text-[#5F5449]">
                  Add freshly pressed oils, purified raw or roasted groundnuts, raw sesame (Black,
                  White or Normal), or pure cow ghee.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 rounded-full bg-[#1B3022] px-6 py-3 text-sm font-semibold text-[#FAF6EE]"
                >
                  Browse Products
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                  {items.map((item) => (
                    <div
                      key={item.key}
                      className="flex gap-4 rounded-2xl border border-[#E5DAC8] bg-white p-3.5"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-20 w-20 shrink-0 rounded-xl object-cover"
                      />
                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-medium leading-snug text-[#1B3022]">
                              {item.name}
                            </h3>
                            <p className="text-xs text-[#6B5F52]">
                              {item.variantLabel}
                              {item.roast ? ` · ${item.roast}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemove(item.key)}
                            aria-label={`Remove ${item.name}`}
                            className="text-[#9E8F7E] transition hover:text-[#B65A35]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-full border border-[#DFD3BE] bg-[#F4EEE2]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, -1)}
                              className="px-2.5 py-1 text-[#1B3022]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-2 font-mono text-xs font-semibold">{item.qty}</span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, 1)}
                              className="px-2.5 py-1 text-[#1B3022]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="font-display text-lg font-semibold text-[#1B3022]">
                            ₹{item.price * item.qty}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#DFD3BE] bg-[#F2EAE0] px-6 py-5">
                  <div className="mb-4 grid grid-cols-2 gap-2 rounded-full border border-[#DFD3BE] bg-[#FAF6EE] p-1">
                    {(['pickup', 'delivery'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setFulfillment(opt)}
                        className={`rounded-full py-2 text-xs font-semibold transition ${
                          fulfillment === opt
                            ? 'bg-[#1B3022] text-[#FAF6EE]'
                            : 'text-[#5F5449] hover:text-[#1B3022]'
                        }`}
                      >
                        {opt === 'pickup' ? 'Mill Pickup (Free)' : 'Local Delivery'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-[#5F5449]">
                      <span>Subtotal</span>
                      <span>₹{subtotal}</span>
                    </div>
                    {fulfillment === 'delivery' && (
                      <div className="flex justify-between text-[#5F5449]">
                        <span>Delivery {subtotal >= 1200 ? '(Free over ₹1200)' : ''}</span>
                        <span>{deliveryFee === 0 ? 'Free' : `₹${deliveryFee}`}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 text-base font-semibold text-[#1B3022]">
                      <span>Total</span>
                      <span className="font-display text-2xl">₹{total}</span>
                    </div>
                  </div>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C6831E] py-3.5 text-sm font-semibold text-white transition hover:bg-[#AD7015]"
                  >
                    <MessageCircle className="h-4.5 w-4.5" />
                    Send Order on WhatsApp
                  </a>

                  <button
                    type="button"
                    onClick={onClear}
                    className="mt-2.5 w-full text-center text-xs font-medium text-[#7A6B5B] hover:underline"
                  >
                    Clear basket
                  </button>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
