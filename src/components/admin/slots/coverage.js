import { isoDate } from "@/lib/slots/store";
import { isRoutineId } from "./labels";
const dayDiff = (a, b) =>
  Math.round(
    (new Date(`${a}T00:00:00`).getTime() - new Date(`${b}T00:00:00`).getTime()) / 86400000,
  );
/** Matches a slot against a tab key ("routine" aggregates every pkg:/svc: key). */
function matches(slot, key) {
  if (key === "routine") return isRoutineId(slot.service_item_id);
  return slot.service_item_id === key;
}
export function slotCoverage(slots, key) {
  const today = isoDate(new Date());
  const dates = new Set();
  let free = 0;
  let count = 0;
  let lastDate = null;
  for (const s of slots) {
    if (s.state === "closed" || s.date < today || !matches(s, key)) continue;
    dates.add(s.date);
    count += 1;
    free += Math.max(0, s.capacity - s.bookings.length);
    if (!lastDate || s.date > lastDate) lastDate = s.date;
  }
  return { days: dates.size, lastDate, free, slots: count };
}
/** Short Azerbaijani insight sentence for a coverage result. */
export function coverageInsight(c) {
  if (!c.lastDate || c.days === 0) {
    return {
      title: "Növbə yoxdur",
      detail: "Bu başlıq üzrə aktiv slot yoxdur — yeni slot yaratmaq lazımdır.",
      tone: "bad",
      left: 0,
      days: 0,
    };
  }
  const left = dayDiff(c.lastDate, isoDate(new Date()));
  const tone = left <= 2 ? "bad" : left <= 6 ? "warn" : "ok";
  return {
    title: `${c.days} gün üçün növbə mövcuddur`,
    detail:
      left <= 0
        ? "Növbə bu gün bitir — təcili yeni slot yaradın."
        : `${left} gündən sonra bu başlıqda slotlar bitəcək — yeni slot yaratmaq lazım olacaq.`,
    tone,
    left,
    days: c.days,
  };
}
