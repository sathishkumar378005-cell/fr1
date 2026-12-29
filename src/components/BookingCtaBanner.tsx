import { motion } from 'framer-motion';
import { ArrowRight, CalendarClock, Eye } from 'lucide-react';

interface BookingCtaBannerProps {
  onOpenBookingPage: () => void;
}

export function BookingCtaBanner({ onOpenBookingPage }: BookingCtaBannerProps) {
  return (
    <section
      id="book-slot"
      className="relative overflow-hidden bg-[#1B3022] py-20 text-[#FAF6EE] sm:py-24"
    >
      <div className="pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-[#C6831E]/22 blur-[120px]" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#2E5B3C]/45 blur-[110px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.7 }}
        className="relative mx-auto max-w-4xl px-5 text-center sm:px-8"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-[#E5AA3E]/35 bg-[#132218]/65 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#F5D692]">
          <Eye className="h-3.5 w-3.5 text-[#E5AA3E]" /> Live Mill Visit
        </span>

        <h2 className="mt-5 font-display text-4xl font-normal leading-[1.06] text-white sm:text-5xl">
          Ready to watch your oil pressed live?
        </h2>

        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#DCD2BF]">
          Tap below to open our dedicated slot booking page — choose your exact variety, quantity,
          and preferred hour, and collect your freshly extracted oil right from the wooden press.
        </p>

        <div className="mt-9 flex justify-center">
          <button
            type="button"
            onClick={onOpenBookingPage}
            className="group inline-flex items-center gap-2.5 rounded-full bg-[#C6831E] px-8 py-4 text-sm font-semibold text-white shadow-[0_14px_34px_-12px_rgba(198,131,30,0.85)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#D89226]"
          >
            <CalendarClock className="h-4.5 w-4.5" />
            Book a Slot
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </motion.div>
    </section>
  );
}
