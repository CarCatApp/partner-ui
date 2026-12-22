import { RefreshCw, Wrench } from "lucide-react";
import type { Lang, LocalizedText } from "@/types/common";
import type { LucideIcon } from "lucide-react";

interface CategoryLook {
  Icon: LucideIcon;
  chip: string;
}

const LOOK: Record<string, CategoryLook> = {
  routine: {
    Icon: RefreshCw,
    chip: "bg-violet-100 text-violet-700",
  },
  repair_inspection: {
    Icon: Wrench,
    chip: "bg-amber-100 text-amber-700",
  },
};

const FALLBACK: CategoryLook = {
  Icon: Wrench,
  chip: "bg-muted text-muted-foreground",
};

export function categoryLook(code: string) {
  return LOOK[code] ?? FALLBACK;
}

export const REPAIR_DIAGNOSTICS: Record<"title" | "description", LocalizedText> = {
  title: {
    az: "Təmir və diaqnostika",
    en: "Repair and diagnostics",
    ru: "Ремонт и диагностика",
  },
  description: {
    az: "Təmir və diaqnostika",
    en: "Repair and diagnostics",
    ru: "Ремонт и диагностика",
  },
};

export function catalogText(map: LocalizedText | undefined, lang: Lang) {
  if (!map) return "";
  return map[lang] || map.az || map.en || map.ru || "";
}

/** az / en / ru. RU boşsa EN. */
export function uiText(lang: Lang, az: string, en: string, ru: string) {
  if (lang === "ru") return ru || en;
  if (lang === "en") return en;
  return az;
}
