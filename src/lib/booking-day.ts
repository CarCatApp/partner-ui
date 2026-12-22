const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Calendar day shown on the booking row, as dd.MM.yyyy. */
export function bookingDayLabel(iso: string) {
  const match = DAY.exec(String(iso || "").trim());
  if (!match) return "";
  return `${match[3]}.${match[2]}.${match[1]}`;
}

/**
 * True when the booking day is today or earlier in Asia/Baku.
 * A missing day stays open: the row cannot prove the day is still ahead.
 */
export function bookingDayHasArrived(booking: { date: string }, now = new Date()) {
  const day = String(booking?.date || "").trim();
  if (!DAY.test(day)) return true;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Baku",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value || "";
  const today = `${pick("year")}-${pick("month")}-${pick("day")}`;
  return day <= today;
}
