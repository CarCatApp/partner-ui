import { Paperclip, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Field, MileageInput, PresetBtn, inputClass } from "./fields";
import { ProductPicker } from "./ProductPicker";
import {
  MILEAGE_PRESETS,
  MONTH_PRESETS,
  addMonths,
  finalAmount,
  serviceLabel,
} from "./service-catalog";
export function ServiceCard({ svc, index, total, lang, t, onChange, onRemove }) {
  const az = lang === "az";
  /** Editing the final amount recalculates the discount percentage. */
  const onFinalChange = (v) => {
    const p = parseFloat(svc.price) || 0;
    const f = parseFloat(v);
    let discount = svc.discount;
    if (v === "") discount = "";
    else if (p > 0 && !Number.isNaN(f)) {
      const pct = Math.min(Math.max(((p - f) / p) * 100, 0), 100);
      discount = String(Math.round(pct * 100) / 100);
    }
    onChange({ finalOverride: v, discount });
  };
  return (
    <div className="rounded-2xl border border-border bg-muted/30 p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div className="text-[14px] font-semibold">
          {t("comp.section")}
          {total > 1 && (
            <span className="ml-2 text-muted-foreground font-normal">#{index + 1}</span>
          )}
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={az ? "Xidməti sil" : "Remove service"}
          title={az ? "Xidməti sil" : "Remove service"}
          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <Field label={t("comp.svcName")}>
        <input
          readOnly
          value={serviceLabel(svc.name, lang)}
          className="w-full h-11 rounded-xl bg-muted border border-border px-3.5 text-[13px] text-foreground/80 cursor-default"
        />
      </Field>

      <ProductPicker svc={svc} lang={lang} onChange={onChange} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label={t("comp.price")} required>
            <input
              type="number"
              inputMode="decimal"
              placeholder="0.00"
              value={svc.price}
              onChange={(e) => onChange({ price: e.target.value, finalOverride: "" })}
              className={`${inputClass} tabular-nums`}
            />
          </Field>
          <Field label={az ? "Endirim (%)" : "Discount (%)"}>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              placeholder="0"
              value={svc.discount}
              onChange={(e) => onChange({ discount: e.target.value, finalOverride: "" })}
              className={`${inputClass} tabular-nums`}
            />
          </Field>
          <Field label={az ? "Yekun məbləğ (₼)" : "Final amount (₼)"}>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              placeholder="0.00"
              value={
                svc.finalOverride !== ""
                  ? svc.finalOverride
                  : finalAmount(svc.price, svc.discount).toFixed(2)
              }
              onChange={(e) => onFinalChange(e.target.value)}
              className={`${inputClass} font-semibold tabular-nums`}
            />
          </Field>
        </div>

        <Field label={t("comp.compDate")} required>
          <input
            type="date"
            value={svc.compDate}
            onChange={(e) => onChange({ compDate: e.target.value })}
            className={inputClass}
          />
        </Field>

        <div className={svc.nextDateOff ? "opacity-50" : ""}>
          <div className="flex items-center justify-between mb-1.5">
            <div className="text-[12.5px] font-medium">{t("comp.nextDate")}</div>
            <Switch
              checked={!svc.nextDateOff}
              onCheckedChange={(on) =>
                onChange({ nextDateOff: !on, nextDate: on ? svc.nextDate : "" })
              }
              className="scale-90"
            />
          </div>
          <input
            type="date"
            disabled={svc.nextDateOff}
            value={svc.nextDate}
            onChange={(e) => onChange({ nextDate: e.target.value })}
            className={`${inputClass} disabled:cursor-not-allowed`}
          />
          <div className="grid grid-cols-4 gap-2 mt-2">
            {MONTH_PRESETS.map((m) => (
              <PresetBtn
                key={m}
                disabled={svc.nextDateOff}
                onClick={() => onChange({ nextDate: addMonths(svc.compDate, m) })}
              >
                +{m}
                <br />
                <span className="text-[10px] font-normal text-muted-foreground">months</span>
              </PresetBtn>
            ))}
          </div>
        </div>

        <Field label={t("comp.curMileage")} required>
          <MileageInput
            value={svc.curMileage}
            onChange={(v) => onChange({ curMileage: v })}
            placeholder="45000"
          />
        </Field>

        <div className={svc.nextMileageOff ? "opacity-50" : ""}>
          <div className="flex items-center justify-between mb-1.5">
            <div className="text-[12.5px] font-medium">{t("comp.nextMileage")}</div>
            <Switch
              checked={!svc.nextMileageOff}
              onCheckedChange={(on) =>
                onChange({ nextMileageOff: !on, nextMileage: on ? svc.nextMileage : "" })
              }
              className="scale-90"
            />
          </div>
          <MileageInput
            value={svc.nextMileage}
            onChange={(v) => onChange({ nextMileage: v })}
            placeholder="50000"
            disabled={svc.nextMileageOff}
          />
          <div className="grid grid-cols-4 gap-2 mt-2">
            {MILEAGE_PRESETS.map((km) => (
              <PresetBtn
                key={km}
                disabled={svc.nextMileageOff}
                onClick={() =>
                  onChange({ nextMileage: String((parseInt(svc.curMileage || "0", 10) || 0) + km) })
                }
              >
                +{km.toLocaleString("en-US").replace(/,/g, " ")}
                <br />
                <span className="text-[10px] font-normal text-muted-foreground">km</span>
              </PresetBtn>
            ))}
          </div>
        </div>
      </div>

      <div>
        <div className="text-[12.5px] font-medium mb-1.5">
          {t("comp.notes")}{" "}
          <span className="text-muted-foreground font-normal">{t("comp.optional")}</span>
        </div>
        <textarea
          value={svc.notes}
          onChange={(e) => onChange({ notes: e.target.value })}
          rows={3}
          placeholder={t("comp.notesPh")}
          className="w-full rounded-xl border border-border bg-background p-3.5 text-[13px] text-foreground outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 resize-none"
        />
      </div>

      <div>
        <div className="text-[12.5px] font-medium mb-1.5">
          {t("comp.attach")}{" "}
          <span className="text-muted-foreground font-normal">{t("comp.optional")}</span>
        </div>
        <label className="flex items-center justify-center gap-2 h-20 rounded-xl border border-dashed border-border bg-background/60 text-[12.5px] text-muted-foreground hover:bg-accent/30 cursor-pointer transition-colors">
          <Paperclip className="h-4 w-4" />
          <span>{az ? "Fayl yüklə və ya buraya at" : "Upload or drop files here"}</span>
          <input type="file" multiple className="hidden" />
        </label>
      </div>
    </div>
  );
}
