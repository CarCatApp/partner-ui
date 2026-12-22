import type { Lang } from "@/types/common";

/** Date / time formatting helpers shared across the admin panel. */
export const isoOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const shiftIso = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return isoOf(d);
};
const AZ_MONTHS = [
  "yan",
  "fev",
  "mar",
  "apr",
  "may",
  "iyn",
  "iyl",
  "avq",
  "sen",
  "okt",
  "noy",
  "dek",
];
const AZ_WEEKDAYS = ["B.", "B.e.", "Ç.a.", "Ç.", "C.a.", "C.", "Ş."];
const EN_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const RU_MONTHS = [
  "янв",
  "фев",
  "мар",
  "апр",
  "май",
  "июн",
  "июл",
  "авг",
  "сен",
  "окт",
  "ноя",
  "дек",
];
const EN_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const RU_WEEKDAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

function partsOf(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

/** "20 dek 2026" in az. en/ru keep their own short month names. */
export function formatDateLabel(iso: string, lang: Lang = "az") {
  const d = partsOf(iso);
  if (!d) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const year = d.getFullYear();
  if (lang === "az") return `${day} ${AZ_MONTHS[d.getMonth()]} ${year}`;
  if (lang === "ru") return `${day} ${RU_MONTHS[d.getMonth()]} ${year}`;
  return `${day} ${EN_MONTHS[d.getMonth()]} ${year}`;
}

export function weekdayLabel(iso: string, lang: Lang = "en") {
  const d = partsOf(iso);
  if (!d) return "";
  if (lang === "az") return AZ_WEEKDAYS[d.getDay()];
  if (lang === "ru") return RU_WEEKDAYS[d.getDay()];
  return EN_WEEKDAYS[d.getDay()];
}

const WEEKDAY_NAMES = {
  az: ["Bazar", "Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  ru: ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"],
};

/** Full name of the weekday: "Çərşənbə axşamı". */
export function weekdayName(iso: string, lang: Lang = "az") {
  const d = partsOf(iso);
  return d ? (WEEKDAY_NAMES[lang] ?? WEEKDAY_NAMES.az)[d.getDay()] : "";
}
export function parseDurationMin(d: string) {
  const h = d.match(/(\d+)\s*h/);
  const m = d.match(/(\d+)\s*m(?!in)/);
  return (h ? parseInt(h[1], 10) * 60 : 0) + (m ? parseInt(m[1], 10) : 0);
}
export function addMinutes(time: string, mins: number) {
  const [hh, mm] = time.split(":").map(Number);
  const total = hh * 60 + mm + mins;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
export function timeRange(time: string, duration: string) {
  return `${time} – ${addMinutes(time, parseDurationMin(duration))}`;
}
