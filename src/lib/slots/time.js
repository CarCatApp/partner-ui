export const toMin = (t) => {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

export const isoDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};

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
