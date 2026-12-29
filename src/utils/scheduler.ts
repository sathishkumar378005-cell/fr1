import {
  BOOKING_API_URL,
  CLEANING_BUFFER_MIN,
  MILL_CLOSE_MIN,
  MILL_OPEN_MIN,
} from '../data/catalog';

export const PRESS_UNITS = [
  { id: 1, name: 'Oil Press #1', note: 'Primary Cold-Press Unit' },
  { id: 2, name: 'Oil Press #2', note: 'Secondary Cold-Press Unit' },
] as const;

export interface ScheduledBooking {
  token: string;
  dateId: string; // YYYY-MM-DD
  pressIds: number[]; // [1], [2], or [1, 2]
  startMin: number; // minutes from midnight (e.g. 480 = 08:00 AM)
  endMin: number; // exclusive end of pressing (excluding cleaning buffer)
  bufferEndMin: number; // endMin + CLEANING_BUFFER_MIN
  seedName: string;
  mode: 'mill' | 'own';
  weightKg: number;
  customerName: string;
  isDemo?: boolean;
}

export interface LiveScheduleState {
  bookings: ScheduledBooking[];
  millStatus: 'OPEN' | 'PAUSED';
  pausedDates: string[];
  synced: boolean;
}

export interface LiveBookingSubmitPayload {
  token: string;
  dateId: string;
  pressIds: number[];
  startMin: number;
  endMin: number;
  bufferEndMin: number;
  mode: 'mill' | 'own';
  seedName: string;
  roastLabel: 'Raw' | 'Roasted';
  weightKg: number;
  jaggeryKg: number;
  jaggerySource: 'mill' | 'own' | 'none';
  oilYield: string;
  cakeYield: string;
  includeCake: boolean;
  seedCost: number;
  extractionCost: number;
  jaggeryCost: number;
  addOnsText: string;
  totalPrice: number;
  customerName: string;
  phone: string;
  notes: string;
  isMultiDayBulk: boolean;
  website?: string;
  formElapsedMs?: number;
}

export interface LiveSubmitResponse {
  ok: boolean;
  token?: string;
  totalPrice?: number;
  error?: string;
  message?: string;
  bookings?: ScheduledBooking[];
}

const STORAGE_KEY = 'latha_oil_mill_bookings_v1';

export function isLiveSyncEnabled(): boolean {
  return Boolean(BOOKING_API_URL && BOOKING_API_URL.startsWith('https://'));
}

export function formatClockTime(minutesFromMidnight: number): string {
  const clamped = Math.max(0, Math.round(minutesFromMidnight));
  const hrs24 = Math.floor(clamped / 60) % 24;
  const mins = clamped % 60;
  const suffix = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
  return `${String(hrs12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function formatLocalDateId(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getTodayId(): string {
  return formatLocalDateId(new Date());
}

function getSeedDemoBookings(): ScheduledBooking[] {
  const today = getTodayId();
  return [
    {
      token: 'LOM-1000-104',
      dateId: today,
      pressIds: [1],
      startMin: 10 * 60, // 10:00 AM
      endMin: 10 * 60 + 34, // 10:34 AM (30 kg = 34 min)
      bufferEndMin: 10 * 60 + 34 + CLEANING_BUFFER_MIN,
      seedName: 'Bold Classic Groundnut (Raw)',
      mode: 'mill',
      weightKg: 30,
      customerName: 'Demo Slot · Karthik',
      isDemo: true,
    },
    {
      token: 'LOM-1230-218',
      dateId: today,
      pressIds: [2],
      startMin: 12 * 60 + 30, // 12:30 PM
      endMin: 13 * 60 + 21, // 01:21 PM (45 kg = 51 min)
      bufferEndMin: 13 * 60 + 21 + CLEANING_BUFFER_MIN,
      seedName: 'Black Sesame (Raw · Own Seeds)',
      mode: 'own',
      weightKg: 45,
      customerName: 'Demo Slot · Meena',
      isDemo: true,
    },
  ];
}

function isValidBookingEntry(item: unknown): item is ScheduledBooking {
  if (!item || typeof item !== 'object') return false;
  const b = item as Record<string, unknown>;
  return (
    typeof b.token === 'string' &&
    b.token.length > 0 &&
    b.token.length <= 32 &&
    typeof b.dateId === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(normalizeDateId(b.dateId)) &&
    Array.isArray(b.pressIds) &&
    b.pressIds.every((id) => id === 1 || id === 2) &&
    typeof b.startMin === 'number' &&
    Number.isFinite(b.startMin) &&
    typeof b.endMin === 'number' &&
    Number.isFinite(b.endMin) &&
    typeof b.bufferEndMin === 'number' &&
    Number.isFinite(b.bufferEndMin) &&
    typeof b.weightKg === 'number' &&
    Number.isFinite(b.weightKg)
  );
}

export function loadLocalBookings(): ScheduledBooking[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return getSeedDemoBookings();
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(isValidBookingEntry).slice(0, 200);
    }
  } catch {
    // fall through to demo bookings
  }
  return getSeedDemoBookings();
}

export function loadBookings(): ScheduledBooking[] {
  return loadLocalBookings();
}

export function saveLocalBookings(bookings: ScheduledBooking[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // ignore storage quota failures
  }
}

export function saveBookings(bookings: ScheduledBooking[]): void {
  saveLocalBookings(bookings);
}

function normalizeDateId(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return formatLocalDateId(parsed);
  }
  return s;
}

function parseJsonSafely(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    return null;
  }
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function fetchLiveSchedule(): Promise<LiveScheduleState> {
  if (!isLiveSyncEnabled()) {
    return {
      bookings: loadLocalBookings(),
      millStatus: 'OPEN',
      pausedDates: [],
      synced: false,
    };
  }

  const res = await fetch(BOOKING_API_URL, { method: 'GET', cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Could not reach Google Sheet (${res.status}).`);
  }
  const rawText = await res.text();
  const data = parseJsonSafely(rawText);

  if (!data) {
    if (/Script function not found:\s*doGet/i.test(rawText)) {
      throw new Error(
        'Google Apps Script is missing doGet() — delete "function myFunction() {" and its closing "}", save, then Deploy → Manage deployments → Edit → New version.'
      );
    }
    if (/accounts\.google\.com|Sign in/i.test(rawText)) {
      throw new Error(
        'Google Sheet Web App requires sign-in. In Deploy → Manage deployments, set "Who has access" to "Anyone".'
      );
    }
    throw new Error(
      'Google Sheet returned HTML instead of JSON. Check your Apps Script deployment.'
    );
  }

  if (!data.ok) {
    throw new Error(String(data.message || 'Unexpected schedule response.'));
  }
  return {
    bookings: Array.isArray(data.bookings)
      ? (data.bookings as ScheduledBooking[]).map((b) => ({
          ...b,
          dateId: normalizeDateId(b.dateId),
        }))
      : [],
    millStatus: data.millStatus === 'PAUSED' ? 'PAUSED' : 'OPEN',
    pausedDates: Array.isArray(data.pausedDates)
      ? (data.pausedDates as unknown[]).map((d) => normalizeDateId(d))
      : [],
    synced: true,
  };
}

export async function submitLiveBooking(
  payload: LiveBookingSubmitPayload
): Promise<LiveSubmitResponse> {
  if (!isLiveSyncEnabled()) {
    return { ok: true, token: payload.token };
  }

  // Send JSON string as text/plain so Google Apps Script skips CORS preflight!
  const res = await fetch(BOOKING_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Booking server error (${res.status}). Please retry.`);
  }
  const rawText = await res.text();
  const data = parseJsonSafely(rawText);
  if (!data) {
    if (/Script function not found:\s*doPost/i.test(rawText)) {
      throw new Error(
        'Google Apps Script is missing doPost() — remove outer "function myFunction() {" wrapper and redeploy as New version.'
      );
    }
    throw new Error(
      'Google Sheet returned HTML instead of JSON. Please redeploy Code.gs as New version.'
    );
  }
  const out = data as unknown as LiveSubmitResponse;
  if (Array.isArray(out.bookings)) {
    out.bookings = out.bookings.map((b) => ({
      ...b,
      dateId: normalizeDateId(b.dateId),
    }));
  }
  return out;
}

export interface SlotCheckResult {
  available: boolean;
  reason?: string;
  conflictToken?: string;
}

export function checkSlotFit(
  bookings: ScheduledBooking[],
  dateId: string,
  pressIds: number[],
  startMin: number,
  durationMin: number
): SlotCheckResult {
  const endMin = startMin + durationMin;
  const bufferEndMin = endMin + CLEANING_BUFFER_MIN;

  if (startMin < MILL_OPEN_MIN) {
    return { available: false, reason: 'Before 09:30 AM opening' };
  }

  if (endMin > MILL_CLOSE_MIN) {
    return {
      available: false,
      reason: `Finishes at ${formatClockTime(endMin)} (after 06:00 PM close)`,
    };
  }

  const sameDay = bookings.filter((b) => b.dateId === dateId);

  for (const existing of sameDay) {
    const sharesPress = existing.pressIds.some((pid) => pressIds.includes(pid));
    if (!sharesPress) continue;

    const overlaps = startMin < existing.bufferEndMin && existing.startMin < bufferEndMin;
    if (overlaps) {
      return {
        available: false,
        conflictToken: existing.token,
        reason: `Blocked by ${existing.token} (${formatClockTime(existing.startMin)}–${formatClockTime(existing.endMin)} + ${CLEANING_BUFFER_MIN}m clean)`,
      };
    }
  }

  return { available: true };
}

export function getCandidateStartTimes(
  bookings: ScheduledBooking[],
  dateId: string,
  pressIds: number[],
  durationMin: number
): { startMin: number; check: SlotCheckResult; isExactQueueFollow: boolean }[] {
  const candidates = new Set<number>();

  for (let t = MILL_OPEN_MIN; t <= MILL_CLOSE_MIN - 30; t += 30) {
    candidates.add(t);
  }

  const exactFollowSet = new Set<number>();
  for (const b of bookings) {
    if (b.dateId === dateId && b.pressIds.some((pid) => pressIds.includes(pid))) {
      if (b.bufferEndMin >= MILL_OPEN_MIN && b.bufferEndMin < MILL_CLOSE_MIN) {
        candidates.add(b.bufferEndMin);
        exactFollowSet.add(b.bufferEndMin);
      }
    }
  }

  return Array.from(candidates)
    .sort((a, b) => a - b)
    .map((startMin) => ({
      startMin,
      check: checkSlotFit(bookings, dateId, pressIds, startMin, durationMin),
      isExactQueueFollow: exactFollowSet.has(startMin),
    }));
}

export function findFirstAvailableStart(
  bookings: ScheduledBooking[],
  dateId: string,
  pressIds: number[],
  durationMin: number
): number | null {
  const all = getCandidateStartTimes(bookings, dateId, pressIds, durationMin);
  const firstFree = all.find((c) => c.check.available);
  return firstFree ? firstFree.startMin : null;
}
