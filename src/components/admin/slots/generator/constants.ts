import { Sparkles, Wrench } from "lucide-react";
import { REPAIR_DIAGNOSTICS } from "@/lib/service-categories";
import type { LocalizedText } from "@/types/common";
import type { LucideIcon } from "lucide-react";

export type ServiceLine = "routine" | "repair";
export type Preset = "1w" | "1m" | "custom";
// Same two categories as the Xidmətlər page (see lib/service-categories.ts):
// Alqı-satqı was removed and Yoxlanış is part of the repair line.
export const ICONS: Record<ServiceLine, LucideIcon> = {
  routine: Sparkles,
  repair: Wrench,
};
export const LABELS: Record<ServiceLine, LocalizedText> = {
  routine: { az: "Dövri qulluq", en: "Routine care", ru: "Плановое обслуживание" },
  repair: REPAIR_DIAGNOSTICS.title,
};
export const HINTS: Record<ServiceLine, LocalizedText> = {
  routine: {
    az: "Dövri qulluq üzrə xidmətlər",
    en: "Routine care services",
    ru: "Услуги планового обслуживания",
  },
  repair: REPAIR_DIAGNOSTICS.description,
};
/** Display order of the service lines in the generator. */
export const ORDER: ServiceLine[] = ["routine", "repair"];
export const PRESETS: { id: Preset; label: string }[] = [
  { id: "1w", label: "Növbəti 1 həftə" },
  { id: "1m", label: "Növbəti 1 ay" },
  { id: "custom", label: "Fərdi tarix" },
];
