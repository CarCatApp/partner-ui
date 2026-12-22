import { useEffect, useState } from "react";
import { Gauge, Layers, Sparkles } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn, errorMessage } from "@/lib/utils";
import { catalogText, uiText } from "@/lib/service-categories";
import {
  fetchIndividualServices,
  setIndividualServiceActive,
  updateIndividualServicePrices,
} from "@/lib/staff-catalog";
import { useLang } from "@/components/admin/LanguageProvider";
import { PriceTableSkeleton } from "./Skeletons";
import type { IndividualService, PriceField, ServicePrices } from "@/types/api";
import type { Lang } from "@/types/common";
import type { LucideIcon } from "lucide-react";

interface Tier extends Record<Lang, string> {
  id: string;
  field: PriceField;
  icon: LucideIcon;
}

const TIERS: Tier[] = [
  { id: "simple", field: "priceSimple", icon: Sparkles, az: "Sadə", en: "Simple", ru: "Простой" },
  {
    id: "medium",
    field: "priceMedium",
    icon: Layers,
    az: "Nisbətən mürəkkəb",
    en: "Moderate",
    ru: "Средний",
  },
  {
    id: "complex",
    field: "priceComplex",
    icon: Gauge,
    az: "Mürəkkəb",
    en: "Complex",
    ru: "Сложный",
  },
];

function priceText(value: number | null | undefined) {
  return value == null ? "" : String(value);
}

function parsePrice(text: string) {
  if (text === "") return null;
  const number = Number(text);
  if (!Number.isInteger(number) || number < 0) return undefined;
  return number;
}

interface SavePricesButtonProps {
  lang: Lang;
  disabled: boolean;
  needsPrices: boolean;
  saving: boolean;
  onClick: () => void;
}

function SavePricesButton({ lang, disabled, needsPrices, saving, onClick }: SavePricesButtonProps) {
  const button = (
    <Button type="button" disabled={disabled} onClick={onClick} size="lg" className="w-full">
      {saving
        ? uiText(lang, "Saxlanır...", "Saving...", "Сохранение...")
        : uiText(lang, "Saxla", "Save", "Сохранить")}
    </Button>
  );
  if (!needsPrices) return button;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className="inline-flex w-full cursor-not-allowed rounded-full outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {button}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top">
        <p>{uiText(lang, "3 qiyməti də əlavə edin", "Add all 3 prices", "Добавьте все 3 цены")}</p>
      </TooltipContent>
    </Tooltip>
  );
}

interface TierHeadProps {
  tier: Tier;
  lang: Lang;
}

function TierHead({ tier, lang }: TierHeadProps) {
  const Icon = tier.icon;
  return (
    <div className="flex h-16 items-center justify-center gap-2 rounded-lg bg-background px-3 text-center">
      <Icon className="size-4 text-muted-foreground" />
      <span className="max-w-[110px] text-sm font-semibold leading-tight">
        {uiText(lang, tier.az, tier.en, tier.ru)}
      </span>
    </div>
  );
}

export function IndividualCare() {
  const { lang } = useLang();
  const [services, setServices] = useState<IndividualService[]>([]);
  const [drafts, setDrafts] = useState<Record<number, Partial<Record<PriceField, string>>>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeDraft, setActiveDraft] = useState<Record<number, boolean>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchIndividualServices()
      .then((body) => {
        if (!cancelled) setServices(body?.services ?? []);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function shown(service: IndividualService, field: PriceField): string {
    return drafts[service.id]?.[field] ?? priceText(service[field]);
  }

  function activeOf(service: IndividualService) {
    return activeDraft[service.id] ?? service.active === true;
  }

  function pricesDirty(service: IndividualService) {
    return TIERS.some((tier) => parsePrice(shown(service, tier.field)) !== service[tier.field]);
  }

  function rowDirty(service: IndividualService) {
    return activeOf(service) !== (service.active === true) || pricesDirty(service);
  }

  function needsPrices(service: IndividualService) {
    if (!activeOf(service)) return false;
    return TIERS.some((tier) => shown(service, tier.field).trim() === "");
  }

  function editPrice(service: IndividualService, field: PriceField, value: string) {
    setDrafts((prev) => ({
      ...prev,
      [service.id]: {
        priceSimple: shown(service, "priceSimple"),
        priceMedium: shown(service, "priceMedium"),
        priceComplex: shown(service, "priceComplex"),
        ...prev[service.id],
        [field]: value,
      },
    }));
  }

  function toggleActive(service: IndividualService, active: boolean) {
    setActiveDraft((prev) => ({ ...prev, [service.id]: active }));
  }

  async function saveAll() {
    const targets = services.filter(rowDirty);
    const prices: Record<number, ServicePrices> = {};
    for (const service of targets) {
      if (needsPrices(service)) {
        setError(
          uiText(lang, "3 qiyməti də əlavə edin", "Add all 3 prices", "Добавьте все 3 цены"),
        );
        return;
      }
      const row: ServicePrices = {};
      for (const tier of TIERS) {
        const parsed = parsePrice(shown(service, tier.field));
        if (parsed === undefined) {
          setError(
            uiText(
              lang,
              "Qiymət tam ədəd olmalıdır",
              "Price must be a whole number",
              "Цена должна быть целым числом",
            ),
          );
          return;
        }
        row[tier.field] = parsed;
      }
      prices[service.id] = row;
    }
    setSaving(true);
    setError("");
    try {
      let nextServices = services;
      for (const service of targets) {
        let saved = service;
        if (activeOf(service) !== (service.active === true)) {
          saved = {
            ...saved,
            ...(await setIndividualServiceActive(service.id, activeOf(service))),
          };
        }
        if (pricesDirty(service)) {
          saved = {
            ...saved,
            ...(await updateIndividualServicePrices(service.id, prices[service.id])),
          };
        }
        nextServices = nextServices.map((row) =>
          row.id === service.id ? { ...row, ...saved } : row,
        );
      }
      setServices(nextServices);
      setDrafts({});
      setActiveDraft({});
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <PriceTableSkeleton label={uiText(lang, "Yüklənir...", "Loading...", "Загрузка...")} />;
  }

  return (
    <TooltipProvider delayDuration={200}>
      <section className="glass overflow-x-auto rounded-2xl p-4 sm:p-6">
        <table className="w-full min-w-[760px] table-fixed border-collapse">
          <colgroup>
            <col className="w-[40%]" />
            <col className="w-[20%]" />
            <col className="w-[20%]" />
            <col className="w-[20%]" />
          </colgroup>
          <thead>
            <tr>
              <th className="pb-4 pr-4 align-bottom text-left">
                <span className="text-[13px] font-medium text-muted-foreground">
                  {uiText(lang, "Xidmətlər", "Services", "Услуги")}
                </span>
              </th>
              {TIERS.map((tier) => (
                <th key={tier.id} className="px-1.5 pb-4 align-bottom">
                  <TierHead tier={tier} lang={lang} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {services.map((service) => {
              const title = catalogText(service.title, lang);
              const on = activeOf(service);
              return (
                <tr key={service.id} className="border-b border-border last:border-b-0">
                  <td className="py-2.5 pr-4 pl-3 text-sm leading-snug">
                    <div className="flex items-center gap-2.5">
                      <Switch
                        checked={on}
                        disabled={saving}
                        onCheckedChange={(value) => toggleActive(service, value)}
                        aria-label={`${title} — ${uiText(lang, "aktivləşdir", "activate", "активировать")}`}
                      />
                      <span className="inline-flex h-6 min-w-[38px] shrink-0 items-center justify-center rounded-full bg-background px-2 text-[12px] font-semibold text-foreground">
                        {service.code}
                      </span>
                      <span
                        className={cn(
                          "text-foreground",
                          !on && "text-muted-foreground line-through",
                        )}
                      >
                        {title}
                      </span>
                    </div>
                  </td>
                  {TIERS.map((tier) => (
                    <td key={tier.id} className="px-1.5 py-2.5">
                      <div className="relative mx-auto w-full max-w-[130px]">
                        <Input
                          type="number"
                          min={0}
                          step="1"
                          value={shown(service, tier.field)}
                          placeholder="0"
                          onChange={(e) => editPrice(service, tier.field, e.target.value)}
                          aria-label={`${title} — ${uiText(lang, tier.az, tier.en, tier.ru)}`}
                          className="pr-8 text-right font-semibold tabular-nums"
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                          ₼
                        </span>
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="sticky bottom-0 mt-4 bg-card py-3">
          <SavePricesButton
            lang={lang}
            disabled={
              !services.some(rowDirty) ||
              services.some((row) => rowDirty(row) && needsPrices(row)) ||
              saving
            }
            needsPrices={services.some((row) => rowDirty(row) && needsPrices(row))}
            saving={saving}
            onClick={saveAll}
          />
        </div>
        {error ? <p className="mt-3 text-[13px] font-medium text-destructive">{error}</p> : null}
      </section>
    </TooltipProvider>
  );
}
