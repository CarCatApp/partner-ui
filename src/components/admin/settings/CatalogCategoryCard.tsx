import { useEffect, useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, errorMessage } from "@/lib/utils";
import { VISCOSITY_OPTIONS } from "@/lib/maintenance-catalog";
import { useLang } from "../LanguageProvider";
import type { BrandModel, BrandModelBody, BrandModelService } from "@/types/api";
import type { Lang } from "@/types/common";

interface Unit extends Record<Lang, string> {
  value: string;
}

const UNITS: Unit[] = [
  { value: "eded", az: "ədəd", en: "piece", ru: "шт." },
  { value: "litr", az: "litr", en: "liter", ru: "л" },
  { value: "kq", az: "kq", en: "kg", ru: "кг" },
  { value: "metr", az: "metr", en: "meter", ru: "м" },
  { value: "dest", az: "dəst", en: "set", ru: "компл." },
  { value: "servis", az: "xidmət", en: "service", ru: "услуга" },
];

function unitLabel(unit: Unit, lang: Lang) {
  return unit[lang] || unit.az;
}

interface UnitSelectProps {
  value: string;
  onChange: (unit: string) => void;
  lang: Lang;
  label: string;
}

function UnitSelect({ value, onChange, lang, label }: UnitSelectProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-11 min-w-0 rounded-lg border border-input bg-card px-2 text-sm"
      aria-label={label}
    >
      {UNITS.map((unit) => (
        <option key={unit.value} value={unit.value}>
          {unitLabel(unit, lang)}
        </option>
      ))}
    </select>
  );
}

function priceStr(v: number | null | undefined) {
  return v == null ? "" : String(v);
}

function toPriceBody(raw: string) {
  if (raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

interface ModelRowProps {
  model: BrandModel;
  oil: boolean;
  lang: Lang;
  onSave: (body: BrandModelBody) => Promise<unknown>;
  onRemove: () => Promise<unknown>;
  labels: Record<"series" | "viscosity" | "unit" | "price" | "save", string>;
}

function ModelRow({ model, oil, lang, onSave, onRemove, labels }: ModelRowProps) {
  const [name, setName] = useState(model.name || "");
  const [series, setSeries] = useState(model.series || "");
  const [viscosity, setViscosity] = useState(model.viscosity || "");
  const [unit, setUnit] = useState(model.unit || (oil ? "litr" : "eded"));
  const [price, setPrice] = useState(priceStr(model.price));

  useEffect(() => {
    setName(model.name || "");
    setSeries(model.series || "");
    setViscosity(model.viscosity || "");
    setUnit(model.unit || (oil ? "litr" : "eded"));
    setPrice(priceStr(model.price));
  }, [model.id, model.name, model.series, model.viscosity, model.unit, model.price, oil]);

  const savedUnit = model.unit || (oil ? "litr" : "eded");
  const dirty =
    name !== (model.name || "") ||
    series !== (model.series || "") ||
    (oil && viscosity !== (model.viscosity || "")) ||
    unit !== savedUnit ||
    price !== priceStr(model.price);
  const valid = Boolean(name.trim() && series.trim() && unit && (!oil || viscosity.trim()));

  const save = () => {
    if (!dirty || !valid) return;
    onSave({
      name: name.trim(),
      series: series.trim(),
      viscosity: oil ? viscosity.trim() : null,
      unit,
      price: toPriceBody(price),
    }).catch((err) => toast.error(errorMessage(err) || "Save failed"));
  };

  const cols = oil
    ? "grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)_84px_84px_96px_44px]"
    : "grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)_84px_96px_44px]";

  return (
    <div className="space-y-1.5">
      <div className={cn("grid items-center gap-1.5", cols)}>
        <Input value={name} onChange={(e) => setName(e.target.value)} className="min-w-0" />
        <Input
          value={series}
          onChange={(e) => setSeries(e.target.value)}
          placeholder={labels.series}
          className="min-w-0"
        />
        {oil ? (
          <select
            value={viscosity}
            onChange={(e) => setViscosity(e.target.value)}
            className="h-11 min-w-0 rounded-lg border border-input bg-card px-2 text-sm"
            aria-label={labels.viscosity}
          >
            <option value="">{labels.viscosity}</option>
            {VISCOSITY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        ) : null}
        <UnitSelect value={unit} lang={lang} label={labels.unit} onChange={setUnit} />
        <Input
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="0"
          className="min-w-0 px-2 tabular-nums"
          aria-label={labels.price}
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={() => onRemove().catch((err) => toast.error(errorMessage(err)))}
          aria-label={name}
        >
          <Trash2 />
        </Button>
      </div>
      {dirty ? (
        <div className="flex justify-end">
          <Button type="button" size="sm" disabled={!valid} onClick={save}>
            {labels.save}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

interface BrandServiceCardProps {
  heading: BrandModelService;
  onAdd: (body: BrandModelBody) => Promise<unknown>;
  onSave: (modelId: number, body: BrandModelBody) => Promise<unknown>;
  onRemove: (modelId: number) => Promise<unknown>;
}

export function BrandServiceCard({ heading, onAdd, onSave, onRemove }: BrandServiceCardProps) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [series, setSeries] = useState("");
  const [viscosity, setViscosity] = useState("");
  const [unit, setUnit] = useState(heading.oil ? "litr" : "eded");
  const [price, setPrice] = useState("");
  const oil = Boolean(heading.oil);
  const count = heading.models?.length || 0;
  const labels = {
    series: t("settings.brands.series"),
    viscosity: t("settings.brands.viscosity"),
    unit: t("settings.brands.unit"),
    price: t("settings.brands.price"),
    save: t("settings.brands.save"),
  };
  const cols = oil
    ? "grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)_84px_84px_96px_44px]"
    : "grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)_84px_96px_44px]";

  const add = async () => {
    if (!name.trim() || !series.trim() || (oil && !viscosity.trim())) return;
    try {
      await onAdd({
        name: name.trim(),
        series: series.trim(),
        viscosity: oil ? viscosity.trim() : null,
        unit,
        price: toPriceBody(price),
      });
      setName("");
      setSeries("");
      setViscosity("");
      setUnit(oil ? "litr" : "eded");
      setPrice("");
    } catch (err) {
      toast.error(errorMessage(err) || "Save failed");
    }
  };

  return (
    <div className="rounded-lg bg-background">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate text-base font-semibold">{heading.title}</span>
          <span className="block text-[13px] text-muted-foreground">
            {oil
              ? t("settings.brands.oils").replace("{n}", String(count))
              : t("settings.brands.count").replace("{n}", String(count))}
          </span>
        </span>
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 text-muted-foreground", open && "rotate-180")}
        />
      </button>

      {open ? (
        <div className="overflow-x-auto px-4 pb-5 sm:px-5">
          <div className="min-w-[560px] space-y-2">
            <div className={cn("grid gap-1.5 px-0.5 text-[13px] text-muted-foreground", cols)}>
              <span>{t("settings.brands.column")}</span>
              <span>{t("settings.brands.series")}</span>
              {oil ? <span>{t("settings.brands.viscosity")}</span> : null}
              <span>{t("settings.brands.unit")}</span>
              <span>{t("settings.brands.price")}</span>
              <span />
            </div>
            {(heading.models || []).map((model) => (
              <ModelRow
                key={model.id}
                model={model}
                oil={oil}
                lang={lang}
                labels={labels}
                onSave={(body) => onSave(model.id, body)}
                onRemove={() => onRemove(model.id)}
              />
            ))}
            <div className={cn("grid items-center gap-1.5", cols)}>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("settings.brands.newModel")}
                className="min-w-0"
              />
              <Input
                value={series}
                onChange={(e) => setSeries(e.target.value)}
                placeholder={t("settings.brands.series")}
                className="min-w-0"
              />
              {oil ? (
                <select
                  value={viscosity}
                  onChange={(e) => setViscosity(e.target.value)}
                  className="h-11 min-w-0 rounded-lg border border-input bg-card px-2 text-sm"
                  aria-label={t("settings.brands.viscosity")}
                >
                  <option value="">{t("settings.brands.viscosity")}</option>
                  {VISCOSITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : null}
              <UnitSelect
                value={unit}
                lang={lang}
                label={t("settings.brands.unit")}
                onChange={setUnit}
              />
              <Input
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0"
                className="min-w-0 px-2 tabular-nums"
                aria-label={t("settings.brands.price")}
              />
              <Button
                type="button"
                size="icon"
                onClick={add}
                aria-label={t("settings.brands.addModel")}
              >
                <Plus />
              </Button>
            </div>
            <p className="pt-1 text-[13px] text-muted-foreground">{t("settings.brands.footer")}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
