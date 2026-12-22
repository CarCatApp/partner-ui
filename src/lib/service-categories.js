import { RefreshCw, Wrench } from "lucide-react";

const LOOK = {
  routine: {
    Icon: RefreshCw,
    chip: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
  },
  repair_inspection: {
    Icon: Wrench,
    chip: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  },
};

const FALLBACK = {
  Icon: Wrench,
  chip: "bg-muted text-muted-foreground",
};

export function categoryLook(code) {
  return LOOK[code] ?? FALLBACK;
}

export const REPAIR_DIAGNOSTICS = {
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

export function catalogText(map, lang) {
  if (!map) return "";
  return map[lang] || map.az || map.en || map.ru || "";
}

/** az / en / ru. RU boşsa EN. */
export function uiText(lang, az, en, ru) {
  if (lang === "ru") return ru || en;
  if (lang === "en") return en;
  return az;
}
