import { CalendarDays } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { BreakBox, NumberField, SectionHeading, TimeField } from "../fields";
import type { SlotForm } from "@/components/admin/slots/generator/useSlotForm";
const WEEKEND_DAYS: { label: string; key: "saturday" | "sunday" }[] = [
  { label: "Şənbə", key: "saturday" },
  { label: "Bazar", key: "sunday" },
];
/** D. Weekend rules. */
export function WeekendSection({ form }: { form: SlotForm }) {
  const { values, set, weekendOn } = form;
  return (
    <section className="space-y-3">
      <SectionHeading
        icon={CalendarDays}
        title="Həftəsonu qaydaları"
        description="Şənbə və bazar üçün ayrıca iş qrafiki təyin edin."
      />
      <div className="grid gap-2.5 sm:grid-cols-2">
        {WEEKEND_DAYS.map((d) => (
          <div
            key={d.key}
            className={cn(
              "flex items-center justify-between rounded-lg border p-3 transition",
              values[d.key] ? "border-primary bg-primary/5" : "border-border",
            )}
          >
            <span className="text-[13.5px] font-medium">{d.label}</span>
            <Switch checked={values[d.key]} onCheckedChange={(v) => set(d.key, v)} />
          </div>
        ))}
      </div>

      {weekendOn && (
        <div className="grid gap-3 rounded-lg border border-border bg-background p-3 sm:grid-cols-2">
          <TimeField
            label="Həftəsonu — başlama"
            value={values.weekendStart}
            onChange={(v) => set("weekendStart", v)}
          />
          <TimeField
            label="Həftəsonu — bitmə"
            value={values.weekendEnd}
            onChange={(v) => set("weekendEnd", v)}
          />
          <NumberField
            label="Həftəsonu — eyni vaxtda slot sayı"
            value={values.weekendCapacity}
            onChange={(v) => set("weekendCapacity", v)}
            max={50}
            className="sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <BreakBox
              bare
              title="Həftəsonu nahar fasiləsi"
              desc="Aktiv olarsa, həftəsonu seçilən saat aralığında slot yaradılmayacaq."
              enabled={values.weekendBreakEnabled}
              onToggle={(v) => set("weekendBreakEnabled", v)}
              start={values.weekendBreakStart}
              end={values.weekendBreakEnd}
              onStart={(v) => set("weekendBreakStart", v)}
              onEnd={(v) => set("weekendBreakEnd", v)}
            />
          </div>
        </div>
      )}
    </section>
  );
}
