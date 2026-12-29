import { motion } from 'framer-motion';
import { ArrowRight, Flame, Leaf, Sparkles } from 'lucide-react';
import { MEDIA } from '../data/catalog';

interface SeedsShowcaseProps {
  onOpenBookingPage: () => void;
}

const GROUNDNUT_TYPES = [
  { name: 'Bold Classic Groundnut', note: 'Pink-skin · everyday sweet flavour' },
  { name: 'Java Heritage Groundnut', note: 'Small-pod · rich natural aroma' },
  { name: 'Organic Naatu Groundnut', note: 'Chemical-free · single origin' },
];

const SESAME_TYPES = [
  { name: 'Black Sesame (Karuppu Ellu)', swatch: '#2C241E', note: 'Deep traditional nallennai aroma' },
  { name: 'White Sesame (Vellai Ellu)', swatch: '#E0D2B8', note: 'Mild taste · golden clarity' },
  { name: 'Normal / Brown Sesame', swatch: '#9C7144', note: 'Natural everyday gingelly' },
];

export function SeedsShowcase({ onOpenBookingPage }: SeedsShowcaseProps) {
  return (
    <section
      id="seeds"
      className="relative overflow-hidden border-y border-[#DFD3BE] bg-[#F2EAE0] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#965710]">
            Separated For Total Clarity
          </p>
          <h2 className="mt-3 font-display text-4xl font-normal leading-[1.08] text-[#1B3022] sm:text-5xl">
            Groundnuts (Raw &amp; Roasted) and Raw Sesame (3 Types).
          </h2>
          <p className="mt-3 text-base text-[#5F5449]">
            We keep our groundnut varieties completely separate from our sesame varieties. Roasted
            style is offered <strong>only for groundnut</strong>; all three sesame varieties are
            kept <strong>strictly raw</strong>.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Card 1: Groundnut */}
          <motion.article
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65 }}
            className="flex flex-col overflow-hidden rounded-[2rem] border border-[#DFD3BE] bg-[#FAF6EE] shadow-[0_20px_50px_-30px_rgba(27,48,34,0.28)]"
          >
            <div className="relative overflow-hidden">
              <img
                src={MEDIA.groundnutPair}
                alt="Bowls of purified raw pink-skin groundnuts and evenly golden slow-roasted groundnuts"
                className="aspect-[16/10] w-full object-cover transition-transform duration-700 hover:scale-105"
              />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1B3022]/85 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F5D692] backdrop-blur-sm">
                  <Leaf className="h-3 w-3" /> Raw
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#C6831E]/92 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-white backdrop-blur-sm">
                  <Flame className="h-3 w-3" /> Roasted Groundnut
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col p-6 sm:p-7">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#965710]">
                3 Groundnut Varieties · Raw or Roasted
              </span>
              <h3 className="mt-1.5 font-display text-3xl text-[#1B3022]">
                Purified Groundnuts
              </h3>
              <p className="mt-2 text-sm text-[#5F5449]">
                Destoned, air-cleaned, and hand-sorted. Available in both unroasted raw and
                small-pan golden roasted options.
              </p>

              <div className="mt-5 space-y-2.5">
                {GROUNDNUT_TYPES.map((g) => (
                  <div
                    key={g.name}
                    className="rounded-xl border border-[#E5DAC8] bg-white px-4 py-3"
                  >
                    <p className="text-sm font-semibold text-[#1B3022]">{g.name}</p>
                    <p className="text-xs text-[#6B5F52]">{g.note}</p>
                  </div>
                ))}
              </div>

              <div className="mt-auto pt-6">
                <button
                  type="button"
                  onClick={onOpenBookingPage}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C6831E] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#B27316]"
                >
                  Book a Slot
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.article>

          {/* Card 2: Sesame */}
          <motion.article
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.08 }}
            className="flex flex-col overflow-hidden rounded-[2rem] border border-[#DFD3BE] bg-[#FAF6EE] shadow-[0_20px_50px_-30px_rgba(27,48,34,0.28)]"
          >
            <div className="relative overflow-hidden">
              <img
                src={MEDIA.threeSesame}
                alt="Three stoneware bowls holding purified raw black, white, and natural brown sesame seeds"
                className="aspect-[16/10] w-full object-cover transition-transform duration-700 hover:scale-105"
              />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1B3022]/88 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F5D692] backdrop-blur-sm">
                  <Sparkles className="h-3 w-3" /> Raw Only · No Roasting
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col p-6 sm:p-7">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#965710]">
                3 Raw Sesame Varieties
              </span>
              <h3 className="mt-1.5 font-display text-3xl text-[#1B3022]">
                Purified Raw Sesame
              </h3>
              <p className="mt-2 text-sm text-[#5F5449]">
                Triple-washed, sun-dried Black, White &amp; Normal sesame — kept strictly raw with
                zero artificial polish or roasting.
              </p>

              <div className="mt-5 space-y-2.5">
                {SESAME_TYPES.map((s) => (
                  <div
                    key={s.name}
                    className="flex items-center gap-3 rounded-xl border border-[#E5DAC8] bg-white px-4 py-3"
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: s.swatch }}
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#1B3022]">{s.name}</p>
                      <p className="text-xs text-[#6B5F52]">{s.note}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-auto pt-6">
                <button
                  type="button"
                  onClick={onOpenBookingPage}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1B3022] px-5 py-3 text-xs font-semibold text-[#FAF6EE] transition hover:bg-[#965710]"
                >
                  Book a Slot
                  <ArrowRight className="h-3.5 w-3.5 text-[#F5D692]" />
                </button>
              </div>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
