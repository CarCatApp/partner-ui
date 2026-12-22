import { isoDate } from "@/lib/slots/time";

const DAY_MS = 86_400_000;
const daysBetween = (from, to) =>
  Math.round((new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`)) / DAY_MS);

/** Upcoming days that have slots, by service: { "pkg:1": ["2026-12-22", …] }. */
export function slotDaysByService(coverage) {
  const today = isoDate(new Date());
  const days = {};
  for (const { serviceId, date } of coverage) {
    if (date >= today) (days[serviceId] ??= new Set()).add(date);
  }
  return Object.fromEntries(Object.entries(days).map(([id, dates]) => [id, [...dates].sort()]));
}

/** When the slots of a service run out: "bad" within 2 days or with none left, "warn" within 6. */
export function coverageOf(days = []) {
  if (days.length === 0) return { lastDate: null, tone: "bad" };
  const lastDate = days[days.length - 1];
  const left = daysBetween(isoDate(new Date()), lastDate);
  return { lastDate, tone: left <= 2 ? "bad" : left <= 6 ? "warn" : "ok" };
}
