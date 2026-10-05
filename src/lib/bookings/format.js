/** Date / time formatting helpers shared across the admin panel. */
export const isoOf = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const shiftIso = (iso, days) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return isoOf(d);
};
/** Always renders "27 May 2026" (az-AZ would render "2026 M05 27"). */
export function formatDateLabel(iso, _lang = "en") {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
export function weekdayLabel(iso, lang = "en") {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(lang === "az" ? "az-AZ" : "en-GB", {
    weekday: "long",
  });
}
export function parseDurationMin(d) {
  const h = d.match(/(\d+)\s*h/);
  const m = d.match(/(\d+)\s*m(?!in)/);
  return (h ? parseInt(h[1], 10) * 60 : 0) + (m ? parseInt(m[1], 10) : 0);
}
export function addMinutes(time, mins) {
  const [hh, mm] = time.split(":").map(Number);
  const total = hh * 60 + mm + mins;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
export function timeRange(time, duration) {
  return `${time} – ${addMinutes(time, parseDurationMin(duration))}`;
}
