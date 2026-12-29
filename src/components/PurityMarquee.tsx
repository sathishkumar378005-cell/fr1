const MARQUEE_ITEMS = [
  '100% Pure Cold-Pressed Oils',
  'Watch Every Drop Pressed Live',
  '3 Groundnut Varieties · Raw & Roasted',
  '3 Raw Sesame Types · Black, White & Normal',
  'Sun-Dried Coconut Oil',
  'Traditional Mahua (Iluppai) Oil',
  'Low-Soot Temple Deepam Oil',
  'Cold-Pressed Pure Neem Oil',
  'Groundnut, Sesame & Coconut Punnaku (Oil Cakes)',
  'Pure Danedar Cow Ghee',
  'Bring Your Own Steel Vessel',
];

export function PurityMarquee() {
  const repeated = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <div
      aria-label="Latha Oil Mill highlights"
      className="relative overflow-hidden border-y border-[#E5AA3E]/25 bg-[#1B3022] py-4 text-[#F3EAD8]"
    >
      <div className="marquee-track items-center gap-10">
        {repeated.map((text, idx) => (
          <div key={idx} className="flex items-center gap-10 whitespace-nowrap">
            <span className="font-display text-base tracking-wide sm:text-lg">{text}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#E5AA3E]" aria-hidden="true" />
          </div>
        ))}
      </div>
    </div>
  );
}
