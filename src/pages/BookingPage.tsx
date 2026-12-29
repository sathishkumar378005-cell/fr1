import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Droplets,
  Flame,
  Info,
  Layers,
  Leaf,
  Loader2,
  Lock,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  Printer,
  Recycle,
  RefreshCw,
  RotateCcw,
  Scale,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import {
  CLEANING_BUFFER_MIN,
  EXTRACTION_CHARGE_PER_KG,
  MAX_PRESS_KG,
  MIN_EXTRACT_MINUTES_15KG,
  MIN_PRESS_KG,
  MILL_CLOSE_MIN,
  MILL_CONTACT,
  MILL_OPEN_MIN,
  PRESS_SEEDS,
  PressFamily,
  STONE_JAGGERY_PRICE_PER_KG,
  STONE_JAGGERY_RATIO,
  formatPressDuration,
} from '../data/catalog';
import {
  PRESS_UNITS,
  ScheduledBooking,
  checkSlotFit,
  fetchLiveSchedule,
  findFirstAvailableStart,
  formatClockTime,
  formatLocalDateId,
  getCandidateStartTimes,
  isLiveSyncEnabled,
  loadBookings,
  saveBookings,
  submitLiveBooking,
} from '../utils/scheduler';
import { BrandMark } from '../components/BrandMark';

export interface BookingPreselect {
  seedId: string;
  roast?: 'Raw' | 'Roasted';
}

interface BookingPageProps {
  preselect: BookingPreselect | null;
  onBackHome: () => void;
}

type ServiceMode = 'mill' | 'own';

interface BookingReceipt {
  token: string;
  mode: ServiceMode;
  seedName: string;
  roastLabel: 'Raw' | 'Roasted';
  weightKg: number;
  unitRate: number;
  seedCost: number;
  extractionCost: number;
  pressIds: number[];
  pressCount: number;
  totalPressMinutes: number;
  wallMinutes: number;
  isMultiDayBulk: boolean;
  startMin: number;
  endMin: number;
  jaggeryKg: number;
  jaggerySource: 'mill' | 'own' | 'none';
  jaggeryCost: number;
  oilYield: string;
  cakeYield: string;
  cakeName: string;
  includeCake: boolean;
  dateLabel: string;
  dateId: string;
  addGhee: boolean;
  notes: string;
  totalPrice: number;
  customerName: string;
  phone: string;
}

const PRESET_WEIGHTS = [15, 30, 60, 100, 250, 500];
const DAY_SPAN_MIN = MILL_CLOSE_MIN - MILL_OPEN_MIN; // 510 min (09:30 AM – 06:00 PM)

const FAMILY_TABS: { id: PressFamily; label: string; badge: string }[] = [
  { id: 'groundnut', label: 'Groundnut', badge: '3 Varieties · Raw Only' },
  { id: 'sesame', label: 'Sesame', badge: '3 Raw Types · +10% Jaggery' },
  { id: 'coconut', label: 'Coconut', badge: 'Cold-Pressed Copra' },
];

const HOUR_TICKS = ['9:30a', '11a', '12:30p', '2p', '3:30p', '5p', '6p'];
const OWN_SEED_IDS = ['gn-organic', 'ses-black', 'coconut'] as const;

function getNextSevenDays() {
  const days = [];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push({
      id: formatLocalDateId(d),
      dayShort:
        i === 0
          ? 'Today'
          : i === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-IN', { weekday: 'short' }),
      dateNum: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      fullLabel: d.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
      }),
    });
  }
  return days;
}

function clampKg(val: number) {
  if (Number.isNaN(val)) return MIN_PRESS_KG;
  return Math.max(MIN_PRESS_KG, Math.min(MAX_PRESS_KG, Math.round(val)));
}

export function BookingPage({ preselect, onBackHome }: BookingPageProps) {
  const days = useMemo(() => getNextSevenDays(), []);

  const liveSyncConfigured = isLiveSyncEnabled();

  // Persisted conflict-free schedule queue (switches to local fallback automatically if Sheet needs redeploy!)
  const [bookings, setBookings] = useState<ScheduledBooking[]>(() => loadBookings());
  const [sheetConnected, setSheetConnected] = useState<boolean>(false);
  const [millStatus, setMillStatus] = useState<'OPEN' | 'PAUSED'>('OPEN');
  const [pausedDates, setPausedDates] = useState<string[]>([]);
  const [syncLoading, setSyncLoading] = useState<boolean>(liveSyncConfigured);
  const [syncError, setSyncError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const liveSync = liveSyncConfigured && sheetConnected;

  const refreshLiveQueue = async (showSpinner = true) => {
    if (!liveSyncConfigured) return;
    if (showSpinner) setSyncLoading(true);
    try {
      const state = await fetchLiveSchedule();
      setBookings(state.bookings);
      setMillStatus(state.millStatus);
      setPausedDates(state.pausedDates);
      setSheetConnected(true);
      setSyncError('');
    } catch (err) {
      setSheetConnected(false);
      // Keep local queue working cleanly so customers can still book & confirm via WhatsApp!
      setBookings((prev) => (prev.length > 0 ? prev : loadBookings()));
      setSyncError(
        err instanceof Error ? err.message : 'Unable to sync live slots right now.'
      );
    } finally {
      setSyncLoading(false);
    }
  };

  useEffect(() => {
    if (!liveSync) {
      saveBookings(bookings);
    }
  }, [bookings, liveSync]);

  useEffect(() => {
    if (!liveSyncConfigured) return;
    refreshLiveQueue(true);
    const interval = window.setInterval(() => {
      refreshLiveQueue(false);
    }, 30000);
    return () => window.clearInterval(interval);
  }, [liveSyncConfigured]);

  const initialSeed =
    PRESS_SEEDS.find((s) => s.id === preselect?.seedId) ?? PRESS_SEEDS[0];

  const [serviceMode, setServiceMode] = useState<ServiceMode>('mill');
  const [family, setFamily] = useState<PressFamily>(initialSeed.family);
  const [seedId, setSeedId] = useState(initialSeed.id);
  const [groundnutRoast, setGroundnutRoast] = useState<'Raw' | 'Roasted'>(
    preselect?.roast === 'Roasted' && initialSeed.supportsRoast ? 'Roasted' : 'Raw'
  );
  const [weightKg, setWeightKg] = useState<number>(15);
  const [weightInput, setWeightInput] = useState<string>('15');
  const [jaggerySource, setJaggerySource] = useState<'mill' | 'own'>('mill');
  const [selectedPressId, setSelectedPressId] = useState<number>(1);
  const [useBothPresses, setUseBothPresses] = useState<boolean>(false);
  const [selectedDayId, setSelectedDayId] = useState(days[0].id);
  const [selectedStartMin, setSelectedStartMin] = useState<number | null>(null);
  const [includeCake, setIncludeCake] = useState(true);
  const [addGhee, setAddGhee] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const formLoadedAtRef = useRef<number>(Date.now());
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<BookingReceipt | null>(null);
  const [copied, setCopied] = useState(false);

  const familySeeds = PRESS_SEEDS.filter((s) => s.family === family);
  const ownSeedOptions = OWN_SEED_IDS.map(
    (id) => PRESS_SEEDS.find((s) => s.id === id)!
  ).filter(Boolean);
  const displayedSeeds = serviceMode === 'own' ? ownSeedOptions : familySeeds;
  const seed =
    displayedSeeds.find((s) => s.id === seedId) ??
    PRESS_SEEDS.find((s) => s.id === seedId) ??
    displayedSeeds[0];
  const dayObj = days.find((d) => d.id === selectedDayId) ?? days[0];

  // Derived timings (15 kg minimum · 17 min per 15 kg!)
  const isSesame = seed.requiresStoneJaggery;
  const isGroundnut = seed.supportsRoast;
  const effectiveRoast: 'Raw' | 'Roasted' = isGroundnut ? groundnutRoast : 'Raw';

  const totalPressMinutes = Math.max(
    MIN_EXTRACT_MINUTES_15KG,
    Math.round((weightKg / 15) * seed.minutesPer15Kg)
  );
  const activePressIds =
    weightKg >= 50 && useBothPresses ? [1, 2] : [selectedPressId];
  const activePressCount = activePressIds.length;
  const wallMinutes = Math.max(
    MIN_EXTRACT_MINUTES_15KG,
    Math.round(totalPressMinutes / activePressCount)
  );
  const isMultiDayBulk = wallMinutes > DAY_SPAN_MIN;
  // For single-day fit checks, cap slot reservation at full shift if >13 hrs
  const reservedShiftDuration = isMultiDayBulk ? DAY_SPAN_MIN : wallMinutes;

  // Candidate slots with real conflict blocking
  const candidateSlots = useMemo(
    () =>
      getCandidateStartTimes(
        bookings,
        selectedDayId,
        activePressIds,
        reservedShiftDuration
      ),
    [bookings, selectedDayId, activePressIds, reservedShiftDuration]
  );

  // Auto-select earliest non-overlapping slot whenever selection becomes invalid or unset
  useEffect(() => {
    if (isMultiDayBulk) {
      setSelectedStartMin(MILL_OPEN_MIN);
      return;
    }
    const currentStillValid =
      selectedStartMin !== null &&
      checkSlotFit(
        bookings,
        selectedDayId,
        activePressIds,
        selectedStartMin,
        reservedShiftDuration
      ).available;

    if (!currentStillValid) {
      const nextFree = findFirstAvailableStart(
        bookings,
        selectedDayId,
        activePressIds,
        reservedShiftDuration
      );
      setSelectedStartMin(nextFree);
    }
  }, [
    bookings,
    selectedDayId,
    activePressIds.join(','),
    reservedShiftDuration,
    isMultiDayBulk,
  ]);

  const effectiveStartMin = isMultiDayBulk ? MILL_OPEN_MIN : selectedStartMin;
  const effectiveEndMin =
    effectiveStartMin !== null ? effectiveStartMin + reservedShiftDuration : null;

  const dayBookings = useMemo(
    () =>
      bookings
        .filter((b) => b.dateId === selectedDayId)
        .sort((a, b) => a.startMin - b.startMin),
    [bookings, selectedDayId]
  );

  // Pricing Calculations
  const unitRate =
    serviceMode === 'own'
      ? 0
      : effectiveRoast === 'Roasted' && seed.roastedPricePerKg
      ? seed.roastedPricePerKg
      : seed.pricePerKg;

  const seedCost = weightKg * unitRate;
  const extractionCost = weightKg * EXTRACTION_CHARGE_PER_KG;

  const jaggeryKg = isSesame ? Number((weightKg * STONE_JAGGERY_RATIO).toFixed(1)) : 0;
  const jaggeryCost =
    isSesame && jaggerySource === 'mill'
      ? Math.round(jaggeryKg * STONE_JAGGERY_PRICE_PER_KG)
      : 0;

  const oilYieldNum = weightKg * seed.yieldRatio;
  const cakeYieldNum = weightKg * seed.cakeRatio;

  const gheeCost = addGhee ? 450 : 0;
  const totalPrice = seedCost + extractionCost + jaggeryCost + gheeCost;

  const handleServiceModeChange = (nextMode: ServiceMode) => {
    setServiceMode(nextMode);
    if (nextMode === 'own') {
      if (family === 'sesame') {
        setSeedId('ses-black');
      } else if (family === 'coconut') {
        setSeedId('coconut');
      } else {
        setFamily('groundnut');
        setSeedId('gn-organic');
      }
    }
    setReceipt(null);
  };

  const handleFamilySwitch = (nextFamily: PressFamily) => {
    setFamily(nextFamily);
    const first = PRESS_SEEDS.find((s) => s.family === nextFamily);
    if (first) setSeedId(first.id);
    if (nextFamily !== 'groundnut') setGroundnutRoast('Raw');
    setReceipt(null);
  };

  const applyWeight = (next: number) => {
    const clamped = clampKg(next);
    setWeightKg(clamped);
    setWeightInput(String(clamped));
    if (clamped < 50 && useBothPresses) {
      setUseBothPresses(false);
    }
  };

  const handleAutoPickEarliest = () => {
    const p1 = findFirstAvailableStart(bookings, selectedDayId, [1], reservedShiftDuration);
    const p2 = findFirstAvailableStart(bookings, selectedDayId, [2], reservedShiftDuration);
    if (useBothPresses && weightKg >= 50) {
      const both = findFirstAvailableStart(
        bookings,
        selectedDayId,
        [1, 2],
        reservedShiftDuration
      );
      if (both !== null) setSelectedStartMin(both);
      return;
    }
    if (p1 !== null && (p2 === null || p1 <= p2)) {
      setSelectedPressId(1);
      setSelectedStartMin(p1);
    } else if (p2 !== null) {
      setSelectedPressId(2);
      setSelectedStartMin(p2);
    }
  };

  const handleCancelBooking = (token: string) => {
    setBookings((prev) => prev.filter((b) => b.token !== token));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (millStatus === 'PAUSED') {
      setError('Online bookings are temporarily paused by Latha Oil Mill. Please call/WhatsApp us.');
      return;
    }
    if (pausedDates.includes(selectedDayId)) {
      setError(`Online slots are paused on ${dayObj.fullLabel}. Please choose another date.`);
      return;
    }
    if (weightKg < MIN_PRESS_KG || weightKg > MAX_PRESS_KG) {
      setError(`Quantity must be between ${MIN_PRESS_KG} kg and ${MAX_PRESS_KG} kg.`);
      return;
    }
    if (!isMultiDayBulk) {
      if (effectiveStartMin === null) {
        setError(
          'No continuous non-overlapping window left on this press today. Try the other press or another day.'
        );
        return;
      }
      const recheck = checkSlotFit(
        bookings,
        selectedDayId,
        activePressIds,
        effectiveStartMin,
        reservedShiftDuration
      );
      if (!recheck.available) {
        setError(`Selected slot conflicts: ${recheck.reason}. Please pick a free slot.`);
        return;
      }
    }
    const cleanName = customerName.trim();
    if (!cleanName || !/^[A-Za-z][A-Za-z\s]*$/.test(cleanName)) {
      setError('Name must contain letters only (A–Z, a–z) — numbers are not allowed.');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length !== 10) {
      setError('Please enter exactly 10 digits after +91 for your mobile / WhatsApp number.');
      return;
    }
    const formattedPhone = `+91 ${phoneDigits}`;

    setError('');
    const startMin = effectiveStartMin ?? MILL_OPEN_MIN;
    const endMin = Math.min(MILL_CLOSE_MIN, startMin + reservedShiftDuration);
    const bufferEndMin = Math.min(MILL_CLOSE_MIN, endMin + CLEANING_BUFFER_MIN);
    const startCode = `${String(Math.floor(startMin / 60)).padStart(2, '0')}${String(
      startMin % 60
    ).padStart(2, '0')}`;
    const rand = Math.floor(100 + Math.random() * 899);
    const token = `LOM-${startCode}-${rand}`;

    const addOnsList: string[] = [];
    if (addGhee) addOnsList.push('500 ml Pure Cow Ghee (+₹450)');

    let finalToken = token;
    let finalTotalPrice = totalPrice;

    if (liveSync) {
      setSubmitting(true);
      try {
        const res = await submitLiveBooking({
          token,
          dateId: selectedDayId,
          pressIds: activePressIds,
          startMin,
          endMin,
          bufferEndMin,
          mode: serviceMode,
          seedName: seed.name,
          roastLabel: effectiveRoast,
          weightKg,
          jaggeryKg,
          jaggerySource: isSesame ? jaggerySource : 'none',
          oilYield: oilYieldNum.toFixed(1),
          cakeYield: cakeYieldNum.toFixed(1),
          includeCake,
          seedCost,
          extractionCost,
          jaggeryCost,
          addOnsText: addOnsList.join(', '),
          totalPrice,
          customerName: cleanName,
          phone: formattedPhone,
          notes: notes.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 200),
          isMultiDayBulk,
          website: honeypot,
          formElapsedMs: Date.now() - formLoadedAtRef.current,
        });

        if (!res.ok) {
          setError(res.message || 'Could not confirm this slot. Please try another free time.');
          await refreshLiveQueue(false);
          setSubmitting(false);
          return;
        }
        if (typeof res.token === 'string' && res.token) {
          finalToken = res.token;
        }
        if (typeof res.totalPrice === 'number' && Number.isFinite(res.totalPrice)) {
          finalTotalPrice = res.totalPrice;
        }
        if (Array.isArray(res.bookings)) {
          setBookings(res.bookings);
        }
      } catch (err) {
        // Sheet endpoint unreachable / not deployed yet: fall back cleanly so booking still succeeds!
        setSheetConnected(false);
        setSyncError(
          err instanceof Error
            ? `${err.message} Saved locally so you can confirm right now on WhatsApp.`
            : 'Saved locally — confirm on WhatsApp.'
        );
        const fallbackRecord: ScheduledBooking = {
          token,
          dateId: selectedDayId,
          pressIds: activePressIds,
          startMin,
          endMin,
          bufferEndMin,
          seedName: `${seed.name} (${effectiveRoast}${serviceMode === 'own' ? ' · Own Seeds' : ''})`,
          mode: serviceMode,
          weightKg,
          customerName: customerName.trim(),
        };
        setBookings((prev) => [...prev, fallbackRecord]);
      } finally {
        setSubmitting(false);
      }
    } else {
      const newRecord: ScheduledBooking = {
        token,
        dateId: selectedDayId,
        pressIds: activePressIds,
        startMin,
        endMin,
        bufferEndMin,
        seedName: `${seed.name} (${effectiveRoast}${serviceMode === 'own' ? ' · Own Seeds' : ''})`,
        mode: serviceMode,
        weightKg,
        customerName: customerName.trim(),
      };
      // Persist locally in demo mode so NO future booking interrupts this slot!
      setBookings((prev) => [...prev, newRecord]);
    }

    setReceipt({
      token: finalToken,
      mode: serviceMode,
      seedName: seed.name,
      roastLabel: effectiveRoast,
      weightKg,
      unitRate,
      seedCost,
      extractionCost,
      pressIds: activePressIds,
      pressCount: activePressCount,
      totalPressMinutes,
      wallMinutes,
      isMultiDayBulk,
      startMin,
      endMin,
      jaggeryKg,
      jaggerySource: isSesame ? jaggerySource : 'none',
      jaggeryCost,
      oilYield: oilYieldNum.toFixed(1),
      cakeYield: cakeYieldNum.toFixed(1),
      cakeName: seed.cakeName,
      includeCake,
      dateLabel: dayObj.fullLabel,
      dateId: selectedDayId,
      addGhee,
      notes: notes.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 200),
      totalPrice: finalTotalPrice,
      customerName: cleanName,
      phone: formattedPhone,
    });
    formLoadedAtRef.current = Date.now();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const whatsappMessage = receipt
    ? encodeURIComponent(
        `Hi Latha Oil Mill! I booked a Live Pressing Slot.\n\nToken: ${receipt.token}\nMode: ${
          receipt.mode === 'own'
            ? 'Customer Own Seeds (Extraction Only ₹11/kg)'
            : 'Buy Mill Seeds + Extract'
        }\nName: ${receipt.customerName}\nPhone: ${receipt.phone}\nVariety: ${receipt.seedName} (${receipt.roastLabel})\nQuantity: ${receipt.weightKg} kg\nSeed Cost: ₹${receipt.seedCost.toLocaleString('en-IN')}\nExtraction Charge: ₹${receipt.extractionCost.toLocaleString('en-IN')} (@ ₹${EXTRACTION_CHARGE_PER_KG}/kg)${
          receipt.jaggeryKg > 0
            ? `\nStone Jaggery (10%): ${receipt.jaggeryKg} kg (${
                receipt.jaggerySource === 'mill'
                  ? `Supplied by Mill +₹${receipt.jaggeryCost}`
                  : 'Bringing my own'
              })`
            : ''
        }\nDate: ${receipt.dateLabel}\nReserved Slot: ${formatClockTime(receipt.startMin)} – ${formatClockTime(receipt.endMin)}${
          receipt.isMultiDayBulk ? ' (Day 1 shift start — bulk multi-day schedule)' : ''
        }\nPress(es): ${receipt.pressIds.map((id) => `Press #${id}`).join(' & ')}\n--- SEPARATE OUTPUTS ---\n• Pure Fresh Oil: ~${receipt.oilYield} L (Bring clean steel vessel)\n• Punnaku (Oil Cake): ${
          receipt.includeCake ? `~${receipt.cakeYield} kg (Packed separately)` : 'Not requested'
        }${receipt.addGhee ? '\n+ 500 ml Pure Cow Ghee (+₹450)' : ''}${
          receipt.notes ? `\nNotes: ${receipt.notes}` : ''
        }\nEstimated Total: ₹${receipt.totalPrice.toLocaleString('en-IN')}`
      )
    : '';

  const downloadCalendarReminder = () => {
    if (!receipt) return;
    const [yyyy, mm, dd] = receipt.dateId.split('-').map(Number);
    const pad = (n: number) => String(n).padStart(2, '0');
    const formatIcsLocal = (totalMins: number) => {
      const h = Math.floor(totalMins / 60);
      const m = totalMins % 60;
      return `${yyyy}${pad(mm)}${pad(dd)}T${pad(h)}${pad(m)}00`;
    };
    const desc = [
      `Token: ${receipt.token}`,
      `Seed: ${receipt.weightKg} kg ${receipt.seedName}`,
      `Pure Oil (separate): ~${receipt.oilYield} L — bring clean steel vessel`,
      receipt.includeCake
        ? `Punnaku (separate): ~${receipt.cakeYield} kg — bring dry bag/box`
        : 'Punnaku: Left at mill',
      receipt.jaggeryKg > 0 && receipt.jaggerySource === 'own'
        ? `Stone Jaggery: bring ${receipt.jaggeryKg} kg`
        : '',
      `Contact: ${MILL_CONTACT.phoneDisplay}`,
    ]
      .filter(Boolean)
      .join('\\n');

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Latha Oil Mill//Live Slot Reminder//EN',
      'BEGIN:VEVENT',
      `UID:${receipt.token}@lathaoilmill`,
      `DTSTAMP:${formatIcsLocal(receipt.startMin)}`,
      `DTSTART:${formatIcsLocal(receipt.startMin)}`,
      `DTEND:${formatIcsLocal(receipt.endMin)}`,
      `SUMMARY:Latha Oil Mill Live Slot (${receipt.token})`,
      `DESCRIPTION:${desc}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT30M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Reminder: Your Latha Oil Mill slot starts in 30 minutes!',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `latha-oil-mill-${receipt.token}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const copySummary = () => {
    if (!receipt) return;
    const text = `Latha Oil Mill | ${receipt.token} | ${
      receipt.mode === 'own' ? 'Own Seeds' : 'Mill Seeds'
    } | ${receipt.seedName} ${receipt.weightKg}kg | ${receipt.dateLabel} ${formatClockTime(
      receipt.startMin
    )}–${formatClockTime(receipt.endMin)} | Oil ~${receipt.oilYield}L (separate) | Punnaku ${
      receipt.includeCake ? `~${receipt.cakeYield}kg (separate)` : 'No'
    } | Extraction ₹${receipt.extractionCost} | Total ₹${receipt.totalPrice}`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F7F4EC] text-[#211A14]">
      {/* Dedicated Header */}
      <header className="sticky top-0 z-40 border-b border-[#E3DAC9] bg-[#F7F4EC]/95 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackHome}
              className="group inline-flex items-center gap-2 rounded-full border border-[#DFD3BE] bg-white px-3.5 py-2 text-xs font-semibold text-[#162B22] transition hover:border-[#B87A28] hover:text-[#8F5C17]"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              Back to Home
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="hidden items-center gap-2.5 sm:flex"
            >
              <BrandMark className="h-8 w-8" />
              <div className="text-left">
                <p className="font-display text-lg font-semibold leading-none text-[#162B22]">
                  Latha Oil Mill
                </p>
                <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-[#8F5C17]">
                  Live Slot Queue
                </p>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <a
              href={`tel:${MILL_CONTACT.phoneDigits}`}
              className="hidden items-center gap-1.5 rounded-full border border-[#DFD3BE] bg-white px-3.5 py-2 text-xs font-semibold text-[#162B22] transition hover:border-[#B87A28] sm:inline-flex"
            >
              <Phone className="h-3.5 w-3.5 text-[#B87A28]" />
              {MILL_CONTACT.phoneDisplay}
            </a>
            <span className="hidden items-center gap-2 rounded-full bg-[#F2EDE2] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#162B22] xl:inline-flex">
              <Lock className="h-3 w-3 text-[#B87A28]" />
              Non-Overlapping Queue · 10m Clean Gap
            </span>
            <a
              href={`https://wa.me/${MILL_CONTACT.whatsappDigits}?text=${encodeURIComponent(
                'Hi Latha Oil Mill, I need help booking a live extraction slot.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#B87A28] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#9E671F]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Mill Help
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
        {/* Heading Strip */}
        <div className="flex flex-col justify-between gap-5 border-b border-[#DFD3BE] pb-7 lg:flex-row lg:items-end print:hidden">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[#965710]">
              <Sparkles className="h-3.5 w-3.5" /> Groundnut · Sesame · Coconut Only
            </p>
            <h1 className="mt-2 font-display text-4xl font-normal leading-[1.06] text-[#1B3022] sm:text-5xl">
              Book your live extraction slot.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5F5449] sm:text-base">
              Buy our purified seeds <strong>or bring your own seeds</strong> (extraction only at{' '}
              <strong>₹{EXTRACTION_CHARGE_PER_KG}/kg</strong>). Every booking reserves an exclusive
              continuous time window with a <strong>{CLEANING_BUFFER_MIN}-min cleaning gap</strong>{' '}
              so no slot ever interrupts another — and <strong>Pure Oil</strong> and{' '}
              <strong>Punnaku</strong> are collected completely separately.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 ${
                liveSync
                  ? 'bg-[#284632] text-[#C8F5D4]'
                  : 'border border-[#D8B979] bg-[#FBF2DC] text-[#7D5211]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  liveSync ? 'animate-pulse bg-[#5BE083]' : 'bg-[#C6831E]'
                }`}
              />
              {liveSync
                ? 'Live Google Sheet Sync'
                : liveSyncConfigured
                ? 'Local Queue Active (Sheet Redeploy Pending)'
                : 'Local Demo Mode'}
            </span>
            <span className="rounded-full bg-[#F2EDE2] px-3.5 py-2 text-[#162B22] border border-[#E0D6C4]">
              ₹{EXTRACTION_CHARGE_PER_KG}/kg Extraction
            </span>
            <span className="rounded-full border border-[#E0D6C4] bg-white px-3.5 py-2 text-[#162B22]">
              17 min / 15 kg · 9:30 AM – 6 PM
            </span>
          </div>
        </div>

        {/* Paused Banner (controlled directly from Google Sheet Settings tab) */}
        {(millStatus === 'PAUSED' || pausedDates.includes(selectedDayId)) && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#B65A35]/40 bg-[#FCECE6] px-5 py-4 text-sm text-[#7D351A]">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B65A35]" />
            <div>
              <strong>
                {millStatus === 'PAUSED'
                  ? 'Online bookings are temporarily paused.'
                  : `Online bookings are closed on ${dayObj.fullLabel}.`}
              </strong>
              <p className="mt-0.5 text-xs">
                {millStatus === 'PAUSED'
                  ? 'Please call or WhatsApp Latha Oil Mill for urgent slots.'
                  : 'Please pick another date on the calendar below.'}
              </p>
            </div>
          </div>
        )}

        {syncError && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#B65A35]/35 bg-[#FCECE6] px-4 py-3 text-xs text-[#7D351A]">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => refreshLiveQueue(true)}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {receipt ? (
            /* Confirmation Token Pass */
            <motion.div
              key="receipt"
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              className="mt-10 overflow-hidden rounded-[2.2rem] border border-[#C6831E]/45 bg-white shadow-[0_24px_70px_-30px_rgba(27,48,34,0.3)]"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="p-7 sm:p-10 lg:col-span-8">
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#1B3022] px-4 py-1.5 text-xs font-semibold text-[#F5D692]">
                    <CheckCircle2 className="h-4 w-4 text-[#E5AA3E]" />
                    Slot Locked Sequentially — Zero Overlap Guaranteed
                  </div>

                  <h2 className="mt-5 font-display text-3xl text-[#1B3022] sm:text-4xl">
                    Reserved for you, {receipt.customerName}.
                  </h2>
                  <p className="mt-2 text-sm text-[#5F5449]">
                    <strong>{receipt.pressIds.map((id) => `Oil Press #${id}`).join(' & ')}</strong>{' '}
                    is now blocked from{' '}
                    <strong>
                      {formatClockTime(receipt.startMin)} – {formatClockTime(receipt.endMin)}
                    </strong>{' '}
                    (+ {CLEANING_BUFFER_MIN}-min cleaning gap) on{' '}
                    <strong>{receipt.dateLabel}</strong>. No other booking can interrupt this
                    window.
                  </p>

                  {/* Top Metrics */}
                  <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                    <div className="rounded-2xl border border-[#DFD3BE] bg-[#FAF6EE] p-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#965710]">
                        Batch Token
                      </p>
                      <p className="mt-1 font-mono text-base font-semibold text-[#1B3022]">
                        {receipt.token}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#DFD3BE] bg-[#FAF6EE] p-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#965710]">
                        Exact Window
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#1B3022]">
                        {formatClockTime(receipt.startMin)} – {formatClockTime(receipt.endMin)}
                      </p>
                      <p className="font-mono text-[10px] text-[#5F5449]">{receipt.dateLabel}</p>
                    </div>
                    <div className="rounded-2xl border border-[#DFD3BE] bg-[#FAF6EE] p-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#965710]">
                        Service Mode
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#1B3022]">
                        {receipt.mode === 'own' ? 'Own Seeds (₹11/kg)' : 'Mill Seeds + Press'}
                      </p>
                      <p className="font-mono text-[10px] text-[#5F5449]">{receipt.weightKg} kg</p>
                    </div>
                    <div className="rounded-2xl border border-[#DFD3BE] bg-[#FAF6EE] p-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#965710]">
                        Est. Payable
                      </p>
                      <p className="mt-1 font-display text-2xl text-[#1B3022]">
                        ₹{receipt.totalPrice.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  {/* SEPARATE OIL vs PUNNAKU Collection Boxes */}
                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#C6831E]/50 bg-[#FDF7EA] p-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#965710]">
                          <Droplets className="h-3.5 w-3.5" /> Separate Output 01 · Pure Oil
                        </span>
                      </div>
                      <p className="mt-2 font-display text-3xl text-[#1B3022]">
                        ~{receipt.oilYield} Litres
                      </p>
                      <p className="mt-1 text-xs text-[#5F5449]">
                        Filled pure into your <strong>clean, dry stainless-steel vessel</strong>{' '}
                        (info reminder only — no extra fee/discount).
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#284632]/30 bg-[#F0F4F1] p-4">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#1B3022]">
                        <Package className="h-3.5 w-3.5" /> Separate Output 02 · Punnaku
                      </span>
                      <p className="mt-2 font-display text-3xl text-[#1B3022]">
                        {receipt.includeCake ? `~${receipt.cakeYield} kg` : 'Not Taken'}
                      </p>
                      <p className="mt-1 text-xs text-[#4C5C50]">
                        {receipt.includeCake
                          ? `${receipt.cakeName} — packed completely separately from oil. Bring a clean dry bag/box.`
                          : 'You opted to leave punnaku (oil cake) at the mill.'}
                      </p>
                    </div>
                  </div>

                  {/* Sesame Stone Jaggery Reminder */}
                  {receipt.jaggeryKg > 0 && (
                    <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#D89B22]/50 bg-[#FBF2DD] p-4 text-xs text-[#4D3410]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#965710]" />
                      <span>
                        <strong>Stone Jaggery (10% of sesame): {receipt.jaggeryKg} kg</strong> —{' '}
                        {receipt.jaggerySource === 'mill'
                          ? `Supplied fresh by Latha Oil Mill (+₹${receipt.jaggeryCost.toLocaleString('en-IN')}).`
                          : 'Please bring your own clean pure stone jaggery.'}
                      </span>
                    </div>
                  )}

                  {/* Price Line Chips */}
                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-[#1B3022]">
                    <span className="rounded-full bg-[#1B3022]/8 px-3 py-1.5 font-medium">
                      Seed: ₹{receipt.seedCost.toLocaleString('en-IN')}
                      {receipt.mode === 'own' ? ' (Own Seeds)' : ''}
                    </span>
                    <span className="rounded-full bg-[#1B3022]/8 px-3 py-1.5 font-medium">
                      Extraction (₹{EXTRACTION_CHARGE_PER_KG}/kg): ₹
                      {receipt.extractionCost.toLocaleString('en-IN')}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="mt-7 flex flex-wrap items-center gap-3 print:hidden">
                    <a
                      href={`https://wa.me/${MILL_CONTACT.whatsappDigits}?text=${whatsappMessage}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-[#1B3022] px-6 py-3.5 text-sm font-semibold text-[#FAF6EE] transition hover:bg-[#284632]"
                    >
                      <MessageCircle className="h-4 w-4 text-[#E5AA3E]" />
                      Confirm on WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={downloadCalendarReminder}
                      className="inline-flex items-center gap-2 rounded-full border border-[#B87A28] bg-[#FAF2E3] px-5 py-3.5 text-sm font-semibold text-[#162B22] transition hover:bg-[#B87A28] hover:text-white"
                    >
                      <Calendar className="h-4 w-4" />
                      Set 30m Phone Reminder
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-2 rounded-full border border-[#DFD3BE] bg-white px-5 py-3.5 text-sm font-semibold text-[#1B3022] transition hover:border-[#C6831E]"
                    >
                      <Printer className="h-4 w-4" />
                      Print / Save Pass
                    </button>
                    <button
                      type="button"
                      onClick={copySummary}
                      className="inline-flex items-center gap-2 rounded-full border border-[#DFD3BE] bg-white px-5 py-3.5 text-sm font-semibold text-[#1B3022] transition hover:border-[#C6831E]"
                    >
                      <Copy className="h-4 w-4" />
                      {copied ? 'Copied!' : 'Copy Pass'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReceipt(null);
                        setSelectedStartMin(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-2 text-xs font-semibold text-[#965710] hover:underline"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Book Next Slot
                    </button>
                  </div>
                </div>

                {/* Right Stub */}
                <div className="flex flex-col items-center justify-center border-t border-dashed border-[#C9B699] bg-[#F2EDE2] p-8 text-center lg:col-span-4 lg:border-l lg:border-t-0">
                  <BrandMark variant="full" className="mb-5 h-24 w-24" />
                  <div className="grid grid-cols-5 gap-1.5 rounded-2xl border border-[#DFD3BE] bg-white p-4 shadow-sm">
                    {Array.from({ length: 25 }).map((_, i) => (
                      <span
                        key={i}
                        className={`h-4 w-4 rounded-[3px] ${
                          (i * 7 +
                            receipt.weightKg +
                            receipt.token.charCodeAt(receipt.token.length - 1)) %
                            3 !==
                          0
                            ? 'bg-[#1B3022]'
                            : 'bg-[#E9DFCE]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-4 font-mono text-sm font-semibold tracking-[0.2em] text-[#1B3022]">
                    {receipt.token}
                  </p>
                  <p className="mt-1 text-xs text-[#5F5449]">
                    Saved to live press queue ({dayBookings.length} booked on {receipt.dateLabel})
                  </p>
                  <p className="mt-4 max-w-[210px] font-mono text-[10px] uppercase tracking-[0.12em] text-[#965710]">
                    {liveSync
                      ? 'Saved to live Google Sheet — instant WhatsApp alert sent to Latha Oil Mill'
                      : 'Local demo mode — follow SETUP_ALERTS.md to turn on live Google Sheet + WhatsApp push alerts'}
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="builder"
              onSubmit={handleSubmit}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-9 grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
            >
              {/* LEFT: 3 Clean Steps */}
              <div className="space-y-7 lg:col-span-7">
                {/* SEPARATE BOX: Buy Mill Seeds vs. Bring Your Own Seeds (₹11/kg Only) */}
                <section className="rounded-[2rem] border border-[#E2D6C2] bg-white p-6 shadow-[0_14px_40px_-28px_rgba(27,48,34,0.2)] sm:p-7">
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#965710]">
                    Choose Service Type
                  </span>
                  <h2 className="mt-1 font-display text-2xl text-[#1B3022]">
                    Where are the seeds coming from?
                  </h2>

                  <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleServiceModeChange('mill')}
                      className={`relative rounded-xl border p-5 text-left transition-all ${
                        serviceMode === 'mill'
                          ? 'border-[#B87A28] bg-[#FAF2E3] text-[#162B22] shadow-[0_10px_26px_-16px_rgba(184,122,40,0.55)] ring-1 ring-[#B87A28]'
                          : 'border-[#E2D9C8] bg-[#F2EDE2] text-[#162B22] hover:border-[#B87A28]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                            serviceMode === 'mill'
                              ? 'bg-[#B87A28] text-white'
                              : 'bg-white text-[#162B22]'
                          }`}
                        >
                          <ShoppingBag className="h-4.5 w-4.5" />
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] ${
                            serviceMode === 'mill'
                              ? 'bg-[#B87A28] text-white'
                              : 'bg-white/80 text-[#5F5449]'
                          }`}
                        >
                          Full Service
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-xl font-medium">
                        Buy Seeds from Latha Mill
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#5F5449]">
                        Pick our triple-cleaned Groundnut, Sesame, or Coconut + live extraction
                        charge (₹{EXTRACTION_CHARGE_PER_KG}/kg).
                      </p>
                    </button>

                    {/* DEDICATED SEPARATE BOX FOR OWN SEEDS */}
                    <button
                      type="button"
                      onClick={() => handleServiceModeChange('own')}
                      className={`relative rounded-xl border p-5 text-left transition-all ${
                        serviceMode === 'own'
                          ? 'border-[#B87A28] bg-[#FAF2E3] text-[#162B22] shadow-[0_10px_26px_-16px_rgba(184,122,40,0.55)] ring-1 ring-[#B87A28]'
                          : 'border-[#E2D9C8] bg-[#F2EDE2] text-[#162B22] hover:border-[#B87A28]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                            serviceMode === 'own'
                              ? 'bg-[#B87A28] text-white'
                              : 'bg-white text-[#8F5C17]'
                          }`}
                        >
                          <Package className="h-4.5 w-4.5" />
                        </span>
                        <span className="rounded-full bg-[#B87A28] px-2.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-white">
                          ₹{EXTRACTION_CHARGE_PER_KG}/kg Only
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-xl font-medium">
                        Bring My Own Seeds
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#5F5449]">
                        Already have cleaned <strong>Groundnut (Naatu), Black Sesame, or Coconut</strong>? We
                        extract your oil live for <strong>₹{EXTRACTION_CHARGE_PER_KG}/kg only</strong>{' '}
                        — Oil &amp; Punnaku returned separately.
                      </p>
                    </button>
                  </div>
                </section>

                {/* STEP 01: Variety Selection (Groundnut / Sesame / Coconut only) */}
                <section className="rounded-[2rem] border border-[#E2D6C2] bg-white p-6 shadow-[0_14px_40px_-28px_rgba(27,48,34,0.2)] sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#965710]">
                      Step 01 · Select{' '}
                      {serviceMode === 'own' ? 'Your Seed Type' : 'Oil Seed & Variety'}
                    </span>
                    <span className="rounded-full bg-[#F2EAE0] px-3 py-1 text-[11px] font-medium text-[#5F5449]">
                      {serviceMode === 'own' ? 'Extraction-only job work' : 'Separate rates per variety'}
                    </span>
                  </div>

                  {/* Family Tabs — shown only when buying Mill Seeds (Own Seeds shows the 3 single options directly) */}
                  {serviceMode === 'mill' && (
                    <div className="mt-4 grid grid-cols-1 gap-2 rounded-2xl border border-[#E2D9C8] bg-[#F2EDE2] p-1.5 sm:grid-cols-3">
                      {FAMILY_TABS.map((tab) => {
                        const active = family === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => handleFamilySwitch(tab.id)}
                            className={`relative rounded-xl px-4 py-3 text-left transition-colors ${
                              active ? 'text-white' : 'text-[#4F4336] hover:text-[#162B22]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="bookingFamilyPill"
                                className="absolute inset-0 rounded-xl bg-[#B87A28] shadow-sm"
                                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              />
                            )}
                            <span className="relative z-10 block font-display text-lg font-medium leading-tight">
                              {tab.label}
                            </span>
                            <span
                              className={`relative z-10 mt-0.5 block text-[10px] ${
                                active ? 'text-[#FFF4DC]' : 'text-[#6B5F52]'
                              }`}
                            >
                              {tab.badge}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Variety Cards (Own Seeds = ONLY Groundnut Naatu, Black Sesame & Coconut) */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${serviceMode}-${serviceMode === 'own' ? 'single' : family}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22 }}
                      className={`mt-5 grid grid-cols-1 gap-3.5 ${
                        displayedSeeds.length === 1 ? 'sm:grid-cols-1' : 'sm:grid-cols-3'
                      }`}
                    >
                      {displayedSeeds.map((item) => {
                        const selected = item.id === seed.id;
                        const cardTitle =
                          serviceMode === 'own'
                            ? item.id === 'gn-organic'
                              ? 'Groundnut (Naatu)'
                              : item.id === 'ses-black'
                              ? 'Black Sesame'
                              : 'Coconut'
                            : item.name;
                        const displayPrice =
                          serviceMode === 'own'
                            ? 0
                            : item.supportsRoast &&
                              groundnutRoast === 'Roasted' &&
                              item.roastedPricePerKg
                            ? item.roastedPricePerKg
                            : item.pricePerKg;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSeedId(item.id);
                              setFamily(item.family);
                            }}
                            className={`group flex flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left transition-all ${
                              selected
                                ? 'border-[#B87A28] bg-[#FAF2E3] shadow-[0_12px_28px_-18px_rgba(184,122,40,0.5)] ring-1 ring-[#B87A28]'
                                : 'border-[#E2D9C8] bg-[#FAF7F0] hover:border-[#C9B699] hover:bg-white'
                            }`}
                          >
                            <div>
                              {item.image && (
                                <div className="relative mb-3 overflow-hidden rounded-xl border border-black/8 bg-[#EFE8DA]">
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className={`aspect-[4/3] w-full object-cover transition-transform duration-500 ${
                                      item.imageClassName ?? 'group-hover:scale-105'
                                    }`}
                                  />
                                  {item.tag && (
                                    <span className="absolute left-2 top-2 rounded-full bg-white/92 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-[#162B22] shadow-sm backdrop-blur-sm">
                                      {item.tag}
                                    </span>
                                  )}
                                </div>
                              )}

                              {!item.image && (
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className="h-4 w-4 rounded-full border border-black/15"
                                    style={{ backgroundColor: item.swatchHex }}
                                  />
                                  {item.tag && (
                                    <span className="rounded-full bg-[#1B3022]/8 px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-[#1B3022]">
                                      {item.tag}
                                    </span>
                                  )}
                                </div>
                              )}

                              <div className="flex items-center gap-2 px-1">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                                  style={{ backgroundColor: item.swatchHex }}
                                />
                                <h3 className="font-display text-base font-medium leading-snug text-[#162B22] sm:text-lg">
                                  {cardTitle}
                                </h3>
                              </div>
                              <p className="mt-0.5 px-1 text-[11px] font-medium text-[#8F5C17]">
                                {item.tamilNote}
                              </p>
                              <p className="mt-1.5 px-1 text-xs leading-relaxed text-[#5F5449]">
                                {item.description}
                              </p>
                            </div>

                            <div className="mt-3 border-t border-[#E5DAC8] px-1 pt-2.5">
                              <div className="flex flex-col gap-1">
                                <span className="whitespace-nowrap font-display text-xl font-semibold text-[#162B22]">
                                  {serviceMode === 'own' ? (
                                    <>
                                      Own Seed{' '}
                                      <span className="font-mono text-[11px] font-medium text-[#8F5C17]">
                                        + ₹{EXTRACTION_CHARGE_PER_KG}/kg
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      ₹{displayPrice}
                                      <span className="text-xs font-normal text-[#6B5F52]">
                                        /kg
                                      </span>
                                    </>
                                  )}
                                </span>
                                <span className="whitespace-nowrap font-mono text-[10px] text-[#5F5449]">
                                  {item.minutesPer15Kg} min / 15 kg
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </motion.div>
                  </AnimatePresence>

                  {/* Groundnut Only: Raw vs Roasted */}
                  {isGroundnut && (
                    <div className="mt-5 rounded-2xl border border-[#E2D9C8] bg-[#FAF7F0] p-4">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <p className="text-sm font-semibold text-[#1B3022]">
                            Groundnut Style: Raw or Roasted
                          </p>
                          <p className="mt-0.5 text-xs text-[#5F5449]">
                            {serviceMode === 'own'
                              ? 'Tell us if your own groundnuts are raw or already roasted.'
                              : 'All roasted groundnut varieties are ₹260/kg.'}
                          </p>
                        </div>
                        <div className="inline-flex shrink-0 rounded-full border border-[#DFD3BE] bg-white p-1">
                          {(['Raw', 'Roasted'] as const).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setGroundnutRoast(opt)}
                              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                                groundnutRoast === opt
                                  ? 'bg-[#C6831E] text-white'
                                  : 'text-[#5F5449] hover:text-[#1B3022]'
                              }`}
                            >
                              {opt === 'Raw' ? (
                                <Leaf className="h-3.5 w-3.5" />
                              ) : (
                                <Flame className="h-3.5 w-3.5" />
                              )}
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Sesame Only: 10% Stone Jaggery Mandatory Panel */}
                  {isSesame && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-5 rounded-2xl border border-[#D89B22]/60 bg-gradient-to-br from-[#FBF2DC] to-[#F5E3BD] p-5"
                    >
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#965710] text-white">
                            <Info className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-lg font-medium text-[#162B22]">
                                Stone Jaggery Required — 10% of Sesame
                              </h3>
                              <span className="rounded-full bg-[#B87A28] px-2.5 py-0.5 font-mono text-[10px] font-medium text-white">
                                Raw Only · No Roasting
                              </span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[#4D3A1F]">
                              Traditional sesame oil extraction uses <strong>10% stone jaggery</strong>{' '}
                              to keep the press cool and ensure clean, aromatic extraction.
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 rounded-xl border border-[#C6831E]/40 bg-white/90 px-4 py-2 text-center">
                          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#965710]">
                            Jaggery Needed
                          </p>
                          <p className="font-display text-2xl font-semibold text-[#1B3022]">
                            {jaggeryKg} kg
                          </p>
                          <p className="font-mono text-[9px] text-[#6B5F52]">10% of {weightKg}kg</p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setJaggerySource('mill')}
                          className={`rounded-xl border px-4 py-2.5 text-left text-xs transition ${
                            jaggerySource === 'mill'
                              ? 'border-[#B87A28] bg-[#B87A28] text-white'
                              : 'border-[#D8BF8D] bg-white/85 text-[#3B2E1A]'
                          }`}
                        >
                          <strong className="block">Latha Mill supplies stone jaggery</strong>
                          <span
                            className={`text-[11px] ${
                              jaggerySource === 'mill' ? 'text-[#FFF4DC]' : 'text-[#6B5F52]'
                            }`}
                          >
                            ₹{STONE_JAGGERY_PRICE_PER_KG}/kg × {jaggeryKg} kg = ₹
                            {Math.round(jaggeryKg * STONE_JAGGERY_PRICE_PER_KG).toLocaleString(
                              'en-IN'
                            )}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setJaggerySource('own')}
                          className={`rounded-xl border px-4 py-2.5 text-left text-xs transition ${
                            jaggerySource === 'own'
                              ? 'border-[#B87A28] bg-[#B87A28] text-white'
                              : 'border-[#D8BF8D] bg-white/85 text-[#3B2E1A]'
                          }`}
                        >
                          <strong className="block">I will bring my own stone jaggery</strong>
                          <span
                            className={`text-[11px] ${
                              jaggerySource === 'own' ? 'text-[#FFF4DC]' : 'text-[#6B5F52]'
                            }`}
                          >
                            Bring {jaggeryKg} kg pure stone jaggery (₹0 here)
                          </span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </section>

                {/* STEP 02: Quantity (15 kg – 500 kg) */}
                <section className="rounded-[2rem] border border-[#E2D6C2] bg-white p-6 shadow-[0_14px_40px_-28px_rgba(27,48,34,0.2)] sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.18em] text-[#965710]">
                      <Scale className="h-3.5 w-3.5" /> Step 02 · Quantity (15 kg – 500 kg)
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#1B3022]">
                      Extraction ₹{EXTRACTION_CHARGE_PER_KG}/kg · 17 min / 15 kg
                    </span>
                  </div>

                  <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="inline-flex items-center rounded-2xl border border-[#DFD3BE] bg-[#FAF6EE] p-1.5">
                      <button
                        type="button"
                        onClick={() => applyWeight(weightKg - 15)}
                        aria-label="Decrease by 15 kg"
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#1B3022] shadow-sm transition hover:bg-[#1B3022] hover:text-white"
                      >
                        <Minus className="h-4 w-4" />
                      </button>

                      <div className="flex items-baseline gap-1 px-5">
                        <input
                          type="number"
                          min={MIN_PRESS_KG}
                          max={MAX_PRESS_KG}
                          value={weightInput}
                          onChange={(e) => {
                            setWeightInput(e.target.value);
                            const n = Number(e.target.value);
                            if (n >= MIN_PRESS_KG && n <= MAX_PRESS_KG) {
                              setWeightKg(Math.round(n));
                            }
                          }}
                          onBlur={() => applyWeight(Number(weightInput))}
                          aria-label="Quantity in kg"
                          className="w-20 bg-transparent text-center font-display text-3xl font-semibold text-[#1B3022] outline-none"
                        />
                        <span className="font-mono text-sm text-[#6B5F52]">kg</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => applyWeight(weightKg + 15)}
                        aria-label="Increase by 15 kg"
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#1B3022] shadow-sm transition hover:bg-[#1B3022] hover:text-white"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl bg-[#162B22] px-4 py-3.5 text-[#F7F4EC] sm:px-5">
                      <Clock className="h-5.5 w-5.5 shrink-0 text-[#D99B43]" />
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E6BA72]">
                          Min Extraction Duration
                        </p>
                        <p className="font-display text-2xl leading-tight text-white">
                          {formatPressDuration(wallMinutes)}
                        </p>
                        <p className="text-balance whitespace-nowrap font-mono text-[9.5px] tracking-tight text-[#C7D3CC] sm:text-[10px]">
                          {activePressCount === 2
                            ? `${formatPressDuration(totalPressMinutes)} split across 2 presses`
                            : `(${weightKg} ÷ 15) × 17 min + ${CLEANING_BUFFER_MIN}m clean gap`}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <input
                      type="range"
                      min={MIN_PRESS_KG}
                      max={MAX_PRESS_KG}
                      step={5}
                      value={weightKg}
                      onChange={(e) => applyWeight(Number(e.target.value))}
                      className="w-full cursor-pointer accent-[#C6831E]"
                    />
                    <div className="mt-2 flex flex-wrap gap-2">
                      {PRESET_WEIGHTS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => applyWeight(preset)}
                          className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-medium transition ${
                            weightKg === preset
                              ? 'border-[#B87A28] bg-[#B87A28] text-white'
                              : 'border-[#E2D9C8] bg-[#F2EDE2] text-[#4F4336] hover:border-[#B87A28]'
                          }`}
                        >
                          {preset} kg
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Option to use Both Presses for ≥ 50 kg */}
                  {weightKg >= 50 && (
                    <div className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-[#DFD3BE] bg-[#F4EEE2] p-4 sm:flex-row sm:items-center">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B3022]">
                          <Layers className="h-3.5 w-3.5 text-[#C6831E]" />
                          Bulk Press Mode ({weightKg} kg)
                        </p>
                        <p className="text-[11px] text-[#5F5449]">
                          Run across both Oil Presses simultaneously to cut waiting time in half.
                        </p>
                      </div>
                      <div className="inline-flex shrink-0 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setUseBothPresses(false)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            !useBothPresses ? 'bg-[#C6831E] text-white' : 'bg-white text-[#4F4336]'
                          }`}
                        >
                          1 Press
                        </button>
                        <button
                          type="button"
                          onClick={() => setUseBothPresses(true)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            useBothPresses ? 'bg-[#C6831E] text-white' : 'bg-white text-[#4F4336]'
                          }`}
                        >
                          Both Presses (2×)
                        </button>
                      </div>
                    </div>
                  )}

                  {isMultiDayBulk && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#C6831E]/40 bg-[#FDF5E4] p-3.5 text-xs text-[#4D3A1F]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C6831E]" />
                      <span>
                        This batch needs <strong>{formatPressDuration(wallMinutes)}</strong>, which
                        exceeds one 8.5-hour mill day (09:30 AM – 06:00 PM). Booking locks Day 1
                        shift start and our team will confirm the multi-day continuation schedule on
                        WhatsApp.
                      </span>
                    </div>
                  )}
                </section>

                {/* STEP 03: CLEVER NON-OVERLAPPING SEQUENTIAL SLOT SCHEDULER */}
                <section className="rounded-[2rem] border border-[#E2D6C2] bg-white p-6 shadow-[0_14px_40px_-28px_rgba(27,48,34,0.2)] sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.18em] text-[#965710]">
                      <Calendar className="h-3.5 w-3.5" /> Step 03 · Conflict-Free Live Slot Queue
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {liveSyncConfigured && (
                        <button
                          type="button"
                          onClick={() => refreshLiveQueue(true)}
                          disabled={syncLoading}
                          className="inline-flex items-center gap-1 rounded-full border border-[#DFD3BE] bg-[#FAF6EE] px-3 py-1 text-[11px] font-medium text-[#1B3022] hover:border-[#C6831E]"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${syncLoading ? 'animate-spin' : ''}`}
                          />
                          {syncLoading ? 'Syncing…' : 'Retry Sync'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleAutoPickEarliest}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1B3022]/8 px-3 py-1 text-[11px] font-semibold text-[#1B3022] transition hover:bg-[#1B3022] hover:text-[#F5D692]"
                      >
                        <Sparkles className="h-3 w-3" /> Auto-Pick Earliest Free
                      </button>
                    </div>
                  </div>

                  {/* Date Selector */}
                  <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
                    {days.map((d) => {
                      const active = d.id === selectedDayId;
                      const count = bookings.filter((b) => b.dateId === d.id).length;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setSelectedDayId(d.id)}
                          className={`min-w-[88px] shrink-0 rounded-xl border px-3 py-2.5 text-center transition ${
                            active
                              ? 'border-[#B87A28] bg-[#B87A28] text-white shadow-sm'
                              : 'border-[#E2D9C8] bg-[#F2EDE2] text-[#4F4336] hover:border-[#B87A28]'
                          }`}
                        >
                          <p className="text-[11px] font-medium opacity-90">{d.dayShort}</p>
                          <p className="mt-0.5 font-mono text-xs font-semibold">{d.dateNum}</p>
                          <p
                            className={`mt-0.5 font-mono text-[9px] ${
                              active ? 'text-[#FFF4DC]' : 'text-[#756859]'
                            }`}
                          >
                            {count === 0 ? 'All free' : `${count} booked`}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Press Selector */}
                  {!(weightKg >= 50 && useBothPresses) && (
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      {PRESS_UNITS.map((p) => {
                        const active = selectedPressId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedPressId(p.id)}
                            className={`rounded-xl border px-4 py-2.5 text-left transition ${
                              active
                                ? 'border-[#C6831E] bg-[#FDF7EA] ring-1 ring-[#C6831E]'
                                : 'border-[#DFD3BE] bg-[#FAF6EE] hover:border-[#C6831E]/60'
                            }`}
                          >
                            <p className="text-xs font-semibold text-[#1B3022]">{p.name}</p>
                            <p className="text-[10px] text-[#6B5F52]">{p.note}</p>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* VISUAL DAY TIMELINE (07:00 AM – 08:00 PM) */}
                  <div className="mt-5 rounded-2xl border border-[#E2D9C8] bg-[#FAF7F0] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#1B3022]">
                        Live Queue Timeline · {dayObj.fullLabel}
                      </span>
                      <div className="flex items-center gap-3 text-[10px] text-[#5F5449]">
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-sm bg-[#1B3022]" /> Booked
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-sm bg-[#C6831E]" /> Your Slot
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-sm border border-[#DFD3BE] bg-[#EFE6D6]" />{' '}
                          10m Clean
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 space-y-3">
                      {PRESS_UNITS.map((unit) => {
                        const unitBookings = dayBookings.filter((b) =>
                          b.pressIds.includes(unit.id)
                        );
                        const isSelectedOnUnit =
                          effectiveStartMin !== null &&
                          effectiveEndMin !== null &&
                          activePressIds.includes(unit.id);

                        return (
                          <div key={unit.id}>
                            <p className="mb-1 font-mono text-[10px] font-medium text-[#5F5449]">
                              {unit.name}
                            </p>
                            <div className="relative h-9 overflow-hidden rounded-xl border border-[#DFD3BE] bg-white">
                              {/* Existing non-interruptible bookings */}
                              {unitBookings.map((b) => {
                                const leftPct =
                                  ((b.startMin - MILL_OPEN_MIN) / DAY_SPAN_MIN) * 100;
                                const widthPct =
                                  ((b.endMin - b.startMin) / DAY_SPAN_MIN) * 100;
                                const bufWidthPct =
                                  ((b.bufferEndMin - b.endMin) / DAY_SPAN_MIN) * 100;
                                return (
                                  <div key={b.token}>
                                    <div
                                      title={`${b.token} · ${formatClockTime(b.startMin)}–${formatClockTime(b.endMin)} (${b.customerName})`}
                                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                                      className="absolute inset-y-0.5 flex items-center justify-center overflow-hidden rounded-md bg-[#1B3022] px-1 font-mono text-[9px] font-medium text-[#F5D692]"
                                    >
                                      {widthPct > 9 ? b.token.slice(4, 8) : ''}
                                    </div>
                                    <div
                                      title={`${CLEANING_BUFFER_MIN}-min cleaning buffer`}
                                      style={{
                                        left: `${leftPct + widthPct}%`,
                                        width: `${Math.max(bufWidthPct, 0.8)}%`,
                                      }}
                                      className="absolute inset-y-0.5 bg-[#E6D9C2]"
                                    />
                                  </div>
                                );
                              })}

                              {/* Preview of user's current candidate slot */}
                              {isSelectedOnUnit && (
                                <motion.div
                                  layout
                                  style={{
                                    left: `${((effectiveStartMin! - MILL_OPEN_MIN) / DAY_SPAN_MIN) * 100}%`,
                                    width: `${Math.max(
                                      ((effectiveEndMin! - effectiveStartMin!) / DAY_SPAN_MIN) *
                                        100,
                                      2.5
                                    )}%`,
                                  }}
                                  className="absolute inset-y-0.5 z-10 flex items-center justify-center overflow-hidden rounded-md border border-[#965710] bg-[#C6831E]/90 px-1 font-mono text-[9px] font-semibold text-white shadow-sm"
                                >
                                  You
                                </motion.div>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Hour Axis (09:30 AM – 06:00 PM) */}
                      <div className="flex justify-between font-mono text-[9px] text-[#7A6B5B]">
                        {HOUR_TICKS.map((label) => (
                          <span key={label}>{label}</span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Start Time Picker Grid */}
                  {!isMultiDayBulk && (
                    <div className="mt-5">
                      <p className="mb-2.5 text-xs font-medium text-[#5F5449]">
                        Select a continuous free start time (overlapping slots are locked
                        automatically):
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {candidateSlots.map(({ startMin, check, isExactQueueFollow }) => {
                          const active = selectedStartMin === startMin && check.available;
                          return (
                            <button
                              key={startMin}
                              type="button"
                              disabled={!check.available}
                              title={check.reason ?? 'Available continuous slot'}
                              onClick={() => setSelectedStartMin(startMin)}
                              className={`relative rounded-xl border px-2.5 py-2.5 text-left transition ${
                                !check.available
                                  ? 'cursor-not-allowed border-[#E5DAC8] bg-[#F2ECE2] text-[#A29584] line-through opacity-70'
                                  : active
                                  ? 'border-[#C6831E] bg-[#C6831E] text-white shadow-sm'
                                  : 'border-[#DFD3BE] bg-white text-[#1B3022] hover:border-[#C6831E]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-[11px] font-semibold">
                                  {formatClockTime(startMin)}
                                </span>
                                {!check.available && <Lock className="h-3 w-3 shrink-0" />}
                              </div>
                              <p
                                className={`mt-0.5 truncate text-[9px] ${
                                  active
                                    ? 'text-[#FFF1D1]'
                                    : check.available
                                    ? isExactQueueFollow
                                      ? 'font-semibold text-[#965710]'
                                      : 'text-[#284632]'
                                    : 'text-[#9A8B7A] no-underline'
                                }`}
                              >
                                {!check.available
                                  ? check.conflictToken
                                    ? `Busy (${check.conflictToken.slice(0, 8)})`
                                    : 'Past 6 PM'
                                  : isExactQueueFollow
                                  ? 'Next in queue'
                                  : `→ ${formatClockTime(startMin + reservedShiftDuration)}`}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Current Day Booked Queue List */}
                  {dayBookings.length > 0 && (
                    <div className="mt-5 rounded-2xl border border-[#E2D9C8] bg-[#F2EDE2] p-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#965710]">
                        Booked Queue on {dayObj.dayShort} ({dayBookings.length})
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {dayBookings.map((b) => (
                          <div
                            key={b.token}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <span className="font-mono font-semibold text-[#1B3022]">
                                {formatClockTime(b.startMin)} – {formatClockTime(b.endMin)}
                              </span>
                              <span className="mx-2 text-[#C9B699]">|</span>
                              <span className="font-medium text-[#1B3022]">
                                {b.pressIds.map((id) => `Press #${id}`).join(' & ')}
                              </span>
                              <p className="mt-0.5 text-[11px] text-[#5F5449]">
                                {b.token} · {b.seedName} · {b.weightKg} kg · {b.customerName}
                              </p>
                            </div>
                            {!liveSync && (
                              <button
                                type="button"
                                onClick={() => handleCancelBooking(b.token)}
                                title="Cancel demo booking and free this slot"
                                className="inline-flex items-center gap-1 rounded-full border border-[#DFD3BE] px-2.5 py-1 text-[10px] font-medium text-[#8B4D33] transition hover:border-[#B65A35] hover:bg-[#FCECE6]"
                              >
                                <Trash2 className="h-3 w-3" /> Free Slot
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Bring Own Steel Vessel — INFO ONLY */}
                  <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#E2D9C8] bg-[#F2EDE2] p-4 text-xs">
                    <Recycle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#1B3022]" />
                    <div>
                      <p className="font-semibold text-[#1B3022]">
                        Bring your own steel vessel (Info Only)
                      </p>
                      <p className="mt-0.5 text-[#5F5449]">
                        Please carry a clean, dry stainless-steel vessel for{' '}
                        <strong>Pure Oil</strong> and a separate dry bag/box for{' '}
                        <strong>Punnaku</strong>. No extra fee or discount is added to the bill.
                      </p>
                    </div>
                  </div>

                  {/* Extras */}
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#DFD3BE] bg-[#FAF6EE] p-3 text-xs transition hover:border-[#C6831E]">
                      <input
                        type="checkbox"
                        checked={includeCake}
                        onChange={(e) => setIncludeCake(e.target.checked)}
                        className="mt-0.5 accent-[#C6831E]"
                      />
                      <span>
                        <strong className="block text-[#1B3022]">Take Punnaku Separate</strong>
                        <span className="mt-0.5 block text-[#5F5449]">
                          ~{cakeYieldNum.toFixed(1)} kg oil cake
                        </span>
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#DFD3BE] bg-[#FAF6EE] p-3 text-xs transition hover:border-[#C6831E]">
                      <input
                        type="checkbox"
                        checked={addGhee}
                        onChange={(e) => setAddGhee(e.target.checked)}
                        className="mt-0.5 accent-[#C6831E]"
                      />
                      <span>
                        <strong className="block text-[#1B3022]">+ 500 ml Pure Ghee</strong>
                        <span className="mt-0.5 block text-[#5F5449]">Danedar jar (+₹450)</span>
                      </span>
                    </label>
                  </div>
                </section>
              </div>

              {/* RIGHT: Sticky Live Summary with SEPARATE OIL & PUNNAKU */}
              <div className="lg:sticky lg:top-24 lg:col-span-5">
                <div className="overflow-hidden rounded-[2rem] border border-[#243D32] bg-[#162B22] p-6 text-[#F7F4EC] shadow-[0_24px_60px_-24px_rgba(22,43,34,0.45)] sm:p-7">
                  <div className="flex items-start justify-between border-b border-white/15 pb-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#F5D692]">
                        {serviceMode === 'own'
                          ? 'Own Seeds · Extraction Only'
                          : 'Mill Seeds + Extraction'}
                      </p>
                      <h2 className="mt-1 font-display text-2xl text-white">
                        {weightKg} kg {seed.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#DCD2BF]">
                        {effectiveRoast}
                        {effectiveStartMin !== null && effectiveEndMin !== null
                          ? ` · ${formatClockTime(effectiveStartMin)} – ${formatClockTime(effectiveEndMin)}`
                          : ' · Pick an available slot'}
                      </p>
                    </div>
                    <Droplets className="h-7 w-7 shrink-0 text-[#E5AA3E]" />
                  </div>

                  {/* TWO SEPARATE OUTPUT CARDS: Oil vs Punnaku */}
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-[#E5AA3E]/40 bg-[#C6831E]/18 p-3.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[#F5D692]">
                        <Droplets className="h-3 w-3" /> Separate Oil
                      </span>
                      <p className="mt-1 font-display text-2xl text-white">
                        ~{oilYieldNum.toFixed(1)} L
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#E6D9C2]">Steel vessel (bring own)</p>
                    </div>

                    <div className="rounded-2xl border border-white/18 bg-white/8 p-3.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[#C8B99D]">
                        <Package className="h-3 w-3" /> Separate Punnaku
                      </span>
                      <p className="mt-1 font-display text-2xl text-white">
                        {includeCake ? `~${cakeYieldNum.toFixed(1)} kg` : 'Skip'}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#C8B99D]">
                        {includeCake ? 'Packed separately' : 'Left at mill'}
                      </p>
                    </div>
                  </div>

                  {/* Reserved Time Strip */}
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-white/8 px-3.5 py-2.5 text-xs">
                    <span className="text-[#DCD2BF]">Duration (+10m clean):</span>
                    <strong className="font-mono text-[#F5D692]">
                      {formatPressDuration(wallMinutes)}
                    </strong>
                  </div>

                  {isSesame && (
                    <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[#E5AA3E]/40 bg-[#C6831E]/15 px-3.5 py-2 text-xs">
                      <span className="text-[#F5D692]">Stone Jaggery (10%):</span>
                      <strong className="font-mono text-white">
                        {jaggeryKg} kg {jaggerySource === 'own' ? '(Own)' : '(Mill)'}
                      </strong>
                    </div>
                  )}

                  {/* Price Lines */}
                  <div className="mt-5 space-y-2 border-b border-white/15 pb-4 text-sm">
                    <div className="flex justify-between text-[#DCD2BF]">
                      <span>
                        {serviceMode === 'own'
                          ? `Customer's own ${seed.shortLabel} (${weightKg} kg)`
                          : `${seed.shortLabel} (${weightKg} kg × ₹${unitRate})`}
                      </span>
                      <span className="font-medium text-white">
                        {serviceMode === 'own' ? '₹0' : `₹${seedCost.toLocaleString('en-IN')}`}
                      </span>
                    </div>

                    <div className="flex justify-between text-[#DCD2BF]">
                      <span>
                        Extraction Process ({weightKg} kg × ₹{EXTRACTION_CHARGE_PER_KG})
                      </span>
                      <span className="font-medium text-white">
                        ₹{extractionCost.toLocaleString('en-IN')}
                      </span>
                    </div>

                    {isSesame && (
                      <div className="flex justify-between text-[#DCD2BF]">
                        <span>
                          Stone Jaggery 10% ({jaggeryKg} kg{' '}
                          {jaggerySource === 'own' ? 'own' : `× ₹${STONE_JAGGERY_PRICE_PER_KG}`})
                        </span>
                        <span className="font-medium text-white">
                          {jaggerySource === 'own'
                            ? '₹0'
                            : `₹${jaggeryCost.toLocaleString('en-IN')}`}
                        </span>
                      </div>
                    )}

                    {addGhee && (
                      <div className="flex justify-between text-[#DCD2BF]">
                        <span>Pure Cow Ghee (500 ml)</span>
                        <span className="text-white">₹450</span>
                      </div>
                    )}

                    <div className="flex items-baseline justify-between pt-2">
                      <span className="font-medium text-white">Estimated Payable</span>
                      <span className="font-display text-3xl text-[#F5D692]">
                        ₹{totalPrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Guest Inputs */}
                  <div className="mt-5 space-y-3">
                    <div>
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#E6ECE8]/70" />
                        <input
                          type="text"
                          inputMode="text"
                          autoComplete="name"
                          placeholder="Your full name (A–Z letters only)"
                          value={customerName}
                          onChange={(e) => {
                            const lettersOnly = e.target.value.replace(/[^A-Za-z\s]/g, '');
                            setCustomerName(lettersOnly);
                          }}
                          className="w-full rounded-xl border border-[#3A5749] bg-[#223A2F] py-3 pl-10 pr-4 text-sm text-[#E6ECE8] placeholder-[#E6ECE8]/65 outline-none transition focus:border-[#B87A28]"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex overflow-hidden rounded-xl border border-[#3A5749] bg-[#223A2F] transition focus-within:border-[#B87A28]">
                        <span className="inline-flex shrink-0 items-center border-r border-[#3A5749] bg-[#1C3228] px-3.5 font-mono text-sm font-semibold text-[#E6BA72]">
                          +91
                        </span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          maxLength={10}
                          placeholder="10-digit mobile number"
                          value={phone}
                          onChange={(e) => {
                            const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                            setPhone(digitsOnly);
                          }}
                          className="w-full bg-transparent px-3.5 py-3 font-mono text-sm tracking-wide text-[#E6ECE8] placeholder-[#E6ECE8]/65 outline-none"
                        />
                        <span
                          className={`inline-flex shrink-0 items-center pr-3 font-mono text-[10px] ${
                            phone.length === 10 ? 'text-[#8CE2A5]' : 'text-[#E6ECE8]/50'
                          }`}
                        >
                          {phone.length}/10
                        </span>
                      </div>
                    </div>
                    {/* Invisible honeypot field to trap automated spam bots */}
                    <div className="sr-only" aria-hidden="true">
                      <label htmlFor="website_hp">Leave this field empty</label>
                      <input
                        id="website_hp"
                        name="website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                      />
                    </div>
                    <input
                      type="text"
                      maxLength={200}
                      placeholder="Optional note (e.g. split oil into 2 steel cans)"
                      value={notes}
                      onChange={(e) =>
                        setNotes(e.target.value.replace(/[\u0000-\u001F\u007F]/g, ' '))
                      }
                      className="w-full rounded-xl border border-[#3A5749] bg-[#223A2F] px-4 py-2.5 text-xs text-[#E6ECE8] placeholder-[#E6ECE8]/65 outline-none transition focus:border-[#B87A28]"
                    />
                    {error && (
                      <p className="rounded-lg bg-[#B65A35]/35 px-3 py-2 text-xs text-[#FFD2BE]">
                        {error}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      millStatus === 'PAUSED' ||
                      pausedDates.includes(selectedDayId) ||
                      (!isMultiDayBulk && effectiveStartMin === null)
                    }
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B87A28] py-4 text-sm font-semibold text-white shadow-[0_14px_34px_-12px_rgba(184,122,40,0.85)] transition hover:-translate-y-0.5 hover:bg-[#9E671F] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Locking Slot &amp; Alerting Mill…
                      </>
                    ) : millStatus === 'PAUSED' || pausedDates.includes(selectedDayId) ? (
                      'Online Bookings Paused'
                    ) : effectiveStartMin !== null && !isMultiDayBulk ? (
                      `Lock Slot · ${formatClockTime(effectiveStartMin)} – ${formatClockTime(
                        effectiveEndMin!
                      )}`
                    ) : isMultiDayBulk ? (
                      `Request Bulk Shift (${weightKg} kg)`
                    ) : (
                      'No Free Slot Left Today'
                    )}
                  </button>
                  <p className="mt-2.5 text-center text-[11px] text-[#C8B99D]">
                    Pay at Latha Oil Mill after seeing Oil &amp; Punnaku separated live.
                  </p>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </main>

      {/* Contact Strip on Booking Page */}
      <footer className="mt-12 border-t border-[#E2D9C8] bg-[#F2EDE2] px-5 py-6 text-center text-xs text-[#4F4336] print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <span className="font-display text-base font-medium text-[#162B22]">
            {MILL_CONTACT.brandName}
          </span>
          <a
            href={`tel:${MILL_CONTACT.phoneDigits}`}
            className="inline-flex items-center gap-1.5 font-semibold text-[#8F5C17] hover:underline"
          >
            <Phone className="h-3.5 w-3.5" />
            {MILL_CONTACT.phoneDisplay}
          </a>
          <a
            href={`https://wa.me/${MILL_CONTACT.whatsappDigits}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#162B22] hover:underline"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#B87A28]" />
            WhatsApp: {MILL_CONTACT.phoneDisplay}
          </a>
        </div>
      </footer>
    </div>
  );
}
