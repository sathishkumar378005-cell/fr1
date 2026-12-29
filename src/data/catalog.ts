import heroOilMill from '../assets/hero-oil-mill.jpg';
import oilGroundnut from '../assets/oil-groundnut.jpg';
import oilSesame from '../assets/oil-sesame.jpg';
import oilCoconut from '../assets/oil-coconut.jpg';
import oilMahua from '../assets/oil-mahua.jpg';
import oilDeepam from '../assets/oil-deepam.jpg';
import oilNeem from '../assets/oil-neem.jpg';
import pureGhee from '../assets/pure-ghee.jpg';
import seedsGroundnutPair from '../assets/seeds-groundnut-pair.jpg';
import seedsThreeSesame from '../assets/seeds-three-sesame.jpg';
import groundnutJava from '../assets/groundnut-java.jpg';
import groundnutNaatu from '../assets/groundnut-naatu.jpg';
import groundnutBold from '../assets/groundnut-bold.jpg';
import punnakuGroundnut from '../assets/punnaku-groundnut.jpg';
import punnakuSesame from '../assets/punnaku-sesame.jpg';
import punnakuCoconut from '../assets/punnaku-coconut.jpg';
import livePressing from '../assets/live-pressing.jpg';

export type CategoryId = 'all' | 'oils' | 'groundnut' | 'sesame' | 'punnaku' | 'ghee';

export interface ProductVariant {
  label: string;
  price: number;
  note?: string;
}

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<CategoryId, 'all'>;
  image: string;
  badge: string;
  purifiedTag: string;
  description: string;
  highlights: string[];
  bestFor: string[];
  pressable?: boolean;
  pressSeedId?: string;
  pressRoast?: 'Raw' | 'Roasted';
  varietyTags?: string[];
  variants: ProductVariant[];
  accentHex: string;
  originNote: string;
  isRawOnly?: boolean;
}

export const MEDIA = {
  hero: heroOilMill,
  groundnutPair: seedsGroundnutPair,
  threeSesame: seedsThreeSesame,
  livePressing,
  pureGhee,
  oilGroundnut,
  oilSesame,
};

export const MIN_PRESS_KG = 15;
export const MAX_PRESS_KG = 500;
export const EXTRACTION_CHARGE_PER_KG = 11; // ₹11 per kg extraction process charge
export const MIN_EXTRACT_MINUTES_15KG = 17; // Minimum 17 min for 15 kg extraction
export const STONE_JAGGERY_RATIO = 0.1; // 10% of chosen sesame quantity
export const STONE_JAGGERY_PRICE_PER_KG = 110; // Editable rate per kg of pure stone jaggery
export const MILL_OPEN_MIN = 9 * 60 + 30; // 09:30 AM
export const MILL_CLOSE_MIN = 18 * 60; // 06:00 PM
export const CLEANING_BUFFER_MIN = 10; // 10 min cleaning gap between consecutive customers

/**
 * LIVE GOOGLE SHEET SYNC URL (Option A — Free, zero server needed!)
 * Follow SETUP_ALERTS.md to deploy google-apps-script/Code.gs and paste your
 * Web App URL here (or set VITE_BOOKING_API_URL in your hosting .env).
 * Leave empty to run cleanly in local browser demo mode.
 */
export const BOOKING_API_URL: string =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    (import.meta.env.VITE_BOOKING_API_URL as string)) ||
  'https://script.google.com/macros/s/AKfycbxMCC4Q_P7GE0DsJUXI26ktBFwQ1h1erL-15MKEV-a8KdEinj0Ak_qyY9Cqwou_GORY/exec';

export function formatPressDuration(totalMinutes: number): string {
  const rounded = Math.round(totalMinutes);
  if (rounded < 60) {
    return `${rounded} min`;
  }
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (mins === 0) {
    return `${hrs} hr`;
  }
  return `${hrs} hr ${mins} min`;
}

export const PRODUCTS: Product[] = [
  {
    id: 'groundnut-oil',
    name: 'Groundnut Oil',
    subtitle: 'Cold-Pressed Kadalai Ennai',
    category: 'oils',
    image: oilGroundnut,
    badge: 'Cold-Pressed',
    purifiedTag: 'Triple-Cleaned & Unrefined',
    description:
      'Pure cold-pressed groundnut oil extracted cleanly from hand-sorted Classic, Java, or Organic Naatu groundnuts below 36°C. Naturally golden, mild, and rich in vitamin E.',
    highlights: [
      'Pure cold-pressed extraction — zero chemical refining',
      'Zero solvents, preservatives, or artificial blends',
      'Gravity-settled & cloth-purified golden clarity',
      'Book live from 15 kg to 500 kg',
    ],
    bestFor: ['Daily cooking & sautéing', 'Sambar & rasam tadka', 'Crispy traditional frying'],
    pressable: true,
    pressSeedId: 'gn-classic',
    pressRoast: 'Raw',
    varietyTags: ['Classic Bold', 'Java Heritage', 'Organic Naatu'],
    accentHex: '#C6831E',
    originNote: 'Sun-dried, destoned & hand-sorted groundnut lots pressed fresh.',
    variants: [
      { label: '500 ml', price: 115 },
      { label: '1 Litre', price: 230 },
      { label: '5 Litre Tin', price: 1150, note: 'Family tin' },
    ],
  },
  {
    id: 'sesame-oil',
    name: 'Sesame Oil (Nallennai)',
    subtitle: 'Black, White & Normal · With 10% Stone Jaggery',
    category: 'oils',
    image: oilSesame,
    badge: 'Raw + Stone Jaggery',
    purifiedTag: '3 Raw Varieties · 17 min / 15 kg',
    description:
      'Authentic cool cold-pressed gingelly oil made exclusively from raw, purified Black, White, or Normal sesame seeds combined with 10% traditional stone jaggery during pressing — never roasted.',
    highlights: [
      'Choose Black, White, or Normal raw sesame',
      'Pressed with 10% pure stone jaggery',
      '17 mins slow cold extraction per 15 kg',
      'Zero preservatives, zero chemical solvents',
    ],
    bestFor: ['Idli podi & dosa drizzle', 'Pickles & traditional gravies', 'Oil pulling & abhyanga'],
    pressable: true,
    pressSeedId: 'ses-black',
    pressRoast: 'Raw',
    isRawOnly: true,
    varietyTags: ['Black Ellu', 'White Ellu', 'Normal Ellu'],
    accentHex: '#9E5E12',
    originNote: 'Raw triple-washed sesame conditioned naturally with 10% stone jaggery.',
    variants: [
      { label: '500 ml', price: 190 },
      { label: '1 Litre', price: 380 },
      { label: '5 Litre Tin', price: 1900, note: 'Family tin' },
    ],
  },
  {
    id: 'coconut-oil',
    name: 'Coconut Oil',
    subtitle: 'Cold-Pressed Thengai Ennai',
    category: 'oils',
    image: oilCoconut,
    badge: 'Crystal Clear',
    purifiedTag: 'Sun-Dried Sulphur-Free Copra',
    description:
      'Pressed gently from hand-picked, sun-dried edible copra free from sulphur smoke. Naturally sweet fragrance, crystal purity, and silky texture for both culinary and hair rituals.',
    highlights: [
      '100% edible-grade sulphur-free copra',
      'No artificial bleaching or deodorising',
      'Light sweet aroma, naturally solidifies when cool',
      'Great for cooking, skin & hair care',
    ],
    bestFor: ['Coastal curries & stir-fries', 'Natural hair & scalp care', 'Baby massage & oil rituals'],
    pressable: true,
    pressSeedId: 'coconut',
    pressRoast: 'Raw',
    isRawOnly: true,
    accentHex: '#6F8B6D',
    originNote: 'Mature coastal coconuts split and sun-dried on elevated clean mats.',
    variants: [
      { label: '500 ml', price: 200 },
      { label: '1 Litre', price: 400 },
      { label: '5 Litre Tin', price: 2000 },
    ],
  },
  {
    id: 'mahua-oil',
    name: 'Mahua Oil',
    subtitle: 'Cold-Pressed Iluppai Ennai',
    category: 'oils',
    image: oilMahua,
    badge: 'Heritage Rare Press',
    purifiedTag: 'Cleaned Wild Seeds · Unrefined',
    description:
      'A revered traditional oil extracted cleanly from sun-dried mahua (iluppai) kernels. Deep golden-amber warmth prized across South Indian homes for lamps, traditional care, and heritage uses.',
    highlights: [
      'Wild-harvested, cleaned & dried kernels',
      'Pure single-press traditional extraction',
      'Slow-burning natural lamp brilliance',
      'Zero paraffin or synthetic dilution',
    ],
    bestFor: ['Traditional pooja vilakku', 'Heritage external balm blends', 'Festive temple lighting'],
    pressable: false,
    isRawOnly: true,
    accentHex: '#A66F25',
    originNote: 'Carefully sorted wild-forest mahua kernels, shade-cured for purity.',
    variants: [
      { label: '500 ml', price: 110 },
      { label: '1 Litre', price: 220 },
      { label: '2 Litre', price: 440 },
    ],
  },
  {
    id: 'deepam-oil',
    name: 'Deepam Oil',
    subtitle: 'Pure Pancha Lamp Oil Blend',
    category: 'oils',
    image: oilDeepam,
    badge: 'Temple Grade',
    purifiedTag: 'Low-Soot · Steady Flame',
    description:
      'An auspicious traditional blend of pure cold-pressed sesame, mahua (iluppai), coconut, castor, and neem botanical balance — crafted to give a bright, calm, long-burning flame.',
    highlights: [
      'No liquid paraffin or petroleum base',
      'Warm golden flame with minimal soot',
      'Subtle calming traditional aroma',
      'Ideal for daily pooja & festive lamps',
    ],
    bestFor: ['Daily morning & evening vilakku', 'Karthigai & Diwali lighting', 'Temple & family rituals'],
    pressable: false,
    accentHex: '#D08B1F',
    originNote: 'Blended in-house from our own freshly pressed pure oil lots.',
    variants: [
      { label: '500 ml', price: 110 },
      { label: '1 Litre', price: 220 },
      { label: '5 Litre Can', price: 1100 },
    ],
  },
  {
    id: 'neem-oil',
    name: 'Neem Oil',
    subtitle: 'Cold-Pressed Veppennai',
    category: 'oils',
    image: oilNeem,
    badge: '100% Pure Botanical',
    purifiedTag: 'Filtered Pure Neem Kernels',
    description:
      'Potent, pure cold-pressed neem oil extracted from dried, sorted neem kernels without heat or chemical extraction. Trusted for home gardens, traditional lamp blends, and household care.',
    highlights: [
      'Unrefined cold-pressed potency',
      'Zero synthetic additives or solvents',
      'Natural organic garden protector',
      'Packed in clean UV-safe bottles',
    ],
    bestFor: ['Organic terrace & farm gardening', 'Traditional lamp blends', 'External herbal preparations'],
    pressable: false,
    isRawOnly: true,
    accentHex: '#3A5E3B',
    originNote: 'Sun-dried neem seeds collected seasonally, cleaned, and cold-pressed fresh.',
    variants: [
      { label: '250 ml', price: 100 },
      { label: '500 ml', price: 200 },
      { label: '1 Litre', price: 400 },
    ],
  },
  {
    id: 'groundnut-raw-seeds',
    name: 'Raw Groundnuts (3 Types)',
    subtitle: 'Purified Classic · Java · Organic Naatu',
    category: 'groundnut',
    image: seedsGroundnutPair,
    badge: 'Raw · Triple-Cleaned',
    purifiedTag: 'Stone-Free · Dust-Free · Moisture Tested',
    description:
      'Unroasted, plump groundnut lots sorted twice and destoned right at Latha Oil Mill. Choose Bold Classic, Java Heritage, or Organic Naatu for boiling, chutneys, or live pressing.',
    highlights: [
      '3 separate graded groundnut varieties',
      'Zero stones, zero husk dust, crisp quality',
      'Press-ready from 15 kg up to 500 kg',
      'Same lot we run in our live oil press',
    ],
    bestFor: ['Live raw oil pressing', 'Fresh chutneys & boiling', 'Daily protein-rich pantry'],
    pressable: true,
    pressSeedId: 'gn-classic',
    pressRoast: 'Raw',
    varietyTags: ['Classic Bold', 'Java Heritage', 'Organic Naatu'],
    accentHex: '#B65A35',
    originNote: 'Stored cool in breathable woven burlap sacks for sweet freshness.',
    variants: [
      { label: '1 kg Java', price: 130 },
      { label: '1 kg Classic', price: 135 },
      { label: '1 kg Organic', price: 180, note: 'Chemical-free' },
    ],
  },
  {
    id: 'groundnut-roasted-seeds',
    name: 'Roasted Groundnuts',
    subtitle: 'Slow Dry-Roasted Kadalai Only',
    category: 'groundnut',
    image: seedsGroundnutPair,
    badge: 'Roasted Groundnut',
    purifiedTag: 'Small-Pan Dry Roast · Never Burnt',
    description:
      'Only groundnut is offered roasted at Latha Oil Mill. Slow dry-roasted in clean small batches for a crisp golden crunch and deep nutty aroma — ready for snacks, podi, or live pressing.',
    highlights: [
      'Even golden roast with rich nutty crunch',
      'Zero oil coating, salt, or additives',
      'All types at ₹260/kg (Classic, Java & Organic)',
      'Book a live roasted pressing slot (15–500 kg)',
    ],
    bestFor: ['Live roasted groundnut oil', 'Chikki, chutney & podi', 'Healthy crisp snacking'],
    pressable: false,
    varietyTags: ['Classic Bold', 'Java Heritage', 'Organic Naatu'],
    accentHex: '#C6831E',
    originNote: 'Freshly dry-roasted every morning for peak natural fragrance.',
    variants: [
      { label: '1 kg Classic', price: 260 },
      { label: '1 kg Java', price: 260 },
      { label: '1 kg Organic', price: 260, note: 'All types ₹260/kg' },
    ],
  },
  {
    id: 'sesame-raw-seeds',
    name: 'Pure Raw Sesame (3 Types)',
    subtitle: 'Black · White · Normal Unroasted Ellu',
    category: 'sesame',
    image: seedsThreeSesame,
    badge: 'Raw Only · 3 Varieties',
    purifiedTag: 'Triple-Washed · Sun-Dried · Grit-Free',
    description:
      'All three sesame varieties are sold and pressed strictly raw & pure — never roasted. Thoroughly washed, sun-dried, and sorted to remove every speck of dust before weighing.',
    highlights: [
      'Black, White & Normal natural raw sesame',
      '10% stone jaggery required for live oil pressing',
      '17 mins cool extraction per 15 kg',
      'Zero bleaching or artificial polish',
    ],
    bestFor: ['Live sesame oil pressing', 'Traditional ellu urundai & sweets', 'Pure pantry storage'],
    pressable: true,
    pressSeedId: 'ses-black',
    pressRoast: 'Raw',
    isRawOnly: true,
    varietyTags: ['Black Ellu', 'White Ellu', 'Normal Ellu'],
    accentHex: '#524334',
    originNote: 'Seasonal raw sesame lots triple-cleaned for spotless purity.',
    variants: [
      { label: '1 kg Normal', price: 200 },
      { label: '1 kg White', price: 200 },
      { label: '1 kg Black', price: 200, note: 'All types ₹200/kg' },
    ],
  },
  {
    id: 'pure-ghee',
    name: 'Pure Cow Ghee',
    subtitle: 'Traditional Danedar Golden Ghee',
    category: 'ghee',
    image: pureGhee,
    badge: 'Small-Batch Gold',
    purifiedTag: 'Pure · Aromatic · No Adulteration',
    description:
      'Rich, grainy, deeply aromatic pure ghee clarified patiently over a gentle flame for unmistakable nostalgic fragrance. Golden clarity, clean melt-on-the-tongue texture, and honest purity.',
    highlights: [
      '100% pure milk-fat — zero vegetable oil',
      'Slow-simmered for classic grainy (danedar) texture',
      'Naturally rich, festive sweet aroma',
      'Freshly jarred and sealed for peak flavour',
    ],
    bestFor: ['Hot steamed rice, dal & dosa', 'Festival sweets & payasam', 'Daily wellness & family meals'],
    pressable: false,
    accentHex: '#D89B22',
    originNote: 'Prepared in hygienic small batches with full transparency and quality checks.',
    variants: [
      { label: '250 ml Jar', price: 225 },
      { label: '500 ml Jar', price: 450 },
      { label: '1 Litre Jar', price: 900, note: 'Family jar' },
    ],
  },
  {
    id: 'punnaku-groundnut',
    name: 'Groundnut Punnaku (Oil Cake)',
    subtitle: 'Fresh Cold-Pressed Kadalai Punnaku',
    category: 'punnaku',
    image: punnakuGroundnut,
    badge: 'Protein-Rich Cake',
    purifiedTag: '100% Pure · Separate Pressed Cake',
    description:
      'Fresh golden-brown oil cake left behind from our pure cold-pressed groundnut batches. Completely chemical-free, protein-rich, and packed separately for livestock feed or organic gardening.',
    highlights: [
      'Zero urea, fillers, or chemical solvents',
      'Naturally rich in protein & residual healthy oil',
      'Collected fresh from our daily groundnut runs',
      'Packed cleanly in breathable dry bags',
    ],
    bestFor: ['Dairy cattle & farm feed', 'Organic vegetable & plant manure', 'Compost enrichment'],
    pressable: false,
    accentHex: '#A66C24',
    originNote: 'Fresh by-product of our single-origin Classic, Java & Organic groundnut lots.',
    variants: [
      { label: '1 kg', price: 68 },
      { label: '5 kg Sack', price: 340 },
      { label: '25 kg Bulk', price: 1700, note: 'Farm sack' },
    ],
  },
  {
    id: 'punnaku-sesame',
    name: 'Sesame Punnaku (Oil Cake)',
    subtitle: 'Pure Raw Ellu Punnaku',
    category: 'punnaku',
    image: punnakuSesame,
    badge: 'With Stone Jaggery',
    purifiedTag: 'Raw Pressed · Calcium-Rich Cake',
    description:
      'Nutrient-dense dark sesame oil cake extracted strictly from raw Black, White & Normal sesame pressed with 10% pure stone jaggery. Prized by farmers and organic gardeners across Tamil Nadu.',
    highlights: [
      'Pressed from raw sesame with 10% stone jaggery',
      'Rich natural minerals & calcium content',
      'Zero artificial binders or chemical residue',
      'Separated cleanly from pure oil during collection',
    ],
    bestFor: ['Livestock & poultry feed', 'Organic flowering garden fertilizer', 'Soil microbial boost'],
    pressable: false,
    accentHex: '#5A412F',
    originNote: 'Freshly packed directly from our raw sesame extraction batches.',
    variants: [
      { label: '1 kg', price: 40 },
      { label: '5 kg Sack', price: 200 },
      { label: '25 kg Bulk', price: 1000, note: 'Farm sack' },
    ],
  },
  {
    id: 'punnaku-coconut',
    name: 'Coconut Punnaku (Oil Cake)',
    subtitle: 'Clean Cold-Pressed Thengai Punnaku',
    category: 'punnaku',
    image: punnakuCoconut,
    badge: 'Fresh Coconut Cake',
    purifiedTag: 'Sulphur-Free Copra Meal',
    description:
      'Clean, sweet-smelling pale tan coconut oil cake produced from sun-dried, sulphur-free edible copra. Wonderful natural feed supplement and gentle organic soil conditioner.',
    highlights: [
      '100% sulphur-free edible copra cake',
      'Naturally fibrous & pleasantly aromatic',
      'Free from mold, dust, and chemical solvents',
      'Packed separately in clean dry sacks',
    ],
    bestFor: ['Cattle & farm animal nutrition', 'Potted plants & terrace gardens', 'Natural soil conditioning'],
    pressable: false,
    accentHex: '#8E7B5E',
    originNote: 'Directly collected from our crystal-clear cold-pressed coconut oil batches.',
    variants: [
      { label: '1 kg', price: 30 },
      { label: '5 kg Sack', price: 150 },
      { label: '25 kg Bulk', price: 750, note: 'Farm sack' },
    ],
  },
];

export type PressFamily = 'groundnut' | 'sesame' | 'coconut';

export interface PressSeedConfig {
  id: string;
  family: PressFamily;
  name: string;
  shortLabel: string;
  tamilNote: string;
  description: string;
  pricePerKg: number; // raw seed rate per kg (extraction ₹11/kg added separately)
  roastedPricePerKg?: number; // fixed roasted rate per kg (if groundnut roasted selected)
  yieldRatio: number; // litres of oil per kg seed
  cakeRatio: number; // kg oil cake (punnaku) per kg seed
  minutesPer15Kg: number; // minutes for 15 kg batch (17 min)
  supportsRoast: boolean; // true ONLY for Groundnut!
  requiresStoneJaggery: boolean; // true for ALL 3 Sesame types!
  cakeName: string;
  tempCeiling: string;
  swatchHex: string;
  tag?: string;
  image?: string;
  imageClassName?: string;
}

export const PRESS_SEEDS: PressSeedConfig[] = [
  // 3 Groundnut Varieties (Raw Only on Book a Slot — ordered Java, Naatu, Bold Classic!)
  {
    id: 'gn-java',
    family: 'groundnut',
    name: 'Java Heritage Groundnut',
    shortLabel: 'Java Heritage',
    tamilNote: 'Small-Pod Aromatic · High Oil',
    description: 'Smaller dense kernels packed with sweeter aroma and slightly richer oil yield per kg.',
    pricePerKg: 130,
    roastedPricePerKg: 260,
    yieldRatio: 0.44,
    cakeRatio: 0.52,
    minutesPer15Kg: 17,
    supportsRoast: false,
    requiresStoneJaggery: false,
    cakeName: 'Java Groundnut Cake (Punnaku)',
    tempCeiling: '36°C',
    swatchHex: '#B65A35',
    tag: 'Higher Yield',
    image: groundnutJava,
  },
  {
    id: 'gn-organic',
    family: 'groundnut',
    name: 'Organic Naatu Groundnut',
    shortLabel: 'Organic Naatu',
    tamilNote: 'Chemical-Free Single-Origin Farm Lot',
    description: 'Grown naturally without synthetic pesticides — prized for rich aroma and child-safe purity.',
    pricePerKg: 180,
    roastedPricePerKg: 260,
    yieldRatio: 0.43,
    cakeRatio: 0.53,
    minutesPer15Kg: 17,
    supportsRoast: false,
    requiresStoneJaggery: false,
    cakeName: 'Organic Groundnut Cake (Punnaku)',
    tempCeiling: '35°C',
    swatchHex: '#6F8B46',
    tag: 'Chemical-Free',
    image: groundnutNaatu,
  },
  {
    id: 'gn-classic',
    family: 'groundnut',
    name: 'Bold Classic Groundnut',
    shortLabel: 'Classic Bold',
    tamilNote: 'Pink-Skin Kadalai · Everyday Choice',
    description: 'Balanced sweetness, clean golden colour, and dependable yield for everyday family cooking.',
    pricePerKg: 135,
    roastedPricePerKg: 260,
    yieldRatio: 0.42,
    cakeRatio: 0.54,
    minutesPer15Kg: 17,
    supportsRoast: false,
    requiresStoneJaggery: false,
    cakeName: 'Groundnut Cake (Kadalai Punnaku)',
    tempCeiling: '36°C',
    swatchHex: '#C6831E',
    tag: 'Most Popular',
    image: groundnutBold,
  },

  // 3 Raw Sesame Varieties (NO Roasted Sesame! + 10% Stone Jaggery + Min 17 min / 15 kg!)
  {
    id: 'ses-black',
    family: 'sesame',
    name: 'Black Sesame',
    shortLabel: 'Black Ellu',
    tamilNote: 'Karuppu Ellu · Traditional Rich',
    description: 'Classic deep-aroma South Indian nallennai preferred for pickles, abhyanga, and oil pulling.',
    pricePerKg: 200,
    yieldRatio: 0.43,
    cakeRatio: 0.52,
    minutesPer15Kg: 17,
    supportsRoast: false,
    requiresStoneJaggery: true,
    cakeName: 'Black Sesame Cake (Ellu Punnaku)',
    tempCeiling: '37°C',
    swatchHex: '#2C241E',
    tag: 'Traditional Best',
    image: seedsThreeSesame,
    imageClassName: 'scale-[2.3] origin-[22%_64%]',
  },
  {
    id: 'ses-white',
    family: 'sesame',
    name: 'White Sesame',
    shortLabel: 'White Ellu',
    tamilNote: 'Vellai Ellu · Mild Golden Clarity',
    description: 'Light, silky golden oil with gentle aroma and clean mild taste for everyday meals.',
    pricePerKg: 200,
    yieldRatio: 0.45,
    cakeRatio: 0.50,
    minutesPer15Kg: 17,
    supportsRoast: false,
    requiresStoneJaggery: true,
    cakeName: 'White Sesame Cake (Ellu Punnaku)',
    tempCeiling: '37°C',
    swatchHex: '#E0D2B8',
    tag: 'Mild & Clear',
    image: seedsThreeSesame,
    imageClassName: 'scale-[2.3] origin-[49%_51%]',
  },
  {
    id: 'ses-normal',
    family: 'sesame',
    name: 'Normal / Brown Sesame',
    shortLabel: 'Normal Ellu',
    tamilNote: 'Natural Mixed Ellu · Everyday Value',
    description: 'Unbleached everyday natural sesame balancing smooth golden flavour and affordable rate.',
    pricePerKg: 200,
    yieldRatio: 0.44,
    cakeRatio: 0.51,
    minutesPer15Kg: 17,
    supportsRoast: false,
    requiresStoneJaggery: true,
    cakeName: 'Sesame Cake (Ellu Punnaku)',
    tempCeiling: '37°C',
    swatchHex: '#9C7144',
    tag: 'Everyday Value',
    image: seedsThreeSesame,
    imageClassName: 'scale-[2.3] origin-[80%_36%]',
  },

  // Coconut (Live booking supports Groundnut, Sesame & Coconut only — Mahua & Neem removed!)
  {
    id: 'coconut',
    family: 'coconut',
    name: 'Coconut Copra',
    shortLabel: 'Coconut',
    tamilNote: 'Sun-Dried Sulphur-Free Edible Copra',
    description: 'Crystal-clear cold-pressed coconut oil ideal for coastal cooking, skin, and hair care.',
    pricePerKg: 180,
    yieldRatio: 0.60,
    cakeRatio: 0.36,
    minutesPer15Kg: 17,
    supportsRoast: false,
    requiresStoneJaggery: false,
    cakeName: 'Coconut Meal (Thengai Punnaku)',
    tempCeiling: '34°C',
    swatchHex: '#5C7B5A',
    tag: 'Pure Clear',
    image: oilCoconut,
    imageClassName: 'object-[50%_72%]',
  },
];

export interface TimeSlot {
  id: string;
  label: string;
  period: 'Morning' | 'Afternoon' | 'Evening';
  pressName: string;
  spotsLeft: number;
}

export const TIME_SLOTS: TimeSlot[] = [
  { id: '0930', label: '09:30 AM', period: 'Morning', pressName: 'Oil Press #1', spotsLeft: 2 },
  { id: '1100', label: '11:00 AM', period: 'Morning', pressName: 'Oil Press #1', spotsLeft: 2 },
  { id: '1230', label: '12:30 PM', period: 'Afternoon', pressName: 'Oil Press #2', spotsLeft: 2 },
  { id: '1400', label: '02:00 PM', period: 'Afternoon', pressName: 'Oil Press #1', spotsLeft: 2 },
  { id: '1530', label: '03:30 PM', period: 'Afternoon', pressName: 'Oil Press #2', spotsLeft: 2 },
  { id: '1700', label: '05:00 PM', period: 'Evening', pressName: 'Oil Press #1', spotsLeft: 1 },
];

export const MILL_CONTACT = {
  brandName: 'Latha Oil Mill',
  tagline: 'Live Cold-Pressed Oils · Purified Seeds · Pure Ghee',
  phoneDisplay: '+91 83008 63595',
  phoneDigits: '+918300863595',
  whatsappDigits: '918300863595',
  addressLine: 'Update with your Mill Street Address, Landmark & City',
  hours: 'Mon – Sun · 9:30 AM – 6:00 PM (Live slots daily)',
};

export const FAQ_ITEMS = [
  {
    q: 'Why does sesame oil pressing require 10% stone jaggery?',
    a: 'Traditional cold-pressed sesame oil (nallennai) uses 10% stone jaggery (karupatti / palm jaggery) during crushing. It binds natural moisture, keeps frictional heat low during extraction, softens the sesame mash for clean oil release, and preserves the authentic sweet aroma — with zero chemical additives. For example, 15 kg sesame needs 1.5 kg stone jaggery; 50 kg needs 5 kg.',
  },
  {
    q: 'How long does it take to extract oil live?',
    a: 'Minimum batch weight is 15 kg and extraction takes 17 minutes per 15 kg (30 kg = 34 min, 60 kg = 1 hr 8 min). Live slots run daily from 9:30 AM to 6:00 PM, and large bulk orders up to 500 kg can use both presses in parallel to reduce waiting time.',
  },
  {
    q: 'Do you offer roasted sesame oil?',
    a: 'No — we press sesame strictly raw across all 3 varieties (Black, White, and Normal) with 10% stone jaggery so you get pure traditional nallennai. Roasted option is exclusively available for our Groundnut varieties (Classic Bold, Java Heritage, and Organic Naatu).',
  },
  {
    q: 'What is the extraction charge and should I bring my own steel vessel?',
    a: 'The live extraction process charge is ₹11 per kg, added clearly on top of your chosen seed rate (minimum 15 kg, maximum 500 kg). Please bring your own clean, dry stainless-steel vessel or tin to collect your freshly pressed oil.',
  },
  {
    q: 'Do I get to keep the fresh oil cake (punnaku)?',
    a: 'Yes! Your live batch produces pure unrefined oil and nutrient-rich punnaku (oil cake), collected and packed completely separately so both stay spotless.',
  },
  {
    q: 'Can I bring my own groundnut, sesame, or coconut for extraction?',
    a: 'Yes! Choose the "Bring My Own Seeds (Extraction Only)" box on the Book a Slot page. We extract your own groundnut, sesame, or coconut at ₹11 per kg — with pure oil and punnaku kept completely separate.',
  },
];
