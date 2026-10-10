import { useEffect, useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { VISCOSITY_OPTIONS } from "@/lib/maintenance-catalog";
import { useLang } from "../LanguageProvider";

const UNITS = [
  { value: "eded", az: "ədəd", en: "piece", ru: "шт." },
  { value: "litr", az: "litr", en: "liter", ru: "л" },
  { value: "kq", az: "kq", en: "kg", ru: "кг" },
  { value: "metr", az: "metr", en: "meter", ru: "м" },
  { value: "dest", az: "dəst", en: "set", ru: "компл." },
  { value: "servis", az: "xidmət", en: "service", ru: "услуга" },
];

function unitLabel(unit, lang) {
  return unit[lang] || unit.az;
}

function UnitSelect({ value, onChange, lang, label }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 rounded-md border border-input bg-background px-2 text-[12.5px] text-foreground"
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

function ModelRow({ model, oil, lang, onSave, onRemove, labels }) {
  const [name, setName] = useState(model.name || "");
  const [series, setSeries] = useState(model.series || "");
  const [viscosity, setViscosity] = useState(model.viscosity || "");
  const [unit, setUnit] = useState(model.unit || (oil ? "litr" : "eded"));

  useEffect(() => {
    setName(model.name || "");
    setSeries(model.series || "");
    setViscosity(model.viscosity || "");
    setUnit(model.unit || (oil ? "litr" : "eded"));
  }, [model.id, model.name, model.series, model.viscosity, model.unit, oil]);

  const savedUnit = model.unit || (oil ? "litr" : "eded");
  const dirty =
    name !== (model.name || "") ||
    series !== (model.series || "") ||
    (oil && viscosity !== (model.viscosity || "")) ||
    unit !== savedUnit;
  const valid = Boolean(name.trim() && series.trim() && unit && (!oil || viscosity.trim()));

  const save = () => {
    if (!dirty || !valid) return;
    onSave({
      name: name.trim(),
      series: series.trim(),
      viscosity: oil ? viscosity.trim() : null,
      unit,
    }).catch((err) => toast.error(err.message || "Save failed"));
  };

  return (
    <div className="space-y-1.5">
      <div
        className={cn(
          "grid items-center gap-2",
          oil
            ? "grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)_100px_88px_36px]"
            : "grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)_88px_36px]",
        )}
      >
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-9 text-[13px]"
        />
        <Input
          value={series}
          onChange={(e) => setSeries(e.target.value)}
          placeholder={labels.series}
          className="h-9 text-[13px]"
        />
        {oil ? (
          <select
            value={viscosity}
            onChange={(e) => setViscosity(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-2 text-[12.5px] text-foreground"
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
        <button
          type="button"
          onClick={() => onRemove().catch((err) => toast.error(err.message))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground"
          aria-label={name}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {dirty ? (
        <div className="flex justify-end">
          <Button type="button" size="sm" className="h-8" disabled={!valid} onClick={save}>
            {labels.save}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function BrandServiceCard({ heading, onAdd, onSave, onRemove }) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [series, setSeries] = useState("");
  const [viscosity, setViscosity] = useState("");
  const [unit, setUnit] = useState(heading.oil ? "litr" : "eded");
  const oil = Boolean(heading.oil);
  const count = heading.models?.length || 0;
  const labels = {
    series: t("settings.brands.series"),
    viscosity: t("settings.brands.viscosity"),
    unit: t("settings.brands.unit"),
    save: t("settings.brands.save"),
  };

  const add = async () => {
    if (!name.trim() || !series.trim() || (oil && !viscosity.trim())) return;
    try {
      await onAdd({
        name: name.trim(),
        series: series.trim(),
        viscosity: oil ? viscosity.trim() : null,
        unit,
      });
      setName("");
      setSeries("");
      setViscosity("");
      setUnit(oil ? "litr" : "eded");
    } catch (err) {
      toast.error(err.message || "Save failed");
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card text-card-foreground">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate text-[13.5px] font-semibold">{heading.title}</span>
          <span className="block text-[12px] text-muted-foreground">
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
        <div className="space-y-2 px-4 pb-4">
          <div
            className={cn(
              "grid gap-2 px-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground",
              oil
                ? "grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)_100px_88px_36px]"
                : "grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)_88px_36px]",
            )}
          >
            <span>{t("settings.brands.column")}</span>
            <span>{t("settings.brands.series")}</span>
            {oil ? <span>{t("settings.brands.viscosity")}</span> : null}
            <span>{t("settings.brands.unit")}</span>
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
          <div
            className={cn(
              "grid items-center gap-2",
              oil
                ? "grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)_100px_88px_36px]"
                : "grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)_88px_36px]",
            )}
          >
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("settings.brands.newModel")}
              className="h-9 text-[13px]"
            />
            <Input
              value={series}
              onChange={(e) => setSeries(e.target.value)}
              placeholder={t("settings.brands.series")}
              className="h-9 text-[13px]"
            />
            {oil ? (
                <select
                  value={viscosity}
                  onChange={(e) => setViscosity(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-2 text-[12.5px] text-foreground"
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
            <button
              type="button"
              onClick={add}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background"
              aria-label={t("settings.brands.addModel")}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <p className="pt-1 text-[12px] text-muted-foreground">{t("settings.brands.footer")}</p>
        </div>
      ) : null}
    </div>
  );
}
