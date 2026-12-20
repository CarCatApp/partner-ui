import { useLang } from "@/components/admin/LanguageProvider";

export function formatClock(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function dayDiff(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return Math.round((startOfDay(new Date()) - startOfDay(d)) / 86400000);
}

export function dayKey(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function formatThreadStamp(iso, labels) {
  if (!iso) return "";
  const diff = dayDiff(iso);
  if (diff == null) return "";
  if (diff <= 0) return formatClock(iso);
  if (diff === 1) return labels?.yesterday || "";
  const names = labels?.weekdays;
  const index = new Date(iso).getDay();
  if (Array.isArray(names) && names[index]) return names[index];
  return formatClock(iso);
}

export function formatChatDayLabel(iso, labels) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const month = labels?.months?.[d.getMonth()] || "";
  const datePart = `${d.getDate()} ${month}`.trim();
  const diff = dayDiff(iso);
  if (diff != null && diff <= 0 && labels?.today) return `${labels.today}, ${datePart}`;
  if (diff === 1 && labels?.yesterday) return `${labels.yesterday}, ${datePart}`;
  return datePart;
}

export function formatUpcomingWhen(iso, months) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = months?.[d.getMonth()] || "";
  const clock = formatClock(iso);
  return `${day} ${month} ${d.getFullYear()} · ${clock}`.replace(/\s+/g, " ").trim();
}

const TERMINAL = new Set(["completed", "rejected", "cancelled", "canceled", "no_show"]);

export function threadBucket(row) {
  const booking = row?.booking;
  if (!booking) return "none";
  const status = String(booking.status || "").toLowerCase();
  const start = booking.slotStart ? new Date(booking.slotStart).getTime() : NaN;
  const future = Number.isFinite(start) && start >= Date.now();
  if (TERMINAL.has(status) || (Number.isFinite(start) && !future)) return "past";
  if (future) return "upcoming";
  return "none";
}

export function isConfirmedUpcoming(booking) {
  if (!booking?.slotStart) return false;
  const status = String(booking.status || "").toLowerCase();
  if (
    status !== "confirmed" &&
    status !== "auto_accepted" &&
    status !== "accepted" &&
    status !== "processing"
  )
    return false;
  const start = new Date(booking.slotStart).getTime();
  return Number.isFinite(start) && start >= Date.now();
}

export function previewLabels(t) {
  return {
    image: t("chat.previewImage"),
    audio: t("chat.previewAudio"),
    file: t("chat.previewFile"),
    time: t("chat.previewTime"),
    empty: t("chat.previewEmpty"),
  };
}

export function useChatCalendar() {
  const { t, lang } = useLang();
  return {
    lang,
    months: Array.from({ length: 12 }, (_, i) => t(`chat.month.${i}`)),
    weekdays: Array.from({ length: 7 }, (_, i) => t(`chat.weekday.${i}`)),
    today: t("chat.today"),
    yesterday: t("chat.yesterday"),
  };
}
