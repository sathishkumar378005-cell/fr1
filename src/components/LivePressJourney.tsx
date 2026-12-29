import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Clock3, Eye, Play, Pause, Sprout, Droplets } from 'lucide-react';
import { MEDIA } from '../data/catalog';

const STEPS = [
  {
    number: '01',
    title: 'Choose Variety & Weight',
    duration: '15 – 500 kg',
    icon: Sprout,
    summary:
      'Select from 3 Groundnut types (raw or roasted), 3 Raw Sesame types (Black, White, Normal), or Coconut — or bring your own seeds for extraction only.',
    detail: 'Triple-cleaned, stone-free & moisture-tested lots weighed transparently in front of you.',
    progressPct: 22,
    temp: '29°C',
    statusLabel: 'Sorting & Weighing',
  },
  {
    number: '02',
    title: 'Book Your Mill Hour',
    duration: 'Instant pass',
    icon: Clock3,
    summary:
      'Tap Book a Slot to open the dedicated booking page and reserve an hourly press slot. Please bring your own clean, dry steel vessel to collect your oil.',
    detail: 'Receive your batch token pass immediately so zero waiting when you arrive.',
    progressPct: 48,
    temp: '31°C',
    statusLabel: 'Press Loading',
  },
  {
    number: '03',
    title: 'Watch It Pressed Live',
    duration: '17 min / 15 kg',
    icon: Eye,
    summary:
      'Stand beside the slow cold-press machine, inhale the warm nutty aroma, and watch pure unrefined oil flow continuously into your vessel.',
    detail: 'Zero frictional heat, zero hexane solvents, zero hidden mixing — full transparency.',
    progressPct: 78,
    temp: '36°C',
    statusLabel: 'Golden Extraction',
  },
  {
    number: '04',
    title: 'Collect Oil & Cake Fresh',
    duration: 'Ready to carry',
    icon: Droplets,
    summary:
      'Carry home freshly cloth-settled golden oil along with nutrient-rich punnaku (oil cake) for cattle feed or organic home gardening.',
    detail: 'Every bottle is sealed with your harvest lot date and press timestamp.',
    progressPct: 100,
    temp: '34°C',
    statusLabel: 'Freshly Bottled',
  },
];

export function LivePressJourney() {
  const [activeStep, setActiveStep] = useState(2);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STEPS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying]);

  const current = STEPS[activeStep];

  return (
    <section
      id="live-process"
      className="paper-grain relative overflow-hidden bg-[#FAF6EE] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Heading */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#965710]">
              The Live Mill Experience
            </p>
            <h2 className="mt-3 font-display text-4xl font-normal leading-[1.08] tracking-tight text-[#1B3022] sm:text-5xl">
              Nothing hidden behind factory walls.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#5F5449]">
              Every customer at Latha Oil Mill can see their exact batch of groundnuts or seeds
              weighed, crushed inside cool wood, and poured golden straight into their bottle.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsAutoPlaying((p) => !p)}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-[#DFD3BE] bg-white px-4 py-2 text-xs font-semibold text-[#1B3022] transition hover:border-[#C6831E]"
          >
            {isAutoPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 text-[#C6831E]" /> Pause Live Preview
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-[#C6831E]" /> Play Live Preview
              </>
            )}
          </button>
        </div>

        {/* Main Split Layout */}
        <div className="mt-14 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left: Interactive 4-Step Selector */}
          <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = idx === activeStep;
              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => {
                    setActiveStep(idx);
                    setIsAutoPlaying(false);
                  }}
                  className={`group relative overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 ${
                    isActive
                      ? 'border-[#C6831E] bg-[#FFFDF8] shadow-[0_14px_34px_-18px_rgba(198,131,30,0.45)]'
                      : 'border-[#E5DAC8] bg-[#F4EEE2]/70 hover:border-[#C9B699] hover:bg-[#FAF6EE]'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeStepBar"
                      className="absolute inset-y-0 left-0 w-1.5 bg-[#C6831E]"
                    />
                  )}

                  <div className="flex items-start gap-4 pl-1">
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        isActive
                          ? 'bg-[#1B3022] text-[#E5AA3E]'
                          : 'bg-[#E9DFCE] text-[#5F5449] group-hover:bg-[#1B3022]/10'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#965710]">
                          Step {step.number}
                        </span>
                        <span className="rounded-full bg-[#ECE3D3] px-2.5 py-0.5 font-mono text-[10px] text-[#5F5449]">
                          {step.duration}
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-xl font-medium text-[#1B3022]">
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#5F5449]">
                        {step.summary}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Animated Live Cold-Press Simulator Card */}
          <div className="lg:col-span-7">
            <div className="relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-[#2C4735] bg-[#1B3022] text-[#FAF6EE] shadow-[0_24px_60px_-28px_rgba(19,34,24,0.65)]">
              {/* Top Photo + Subtle Scrim */}
              <div className="relative h-64 overflow-hidden sm:h-72">
                <img
                  src={MEDIA.livePressing}
                  alt="Customer-facing viewing bench inside Latha Oil Mill with gleaming glass oil bottles and wooden press"
                  className="h-full w-full object-cover transition-transform duration-1000"
                  style={{ transform: `scale(${1 + activeStep * 0.025})` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1B3022] via-[#1B3022]/35 to-transparent" />

                {/* Top Floating Readouts */}
                <div className="absolute inset-x-5 top-5 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#132218]/70 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F5D692] backdrop-blur-md">
                    <span className="h-2 w-2 rounded-full bg-[#E5AA3E] animate-pulse" />
                    Oil Press #1 · {current.statusLabel}
                  </span>
                  <span className="rounded-full border border-white/20 bg-[#132218]/70 px-3.5 py-1.5 font-mono text-[11px] text-[#FAF6EE] backdrop-blur-md">
                    Temp: <strong className="text-[#E5AA3E]">{current.temp}</strong> (Cold)
                  </span>
                </div>
              </div>

              {/* Lower Interactive Animated SVG Wooden Press Diagram */}
              <div className="relative grid flex-1 grid-cols-1 items-center gap-6 px-6 pb-8 pt-2 sm:grid-cols-12 sm:px-8">
                {/* Animated SVG Press Wheel */}
                <div className="flex flex-col items-center sm:col-span-5">
                  <div className="relative flex h-44 w-44 items-center justify-center">
                    <svg viewBox="0 0 180 180" className="h-full w-full">
                      {/* Outer wooden basin ring */}
                      <circle
                        cx="90"
                        cy="82"
                        r="56"
                        fill="#132218"
                        stroke="#8B5A2B"
                        strokeWidth="6"
                      />
                      <circle
                        cx="90"
                        cy="82"
                        r="42"
                        fill="none"
                        stroke="#E5AA3E"
                        strokeWidth="1.5"
                        strokeDasharray="4 6"
                        opacity="0.65"
                      />

                      {/* Rotating press arm */}
                      <motion.g
                        style={{ originX: '90px', originY: '82px' }}
                        animate={{ rotate: 360 }}
                        transition={{
                          duration: isAutoPlaying ? 8 : 14,
                          repeat: Infinity,
                          ease: 'linear',
                        }}
                      >
                        <rect
                          x="84"
                          y="18"
                          width="12"
                          height="100"
                          rx="6"
                          fill="#A36B36"
                        />
                        <circle
                          cx="90"
                          cy="58"
                          r="13"
                          fill="#6E4420"
                          stroke="#D89624"
                          strokeWidth="2"
                        />
                        <circle cx="90" cy="82" r="5" fill="#E5AA3E" />
                      </motion.g>

                      {/* Animated flowing golden oil drops into brass cup */}
                      <circle
                        cx="90"
                        cy="132"
                        r="3.2"
                        fill="#E5AA3E"
                        className="oil-drip"
                      />
                      <circle
                        cx="90"
                        cy="132"
                        r="2.4"
                        fill="#F4D17E"
                        className="oil-drip"
                        style={{ animationDelay: '0.9s' }}
                      />

                      {/* Spout & Brass collector pot */}
                      <path
                        d="M83 128 H97 L94 140 H86 Z"
                        fill="#8B5A2B"
                      />
                      <path
                        d="M66 154 H114 L109 170 H71 Z"
                        fill="#C6831E"
                        stroke="#F0C878"
                        strokeWidth="1.2"
                      />
                      <ellipse cx="90" cy="154" rx="24" ry="4.5" fill="#E5AA3E" />
                    </svg>
                  </div>
                  <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8B99D]">
                    Slow Cold-Press Extraction
                  </span>
                </div>

                {/* Live Animated Stage Readout */}
                <div className="sm:col-span-7">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={current.number}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.35 }}
                    >
                      <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#E5AA3E]">
                        Stage {current.number} of 04
                      </span>
                      <h3 className="mt-1.5 font-display text-3xl font-normal text-white">
                        {current.title}
                      </h3>
                      <p className="mt-3 flex items-start gap-2.5 text-sm leading-relaxed text-[#E3D9C7]">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E5AA3E]" />
                        <span>{current.detail}</span>
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  {/* Animated Progress Track */}
                  <div className="mt-7">
                    <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-[#C8B99D]">
                      <span>Batch Cycle Progress</span>
                      <span className="text-[#F0C878]">{current.progressPct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/12">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-[#C6831E] to-[#F4C866]"
                        animate={{ width: `${current.progressPct}%` }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
