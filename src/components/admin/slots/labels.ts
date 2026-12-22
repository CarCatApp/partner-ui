import { carePackageLabel } from "@/lib/care-packages";
import { individualServiceLabel } from "@/lib/individual-services";
import { catalogText, REPAIR_DIAGNOSTICS } from "@/lib/service-categories";
import type { Lang } from "@/types/common";

/**
 * Human label of a slot's service: "repair", `pkg:<packageId>` or `svc:<individualServiceId>`.
 * The last two are routine care.
 */
export function serviceLabel(id: string, lang: Lang = "az") {
  if (id === "repair") return catalogText(REPAIR_DIAGNOSTICS.title, lang);
  if (id.startsWith("pkg:")) return carePackageLabel(id) || id;
  if (id.startsWith("svc:")) return individualServiceLabel(id) || id;
  return id;
}
