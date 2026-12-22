import { CalendarDays, CalendarRange, LayoutGrid } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PRESETS } from "../constants";
import { Field, SectionHeading } from "../fields";
import type { SlotForm } from "@/components/admin/slots/generator/useSlotForm";
/** B. Date range presets + custom start/end. */
export function DateRangeSection({ form }: { form: SlotForm }) {
  const { values, set, applyPreset, today } = form;
  return (
    <section className="space-y-3">
      <SectionHeading
        icon={CalendarRange}
        title="Tarix aralığı"
        description="Slotların aktiv olacağı tarixləri təyin edin."
      />
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => applyPreset(p.id)}
            className={cn(
              "rounded-full border px-4 py-2 text-[13px] font-semibold transition",
              values.preset === p.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:bg-muted/40",
            )}
          >
            {p.id === "1w" && <CalendarDays className="mr-1.5 inline h-3.5 w-3.5" />}
            {p.id === "1m" && <CalendarRange className="mr-1.5 inline h-3.5 w-3.5" />}
            {p.id === "custom" && <LayoutGrid className="mr-1.5 inline h-3.5 w-3.5" />}
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Başlama tarixi">
          <Input
            type="date"
            min={today}
            value={values.startDate}
            onChange={(e) => {
              set("startDate", e.target.value);
              set("preset", "custom");
            }}
          />
        </Field>
        <Field label="Bitmə tarixi">
          <Input
            type="date"
            min={values.startDate}
            value={values.endDate}
            onChange={(e) => {
              set("endDate", e.target.value);
              set("preset", "custom");
            }}
          />
        </Field>
      </div>
    </section>
  );
}
