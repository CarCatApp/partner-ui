import { useEffect, useState } from "react";
import { Gauge, Layers, Sparkles } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { catalogText, uiText } from "@/lib/service-categories";
import {
  fetchIndividualServices,
  setIndividualServiceActive,
  updateIndividualServicePrices,
} from "@/lib/staff-catalog";
import { useLang } from "@/components/admin/LanguageProvider";

const TIERS = [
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

function priceText(value) {
  return value == null ? "" : String(value);
}

function parsePrice(text) {
  if (text === "") return null;
  const number = Number(text);
  if (!Number.isInteger(number) || number < 0) return undefined;
  return number;
}

function SavePricesButton({ lang, disabled, needsPrices, saving, onClick }) {
  const button = (
    <Button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-10 w-full rounded-xl text-[13px] font-semibold"
    >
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
          className="inline-flex w-full cursor-not-allowed rounded-xl outline-none focus-visible:ring-1 focus-visible:ring-ring"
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

function TierHead({ tier, lang }) {
  const Icon = tier.icon;
  const top = tier.id === "complex";
  return (
    <div
      className={cn(
        "flex h-20 items-center justify-center gap-1.5 rounded-2xl border px-3 py-3 text-center",
        top
          ? "border-primary/40 bg-primary/5 text-primary ring-1 ring-primary/20"
          : "border-border bg-card text-card-foreground",
      )}
    >
      <Icon className={cn("size-4", top ? "text-primary" : "text-muted-foreground")} />
      <span className="max-w-[110px] text-[13px] font-semibold leading-tight tracking-[-0.01em]">
        {uiText(lang, tier.az, tier.en, tier.ru)}
      </span>
    </div>
  );
}

export function IndividualCare() {
  const { lang } = useLang();
  const [services, setServices] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchIndividualServices()
      .then((body) => {
        if (!cancelled) setServices(body?.services ?? []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function shown(service, field) {
    const draft = drafts[service.id];
    if (draft && Object.prototype.hasOwnProperty.call(draft, field)) return draft[field];
    return priceText(service[field]);
  }

  function dirty(service) {
    return TIERS.some((tier) => parsePrice(shown(service, tier.field)) !== service[tier.field]);
  }

  function needsPrices(service) {
    if (service.active !== true) return false;
    return TIERS.some((tier) => shown(service, tier.field).trim() === "");
  }

  function editPrice(service, field, value) {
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

  async function toggleActive(service, active) {
    const previous = service.active;
    setBusyId(service.id);
    setError("");
    setServices((prev) => prev.map((row) => (row.id === service.id ? { ...row, active } : row)));
    try {
      const saved = await setIndividualServiceActive(service.id, active);
      setServices((prev) =>
        prev.map((row) => (row.id === service.id ? { ...row, ...saved } : row)),
      );
    } catch (err) {
      setServices((prev) =>
        prev.map((row) => (row.id === service.id ? { ...row, active: previous } : row)),
      );
      setError(err.message || "");
    } finally {
      setBusyId(null);
    }
  }

  async function savePrices(service) {
    const prices = {};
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
      prices[tier.field] = parsed;
    }
    setSavingId(service.id);
    setError("");
    try {
      const saved = await updateIndividualServicePrices(service.id, prices);
      setServices((prev) =>
        prev.map((row) => (row.id === service.id ? { ...row, ...saved } : row)),
      );
      setDrafts((prev) => {
        if (!prev[service.id]) return prev;
        const next = { ...prev };
        delete next[service.id];
        return next;
      });
    } catch (err) {
      setError(err.message || "");
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return (
      <p className="text-[13px] text-muted-foreground">
        {uiText(lang, "Yüklənir...", "Loading...", "Загрузка...")}
      </p>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <section className="overflow-x-auto">
        <table className="w-full min-w-[860px] table-fixed border-collapse">
          <colgroup>
            <col className="w-[34%]" />
            <col className="w-[18%]" />
            <col className="w-[18%]" />
            <col className="w-[18%]" />
            <col className="w-[12%]" />
          </colgroup>
          <thead>
            <tr>
              <th className="pb-4 pr-4 align-bottom text-left">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  {uiText(lang, "Xidmətlər", "Services", "Услуги")}
                </span>
              </th>
              {TIERS.map((tier) => (
                <th key={tier.id} className="px-1.5 pb-4 align-bottom">
                  <TierHead tier={tier} lang={lang} />
                </th>
              ))}
              <th className="pb-4" />
            </tr>
          </thead>
          <tbody>
            {services.map((service) => {
              const title = catalogText(service.title, lang);
              const changed = dirty(service);
              const pricesMissing = needsPrices(service);
              return (
                <tr
                  key={service.id}
                  className="border-b border-border/60 last:border-b-0 hover:bg-muted/25"
                >
                  <td className="py-2.5 pr-4 pl-3 text-[13px] leading-snug">
                    <div className="flex items-center gap-2.5">
                      <Switch
                        checked={service.active === true}
                        disabled={busyId === service.id}
                        onCheckedChange={(value) => toggleActive(service, value)}
                        aria-label={`${title} — ${uiText(lang, "aktivləşdir", "activate", "активировать")}`}
                      />
                      <span className="inline-flex h-6 min-w-[38px] shrink-0 items-center justify-center rounded-md border border-border bg-muted px-1.5 font-mono text-[11px] font-semibold tracking-[0.04em] text-foreground">
                        {service.code}
                      </span>
                      <span
                        className={cn(
                          "text-foreground",
                          service.active !== true && "text-muted-foreground line-through",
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
                          className={cn(
                            "h-10 rounded-xl border-input bg-background pr-7 text-right text-[15px] font-semibold tabular-nums tracking-[-0.02em] text-foreground",
                            tier.id === "complex" && "text-primary",
                          )}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                          ₼
                        </span>
                      </div>
                    </td>
                  ))}
                  <td className="px-1.5 py-2.5">
                    <SavePricesButton
                      lang={lang}
                      disabled={!changed || pricesMissing || savingId === service.id}
                      needsPrices={pricesMissing}
                      saving={savingId === service.id}
                      onClick={() => savePrices(service)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {error ? <p className="mt-3 text-[13px] font-medium text-destructive">{error}</p> : null}
      </section>
    </TooltipProvider>
  );
}
