import { motion } from 'framer-motion';
import { Flame, QrCode, Recycle, Repeat, Sprout, Users } from 'lucide-react';

const VALUE_IDEAS = [
  {
    icon: Repeat,
    tag: 'Idea 01 · Retention',
    title: 'Monthly Family Oil Club',
    body: 'Auto-reserve a repeating pressing day every month so households never run out of fresh groundnut, sesame, or coconut oil.',
  },
  {
    icon: Recycle,
    tag: 'Idea 02 · Zero Plastic',
    title: 'Bring Your Own Steel Vessel',
    body: 'Encourage customers to bring clean, dry stainless-steel tins or cans to carry warm fresh oil straight home with zero single-use plastic.',
  },
  {
    icon: Sprout,
    tag: 'Idea 03 · Zero Waste',
    title: 'Fresh Punnaku Takeaway',
    body: 'Offer customers their pressed groundnut, sesame, or neem oil cake for organic terrace gardens, farm feed, or home compost.',
  },
  {
    icon: QrCode,
    tag: 'Idea 04 · Trust Proof',
    title: 'Harvest Batch QR Label',
    body: 'Stick a simple batch date & press-temperature slip on every bottle linking back to seed origin and pressing timestamp.',
  },
  {
    icon: Flame,
    tag: 'Idea 05 · Seasonal Revenue',
    title: 'Festival Deepam & Ghee Box',
    body: 'Bundle pure deepam oil, mahua oil, brass wick pack, and danedar cow ghee for Karthigai, Diwali, and temple subscriptions.',
  },
  {
    icon: Users,
    tag: 'Idea 06 · Community',
    title: 'Weekend Family Mill Visit',
    body: 'Invite families and school groups to watch groundnuts turn golden in real wood — word-of-mouth trust beats every ad.',
  },
];

export function MillIdeasSection() {
  return (
    <section className="border-t border-[#DFD3BE] bg-[#F2EAE0] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#965710]">
            Built To Grow Latha Oil Mill
          </p>
          <h2 className="mt-3 font-display text-3xl font-normal leading-tight text-[#1B3022] sm:text-4xl">
            Thoughtful touches that turn visitors into lifelong families.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {VALUE_IDEAS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.06 }}
                className="rounded-[1.5rem] border border-[#E0D3BF] bg-[#FAF6EE] p-6 transition hover:-translate-y-0.5 hover:border-[#C6831E]/60"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B3022] text-[#E5AA3E]">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#965710]">
                    {item.tag}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl font-medium text-[#1B3022]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5F5449]">{item.body}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
