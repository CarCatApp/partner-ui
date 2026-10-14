/**
 * Derives a single request category per booking (deterministic from its id).
 * A booking always belongs to exactly one of the Xidmətlər categories
 * (lib/service-categories.js): Dövri qulluq or Təmir Xidməti və Yoxlanış.
 */
export const requestKindLabel = {
  routine: "Dövri qulluq",
  repair: "Təmir diaqnostika",
};
export const routinePackages = ["Hyper Extra"];
const repairNotes = [
  "Amortizatorlar xarabdır",
  "Əyləc diskləri səs verir",
  "Kondisioner soyutmur",
  "Sükan gücləndiricisi işləmir",
  "Mühərrik yağ sızdırır",
  "Ötürücü qutu keçidləri gecikir",
  "Generator akkumulyatoru doldurmur",
  "Ön asqı detalları taqqıldayır",
];
const inspectionScopes = [
  "Ümumi texniki yoxlanış",
  "Kompüter diaqnostikası",
  "Asqı sisteminin yoxlanışı",
  "Əyləc sisteminin yoxlanışı",
];
// Yoxlanış is part of the repair category, so its requests share one list.
const repairDetails = [...repairNotes, ...inspectionScopes];
const hash = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
};
/** Individual routine-care services (used when the request has no package). */
const routineServices = [
  "Mühərrik yağı və filtri dəyişimi",
  "Hava filtri dəyişimi",
  "Salon (kabin) filtri dəyişimi",
  "Yanacaq filtri dəyişimi",
  "Əyləc bəndləri dəyişimi",
  "Alışdırma şamları dəyişimi",
  "Soyutma mayesi (antifriz) dəyişimi",
  "Əyləc mayesi dəyişimi",
  "Sükan gücləndiricisi mayesi dəyişimi",
  "Transmissiya yağı dəyişimi",
  "Kəmər dəyişimi",
  "Təkərlərin düzlənməsi (razval)",
  "Təkərlərin balansı və yerdəyişməsi",
  "Təkərlərin dəyişimi",
  "Akkumulyator dəyişimi",
];
function labelOf(routine, repair) {
  if (routine && repair) return `${requestKindLabel.routine} + ${requestKindLabel.repair}`;
  if (repair) return requestKindLabel.repair;
  return requestKindLabel.routine;
}
function pickServices(h) {
  const count = 1 + ((h >>> 5) % 3);
  const picked = [];
  for (let i = 0; i < count; i++) {
    const s = routineServices[(h >>> (3 + i * 4)) % routineServices.length];
    if (!picked.includes(s)) picked.push(s);
  }
  return picked;
}
export function bookingRequest(id) {
  const h = hash(String(id ?? ""));
  const roll = h % 6;
  const routine = roll < 4;
  const repair = roll >= 2;
  const both = routine && repair;
  const usePackage = both || ((h >>> 7) & 1) === 0;
  const packageName = routine && usePackage
    ? routinePackages[(h >>> 3) % routinePackages.length]
    : null;
  const services = routine && (both || !packageName) ? pickServices(h) : undefined;
  return {
    kind: both ? "both" : repair ? "repair" : "routine",
    label: labelOf(routine, repair),
    ...(packageName ? { packageName } : {}),
    ...(services ? { services } : {}),
    ...(repair ? { detail: repairDetails[(h >>> 3) % repairDetails.length] } : {}),
  };
}
/**
 * Slot row prefers the booking payload. Seed rows still derive a request from the id.
 */
export function requestOf(booking) {
  if (!booking) return bookingRequest("");
  const inspection = booking.inspection;
  const services = (booking.individualServices || []).map((s) => s.name).filter(Boolean);
  const packageName = booking.packageName || booking.package?.name || null;
  const fromApi = inspection || services.length > 0 || packageName || booking.serviceLabel;
  if (!fromApi) return bookingRequest(booking.id);
  const repair = Boolean(inspection?.message);
  const routine = Boolean(packageName) || services.length > 0;
  return {
    kind: routine && repair ? "both" : repair ? "repair" : "routine",
    label: booking.serviceLabel || labelOf(routine, repair),
    ...(packageName ? { packageName } : {}),
    ...(services.length ? { services } : {}),
    ...(repair ? { detail: inspection.message } : {}),
    createdAt: inspection?.createdAt || null,
  };
}
/**
 * Deterministic "sorğu yaradıldı" timestamp: a few days/hours before the
 * service date, derived from the booking id so it never changes between renders.
 */
export function requestCreatedAt(id, serviceDate) {
  const h = hash(`${id}:created`);
  const daysBefore = 1 + (h % 12);
  const hour = 8 + ((h >>> 4) % 12);
  const minute = (h >>> 9) % 60;
  const d = new Date(`${serviceDate}T00:00:00`);
  d.setDate(d.getDate() - daysBefore);
  d.setHours(hour, minute, 0, 0);
  return d;
}
/** "14 Aug 2026, 11:35" */
export function formatCreatedAt(d) {
  return `${d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
