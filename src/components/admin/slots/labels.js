import { carePackageLabel } from "@/lib/care-packages";
import { individualServiceLabel } from "@/lib/individual-services";
import { catalogText, REPAIR_DIAGNOSTICS } from "@/lib/service-categories";
/**
 * Human labels for the bookable service types. Same two categories as the
 * Xidmətlər page (lib/service-categories.js): Alqı-Satqı was removed and
 * Yoxlanış is part of the repair line.
 */
export const SERVICE_LABELS = {
  routine: "Dövri Qulluq",
  repair: REPAIR_DIAGNOSTICS.title.az,
};
export const SERVICE_IDS = ["routine", "repair"];
export const SOURCE_LABELS = {
  phone: "Telefon zəngi",
  walkin: "Canlı gəliş / Walk-in",
  app: "Tətbiq üzərindən",
  partner: "Partnyor",
};
export const BOOKING_STATUS_LABELS = {
  pending: "Gözləyir",
  accepted: "Qəbul edildi",
  completed: "Tamamlandı",
  cancelled: "Ləğv edildi",
};
export const BOOKING_STATUS_CLS = {
  pending: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  accepted: "bg-primary/15 text-primary",
  completed: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  cancelled: "bg-destructive/15 text-destructive",
};
/**
 * Resolves a slot's service_item_id to one of the four main service categories.
 */
export function serviceCategory(id) {
  if (isRoutineId(id)) return SERVICE_LABELS.routine;
  return SERVICE_LABELS[id] ?? id;
}
/**
 * Resolves a slot's service_item_id to a human label.
 * Routine sub-selections are stored as `pkg:<packageId>` / `svc:<lineItemId>`.
 */
export function serviceLabel(id, lang = "az") {
  if (id === "repair") return catalogText(REPAIR_DIAGNOSTICS.title, lang);
  if (SERVICE_LABELS[id]) return SERVICE_LABELS[id];
  if (id.startsWith("pkg:")) {
    return carePackageLabel(id) || id;
  }
  if (id.startsWith("svc:")) {
    return individualServiceLabel(id) || id;
  }
  return id;
}
/** True when the id belongs to the Dövri Qulluq family. */
export const isRoutineId = (id) =>
  id === "routine" || id.startsWith("pkg:") || id.startsWith("svc:");
