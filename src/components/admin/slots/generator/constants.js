import { Sparkles, Wrench } from "lucide-react";
// Same two categories as the Xidmətlər page (see lib/service-categories.js):
// Alqı-satqı was removed and Yoxlanış is part of the repair line.
export const ICONS = {
  routine: Sparkles,
  repair: Wrench,
};
export const LABELS = {
  routine: "Dövri qulluq",
  repair: "Təmir xidməti və Yoxlanış",
};
export const HINTS = {
  routine: "Dövri qulluq üzrə xidmətlər",
  repair: "Avtomobil təmir və yoxlanış xidmətləri",
};
/** Display order of the service lines in the generator. */
export const ORDER = ["routine", "repair"];
export const PRESETS = [
  { id: "1w", label: "Növbəti 1 həftə" },
  { id: "1m", label: "Növbəti 1 ay" },
  { id: "custom", label: "Fərdi tarix" },
];
