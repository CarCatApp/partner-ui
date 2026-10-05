export const STATUS_META = {
  available: {
    label: "Boş",
    cls: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 ring-emerald-500/25",
  },
  partial: {
    label: "Qismən dolu",
    cls: "bg-amber-500/12 text-amber-600 dark:text-amber-400 ring-amber-500/25",
  },
  full: { label: "Tam dolu", cls: "bg-destructive/12 text-destructive ring-destructive/25" },
  closed: { label: "Bağlı", cls: "bg-muted text-muted-foreground ring-border" },
};
/** Color theme for routine package sub-tabs (Hyper Extra). */
const ROUTINE_THEMES = {
  "pkg:hyper": {
    active: "border-primary bg-primary/10 text-primary",
    inactive: "border-border text-muted-foreground hover:text-primary",
    dot: "bg-primary",
  },
};
export function routineKeyColor(key) {
  return ROUTINE_THEMES[key] ?? null;
}
const MONTHS_SHORT = [
  "Yan",
  "Fev",
  "Mar",
  "Apr",
  "May",
  "İyn",
  "İyl",
  "Avq",
  "Sen",
  "Okt",
  "Noy",
  "Dek",
];
/** "2026-08-17" -> "17 Avq" */
export function formatDayLabel(iso) {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}
