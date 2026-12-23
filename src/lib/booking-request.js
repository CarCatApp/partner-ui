/**
 * Derives a single request category per booking (deterministic from its id).
 * A booking always belongs to exactly one of the Xidmətlər categories
 * (lib/service-categories.js): Dövri qulluq or Təmir və diaqnostika.
 */
export const requestKindLabel = {
  routine: "Dövri qulluq",
  repair: "Təmir və diaqnostika",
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
  };
}
const AZ_MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avq", "sen", "okt", "noy", "dek"];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const RU_MONTHS = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

function zonedParts(value, timeZone) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const zone = timeZone || "Asia/Baku";
  const bag = {};
  for (const part of new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: zone,
  }).formatToParts(d)) {
    bag[part.type] = part.value;
  }
  return {
    day: (bag.day ?? "01").padStart(2, "0"),
    month: Number(bag.month ?? 1) - 1,
    year: bag.year ?? "",
    hour: (bag.hour ?? "00").padStart(2, "0"),
    minute: (bag.minute ?? "00").padStart(2, "0"),
  };
}

/** Tooltip stamp without the year: "20 dek, 13:53". Missing value is —. */
export function formatTimelineAt(value, timeZone = "Asia/Baku", lang = "az") {
  if (value == null || value === "") return "—";
  const parts = zonedParts(value, timeZone);
  if (!parts) return "—";
  const months = lang === "ru" ? RU_MONTHS : lang === "en" ? EN_MONTHS : AZ_MONTHS;
  return `${parts.day} ${months[parts.month]}, ${parts.hour}:${parts.minute}`;
}

/** 95 → "+1 saat 35 dəq", -10 → "−10 dəq", 0 → "0 dəq". Missing is —. */
export function formatSignedMinutes(total, lang = "az", signed = true) {
  if (total == null || total === "") return "—";
  const n = Number(total);
  if (!Number.isFinite(n)) return "—";
  const language = lang === "en" || lang === "ru" ? lang : "az";
  const sign = !signed || n === 0 ? "" : n > 0 ? "+" : "−";
  const abs = Math.abs(Math.trunc(n));
  if (abs < 1) return signed && n === 0 ? `0 ${leadUnit(language, "min", 0)}` : `0 ${leadUnit(language, "min", 0)}`;
  const days = Math.floor(abs / 1440);
  const hours = Math.floor((abs % 1440) / 60);
  const mins = abs % 60;
  const bits = [];
  if (days) bits.push(`${days} ${leadUnit(language, "day", days)}`);
  if (hours) bits.push(`${hours} ${leadUnit(language, "hour", hours)}`);
  if (mins) bits.push(`${mins} ${leadUnit(language, "min", mins)}`);
  return `${sign}${bits.join(" ")}`;
}

export function minutesSince(from, now = Date.now()) {
  if (from == null || from === "") return null;
  const start = from instanceof Date ? from.getTime() : new Date(from).getTime();
  if (Number.isNaN(start)) return null;
  return Math.trunc((now - start) / 60000);
}

/** 74 → "1 saat 14 dəqiqə". Used in late-start sentences. */
export function formatDurationWords(total, lang = "az") {
  return durationWords(total, lang);
}

function durationWords(total, lang) {
  const language = lang === "en" || lang === "ru" ? lang : "az";
  const abs = Math.abs(Math.trunc(total));
  const days = Math.floor(abs / 1440);
  const hours = Math.floor((abs % 1440) / 60);
  const mins = abs % 60;
  const bits = [];
  if (days) {
    bits.push(
      language === "az"
        ? `${days} gün`
        : `${days} ${leadUnit(language, "day", days)}`,
    );
  }
  if (hours) {
    bits.push(
      language === "az"
        ? `${hours} saat`
        : `${hours} ${leadUnit(language, "hour", hours)}`,
    );
  }
  if (mins || bits.length === 0) {
    bits.push(
      language === "az"
        ? `${mins} dəqiqə`
        : `${mins} ${language === "en" ? (mins === 1 ? "minute" : "minutes") : "мин"}`,
    );
  }
  return bits.join(" ");
}

/** +12 → late sentence, 0 → on time, -18 → early sentence. */
export function formatStartDiff(total, lang = "az") {
  if (total == null || total === "") return "—";
  const n = Number(total);
  if (!Number.isFinite(n)) return "—";
  const language = lang === "en" || lang === "ru" ? lang : "az";
  const minutes = Math.trunc(n);
  if (minutes === 0) {
    if (language === "en") return "Started on time";
    if (language === "ru") return "Начали вовремя";
    return "tam zamanında başlanıldı";
  }
  const span = durationWords(minutes, language);
  if (minutes > 0) {
    if (language === "en") return `Started ${span} late`;
    if (language === "ru") return `Начали на ${span} позже`;
    return `xidmətə vaxtından ${span} gec başlanıldı`;
  }
  if (language === "en") return `Started ${span} early`;
  if (language === "ru") return `Начали на ${span} раньше`;
  return `xidmətə vaxtından ${span} erkən başlanıldı`;
}

/** Whole minutes between two instants. Under a minute is 0. Negative or invalid is empty. */
export function formatLeadTime(from, to, lang = "az") {
  if (from == null || to == null || from === "" || to === "") return null;
  const start = from instanceof Date ? from.getTime() : new Date(from).getTime();
  const end = to instanceof Date ? to.getTime() : new Date(to).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
  const total = Math.floor((end - start) / 60000);
  const language = lang === "en" || lang === "ru" ? lang : "az";
  if (total < 1) return `0 ${leadUnit(language, "min", 0)}`;
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const mins = total % 60;
  const parts = [];
  if (days) parts.push(`${days} ${leadUnit(language, "day", days)}`);
  if (hours) parts.push(`${hours} ${leadUnit(language, "hour", hours)}`);
  if (mins) parts.push(`${mins} ${leadUnit(language, "min", mins)}`);
  return parts.join(" ");
}

function leadUnit(lang, kind, n) {
  if (kind === "min") {
    if (lang === "ru") return "мин";
    if (lang === "en") return n === 1 || n === 0 ? "min" : "mins";
    return "dəq";
  }
  if (kind === "hour") {
    if (lang === "ru") return ruPlural(n, "час", "часа", "часов");
    if (lang === "en") return n === 1 ? "hour" : "hours";
    return "saat";
  }
  if (lang === "ru") return ruPlural(n, "день", "дня", "дней");
  if (lang === "en") return n === 1 ? "day" : "days";
  return "gün";
}

function ruPlural(n, one, few, many) {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}
