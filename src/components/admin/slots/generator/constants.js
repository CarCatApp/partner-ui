import { Sparkles, Wrench } from "lucide-react";
import { REPAIR_DIAGNOSTICS } from "@/lib/service-categories";
// Same two categories as the Xidmətlər page (see lib/service-categories.js):
// Alqı-satqı was removed and Yoxlanış is part of the repair line.
export const ICONS = {
  routine: Sparkles,
  repair: Wrench,
};
export const LABELS = {
  routine: { az: "Dövri qulluq", en: "Routine care", ru: "Плановое обслуживание" },
  repair: REPAIR_DIAGNOSTICS.title,
};
export const HINTS = {
  routine: {
    az: "Dövri qulluq üzrə xidmətlər",
    en: "Routine care services",
    ru: "Услуги планового обслуживания",
  },
  repair: REPAIR_DIAGNOSTICS.description,
};
/** Display order of the service lines in the generator. */
export const ORDER = ["routine", "repair"];
export const PRESETS = [
  { id: "1w", label: "Növbəti 1 həftə" },
  { id: "1m", label: "Növbəti 1 ay" },
  { id: "custom", label: "Fərdi tarix" },
];
