import { useSyncExternalStore } from "react";
export const SERVICE_CENTER_ID = "sc-hyperservis-baku";
const SERVICE_NAMES = [
  "Engine Oil Change",
  "Air Filter Change",
  "Cabin Filter Change",
  "Fuel Filter Change",
  "Brake Pads",
  "Brake Fluid",
  "Coolant Change",
  "Transmission Fluid",
  "Timing Belt",
  "Wheel alignment (razval)",
  "Wheel Balancing",
  "Tire Change",
  "Battery Replacement",
  "Spark / Glow Plugs",
  "Air Conditioning Service",
  "General Diagnostics",
];
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const STORAGE_KEY = "carcat.slotgen.v2";
function seed() {
  return {
    service_items: SERVICE_NAMES.map((name) => ({
      id: `svc-${slug(name)}`,
      name,
      is_active: true,
    })),
    service_slots: [],
  };
}
let db = seed();
let hydrated = false;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* ignore */
  }
}
/** Shift stored slot dates forward so the earliest day is always "today". */
function realign(data) {
  const slots = data.service_slots;
  if (!slots?.length) return data;
  const today = isoDate(new Date());
  let min = slots[0].date;
  for (const s of slots) if (s.date < min) min = s.date;
  if (min >= today) return data;
  const shift = Math.round(
    (new Date(`${today}T00:00:00`).getTime() - new Date(`${min}T00:00:00`).getTime()) / 86400000,
  );
  if (shift <= 0) return data;
  return {
    ...data,
    service_slots: slots.map((s) => {
      const date = addDays(s.date, shift);
      return {
        ...s,
        date,
        id: `slot-${date}-${s.start_time}-${s.service_item_id}`.replace(/:/g, ""),
      };
    }),
  };
}
function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.service_items?.length) {
        db = realign(parsed);
        if (db !== parsed) persist();
      }
    }
  } catch {
    /* ignore */
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      db = realign(JSON.parse(e.newValue));
      emit();
    } catch {
      /* ignore */
    }
  });
  emit();
}
const commit = () => {
  persist();
  emit();
};
/* ------------------------------- helpers -------------------------------- */
export const toMin = (t) => {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};
export const toTime = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
export const isoDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};
const DAY_NAMES = [
  "Bazar",
  "Bazar ertəsi",
  "Çərşənbə axşamı",
  "Çərşənbə",
  "Cümə axşamı",
  "Cümə",
  "Şənbə",
];
export const dayName = (iso) => DAY_NAMES[new Date(`${iso}T00:00:00`).getDay()] ?? "";
export const dayIndex = (iso) => new Date(`${iso}T00:00:00`).getDay();
/** Stable, human-friendly reservation code derived from the slot id. */
export function slotCode(slotId) {
  let h = 2166136261;
  for (let i = 0; i < slotId.length; i++) {
    h ^= slotId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const code = String((h >>> 0) % 1000000).padStart(6, "0");
  return `CC-${code}`;
}
const overlaps = (aS, aE, bS, bE) => aS < bE && bS < aE;
export function slotStatus(slot) {
  if (slot.state === "closed") return "closed";
  const n = slot.bookings.length;
  if (n >= slot.capacity) return "full";
  if (n > 0) return "partial";
  return "available";
}
/* ------------------------------ read API -------------------------------- */
function subscribe(cb) {
  hydrate();
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const getSnapshot = () => db;
export function useSlotDb() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
/* ----------------------------- mutations -------------------------------- */
export function generateSlots(opts) {
  const now = new Date().toISOString();
  const created = [];
  const modeUpdates = new Map();
  let skippedOverlap = 0;
  let skippedDays = 0;
  const dayCount =
    Math.floor(
      (new Date(`${opts.endDate}T00:00:00`).getTime() -
        new Date(`${opts.startDate}T00:00:00`).getTime()) /
        86400000,
    ) + 1;
  for (let i = 0; i < Math.max(dayCount, 0); i++) {
    const date = addDays(opts.startDate, i);
    const dow = dayIndex(date);
    const isWeekend = dow === 0 || dow === 6;
    let dayStart = toMin(opts.workStart);
    let dayEnd = toMin(opts.workEnd);
    let dayCapacity = opts.capacity;
    let dayMode = opts.bookingMode;
    if (isWeekend && opts.weekend.enabled) {
      if ((dow === 6 && opts.weekend.saturdayOff) || (dow === 0 && opts.weekend.sundayOff)) {
        skippedDays++;
        continue;
      }
      dayStart = toMin(opts.weekend.start);
      dayEnd = toMin(opts.weekend.end);
      if (opts.weekend.capacity && opts.weekend.capacity > 0) dayCapacity = opts.weekend.capacity;
      if (opts.weekend.bookingMode) dayMode = opts.weekend.bookingMode;
    }
    if (dayEnd <= dayStart) {
      skippedDays++;
      continue;
    }
    const weekendBrEnabled = isWeekend && opts.weekend.enabled && opts.weekend.breakEnabled;
    const brS = weekendBrEnabled
      ? toMin(opts.weekend.breakStart)
      : opts.breakEnabled
        ? toMin(opts.breakStart)
        : -1;
    const brE = weekendBrEnabled
      ? toMin(opts.weekend.breakEnd)
      : opts.breakEnabled
        ? toMin(opts.breakEnd)
        : -1;
    const skipBreak = weekendBrEnabled || opts.breakEnabled;
    for (let s = dayStart; s + opts.durationMin <= dayEnd; s += opts.durationMin) {
      const e = s + opts.durationMin;
      if (skipBreak && overlaps(s, e, brS, brE)) continue;
      for (const itemId of opts.serviceItemIds) {
        const exact = [...db.service_slots, ...created].find(
          (x) =>
            x.service_item_id === itemId &&
            x.date === date &&
            x.start_time === toTime(s) &&
            x.end_time === toTime(e),
        );
        if (exact) {
          modeUpdates.set(exact.id, dayMode);
          skippedOverlap++;
          continue;
        }
        const clashes = [...db.service_slots, ...created].filter(
          (x) =>
            x.service_item_id === itemId &&
            x.date === date &&
            overlaps(s, e, toMin(x.start_time), toMin(x.end_time)),
        );
        if (clashes.length > 0) {
          for (const clash of clashes) modeUpdates.set(clash.id, dayMode);
          skippedOverlap++;
          continue;
        }
        created.push({
          id: `slot-${date}-${toTime(s)}-${itemId}`.replace(/:/g, ""),
          service_center_id: SERVICE_CENTER_ID,
          service_item_id: itemId,
          date,
          start_time: toTime(s),
          end_time: toTime(e),
          capacity: dayCapacity,
          bookings: [],
          state: "open",
          booking_mode: dayMode,
          created_at: now,
          updated_at: now,
        });
      }
    }
  }
  let updated = 0;
  const updatedSlots = db.service_slots.map((slot) => {
    const mode = modeUpdates.get(slot.id);
    if (!mode || slot.booking_mode === mode) return slot;
    updated++;
    return { ...slot, booking_mode: mode, updated_at: now };
  });
  db = { ...db, service_slots: [...updatedSlots, ...created] };
  commit();
  return { created: created.length, updated, skippedOverlap, skippedDays };
}
/** Toggle open/closed. Slots with bookings can't be closed. */
export function setSlotsState(ids, state) {
  let changed = 0;
  const now = new Date().toISOString();
  db = {
    ...db,
    service_slots: db.service_slots.map((s) => {
      if (!ids.includes(s.id)) return s;
      if (state === "closed" && s.bookings.length > 0) return s;
      if (s.state === state) return s;
      changed++;
      return { ...s, state, updated_at: now };
    }),
  };
  if (changed) commit();
  return changed;
}
export function deleteSlots(ids) {
  const before = db.service_slots.length;
  db = {
    ...db,
    service_slots: db.service_slots.filter((s) => !(ids.includes(s.id) && s.bookings.length === 0)),
  };
  const removed = before - db.service_slots.length;
  if (removed) commit();
  return removed;
}
export function addManualBooking(slotId, data) {
  let ok = false;
  const now = new Date().toISOString();
  db = {
    ...db,
    service_slots: db.service_slots.map((s) => {
      if (s.id !== slotId) return s;
      if (s.state === "closed" || s.bookings.length >= s.capacity) return s;
      ok = true;
      return {
        ...s,
        bookings: [
          ...s.bookings,
          {
            id: `bk-${Date.now()}`,
            created_at: now,
            status: bookingMode(s) === "instant" ? "accepted" : "pending",
            ...data,
          },
        ],
        updated_at: now,
      };
    }),
  };
  if (ok) commit();
  return ok;
}
/** Booking mode of a slot; legacy slots require approval. */
export function bookingMode(s) {
  return s.booking_mode ?? "approval";
}
export function removeBooking(slotId, bookingId) {
  let ok = false;
  const now = new Date().toISOString();
  db = {
    ...db,
    service_slots: db.service_slots.map((s) => {
      if (s.id !== slotId) return s;
      const next = s.bookings.filter((b) => b.id !== bookingId);
      if (next.length === s.bookings.length) return s;
      ok = true;
      return { ...s, bookings: next, updated_at: now };
    }),
  };
  if (ok) commit();
  return ok;
}
export function clearAllSlots() {
  db = { ...db, service_slots: [] };
  commit();
}
/** Reduce/raise the online capacity of a slot (never below current bookings). */
export function setSlotCapacity(slotId, capacity) {
  let ok = false;
  const now = new Date().toISOString();
  db = {
    ...db,
    service_slots: db.service_slots.map((s) => {
      if (s.id !== slotId) return s;
      const next = Math.max(s.bookings.length, Math.min(50, Math.max(0, Math.round(capacity))));
      if (next === s.capacity) return s;
      ok = true;
      return { ...s, capacity: next, updated_at: now };
    }),
  };
  if (ok) commit();
  return ok;
}
/** Close / reopen every slot of one service for a whole day. */
export function setDayState(date, serviceItemId, state) {
  const ids = db.service_slots
    .filter((s) => s.date === date && s.service_item_id === serviceItemId)
    .map((s) => s.id);
  return setSlotsState(ids, state);
}
export function setBookingStatus(slotId, bookingId, status) {
  let ok = false;
  const now = new Date().toISOString();
  db = {
    ...db,
    service_slots: db.service_slots.map((s) => {
      if (s.id !== slotId) return s;
      return {
        ...s,
        bookings: s.bookings.map((b) => {
          if (b.id !== bookingId) return b;
          ok = true;
          return { ...b, status };
        }),
        updated_at: now,
      };
    }),
  };
  if (ok) commit();
  return ok;
}
