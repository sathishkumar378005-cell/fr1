import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowRight, CalendarClock, Sparkles, Thermometer } from 'lucide-react';
import { MEDIA } from '../data/catalog';

interface HeroSectionProps {
  onBookSlot: () => void;
}

/**
 * OPTIONAL HIGGSFIELD VIDEO DROP-IN:
 * When you generate a looping 6–10s hero video in Higgsfield, place it at
 * `public/hero-video.mp4` and change this constant to `'/hero-video.mp4'`.
 * The app seamlessly fades the video over the animated poster image below.
 */
const HERO_VIDEO_URL = '';

const FLOATING_MOTES = [
  { left: '14%', top: '28%', size: 4, delay: 0, dur: 8 },
  { left: '26%', top: '62%', size: 3, delay: 1.5, dur: 9.5 },
  { left: '44%', top: '22%', size: 5, delay: 0.7, dur: 7.5 },
  { left: '61%', top: '48%', size: 3.5, delay: 2.1, dur: 10 },
  { left: '74%', top: '31%', size: 4, delay: 1.1, dur: 8.8 },
  { left: '84%', top: '58%', size: 3, delay: 2.8, dur: 9.2 },
];

export function HeroSection({ onBookSlot }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative flex min-h-[100svh] items-end overflow-hidden bg-[#132218] pb-16 pt-32 sm:items-center sm:pb-20 sm:pt-28"
    >
      {/* Parallax Cinematic Backdrop (Photo + Optional Higgsfield Video) */}
      <motion.div style={{ y: bgY }} className="absolute inset-0">
        {HERO_VIDEO_URL ? (
          <video
            src={HERO_VIDEO_URL}
            poster={MEDIA.hero}
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full object-cover opacity-90"
          />
        ) : (
          <img
            src={MEDIA.hero}
            alt="Golden groundnut oil freshly pouring from a cold-press oil mill into a brass vessel at Latha Oil Mill"
            className="ken-burns h-full w-full object-cover object-center"
          />
        )}

        {/* Warm layered scrims so text feels crisp and editorial */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#132218]/90 via-[#132218]/58 to-[#132218]/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#132218]/85 via-transparent to-[#132218]/30" />

        {/* Animated sunlit dust motes for living cinematic motion */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {FLOATING_MOTES.map((mote, i) => (
            <motion.span
              key={i}
              style={{
                left: mote.left,
                top: mote.top,
                width: mote.size,
                height: mote.size,
              }}
              className="absolute rounded-full bg-[#F5C663]/65 blur-[0.5px]"
              animate={{
                y: [0, -26, 0],
                x: [0, 8, -4, 0],
                opacity: [0.15, 0.7, 0.15],
              }}
              transition={{
                duration: mote.dur,
                delay: mote.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>
      </motion.div>

      {/* Main Content */}
      <motion.div
        style={{ y: contentY, opacity: contentOpacity }}
        className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-end gap-10 px-5 sm:px-8 lg:grid-cols-12"
      >
        <div className="lg:col-span-8">
          {/* Live Mill Status Pill */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-[#E5AA3E]/35 bg-[#1B3022]/65 px-4 py-1.5 backdrop-blur-md"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E5AA3E] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E5AA3E]" />
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F7DFAA]">
              Live Oil Press Slots Open Daily · 9:30 AM – 6:00 PM
            </span>
          </motion.div>

          {/* Hero Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-[2.75rem] font-normal leading-[1.04] tracking-[-0.02em] text-[#FAF6EE] sm:text-6xl lg:text-[4.8rem]"
          >
            Pick your groundnut.
            <br />
            Watch it pressed{' '}
            <span className="italic text-[#F0BE5E]">live</span>.
          </motion.h1>

          {/* Concise Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 max-w-xl text-base leading-relaxed text-[#EDE4D3]/92 sm:text-lg"
          >
            Choose pure cold-pressed groundnut (raw or roasted), raw sesame (Black, White &amp;
            Normal), coconut, mahua, deepam &amp; neem oils, purified seeds, and danedar ghee — or
            tap <strong className="font-semibold text-white">Book a Slot</strong> to visit our
            dedicated live-pressing booking page.
          </motion.p>

          {/* Primary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <button
              type="button"
              onClick={onBookSlot}
              className="group inline-flex items-center gap-2.5 rounded-full bg-[#C6831E] px-7 py-4 text-sm font-semibold text-[#FAF6EE] shadow-[0_14px_34px_-12px_rgba(198,131,30,0.85)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#D89226]"
            >
              <CalendarClock className="h-4.5 w-4.5" />
              Book Live Pressing Slot
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>

            <a
              href="#catalog"
              className="inline-flex items-center gap-2 rounded-full border border-[#FAF6EE]/35 bg-white/10 px-6 py-4 text-sm font-medium text-[#FAF6EE] backdrop-blur-sm transition-all duration-300 hover:border-[#FAF6EE]/65 hover:bg-white/18"
            >
              Explore Oils &amp; Pure Ghee
            </a>
          </motion.div>

          {/* Micro Trust Badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.65 }}
            className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/15 pt-6 text-xs text-[#E7DBC6]"
          >
            <span className="inline-flex items-center gap-2">
              <Thermometer className="h-3.5 w-3.5 text-[#E5AA3E]" />
              Pressed cool below 38°C
            </span>
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-[#E5AA3E]" />
              Pure oils, raw &amp; roasted groundnut, raw sesame &amp; ghee
            </span>
            <span className="font-mono uppercase tracking-[0.14em] text-[#F0C878]">
              0% Chemicals · 100% Live
            </span>
          </motion.div>
        </div>

        {/* Right Side Floating Animated Stamp */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.55 }}
          className="hidden lg:col-span-4 lg:flex lg:flex-col lg:items-end lg:justify-between"
        >
          <a
            href="#live-process"
            aria-label="Scroll to see how live pressing works"
            className="group relative flex h-36 w-36 items-center justify-center rounded-full border border-[#E5AA3E]/35 bg-[#1B3022]/45 backdrop-blur-md transition-transform duration-500 hover:scale-105"
          >
            <motion.svg
              viewBox="0 0 120 120"
              className="h-full w-full p-2"
              animate={{ rotate: 360 }}
              transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            >
              <defs>
                <path
                  id="stampCircle"
                  d="M60,60 m-42,0 a42,42 0 1,1 84,0 a42,42 0 1,1 -84,0"
                />
              </defs>
              <text
                fill="#F4D799"
                fontSize="9.5"
                fontWeight="600"
                letterSpacing="2.8"
              >
                <textPath href="#stampCircle">
                  WATCH IT PRESSED LIVE • LATHA OIL MILL •
                </textPath>
              </text>
            </motion.svg>
            <div className="absolute flex h-12 w-12 items-center justify-center rounded-full bg-[#C6831E] text-white shadow-lg transition-transform duration-300 group-hover:translate-y-1">
              <ArrowDown className="h-5 w-5" />
            </div>
          </a>
        </motion.div>
      </motion.div>
    </section>
  );
}
