import { Clock } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BreakBox, Field, NumberField, SectionHeading, TimeField } from "../fields";
import type { SlotForm } from "@/components/admin/slots/generator/useSlotForm";
/** C. Working hours, interval, capacity and lunch break. */
export function HoursSection({ form }: { form: SlotForm }) {
  const { values, set } = form;
  return (
    <section className="space-y-3">
      <SectionHeading
        icon={Clock}
        title="İş saatları və interval"
        description="İş qrafiki və eyni vaxtda qəbul ediləcək avtomobillərin sayını seçin."
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TimeField
          label="İşə başlama saatı"
          value={values.workStart}
          onChange={(v) => set("workStart", v)}
        />
        <TimeField
          label="İşin bitmə saatı"
          value={values.workEnd}
          onChange={(v) => set("workEnd", v)}
        />
        <Field label="Interval (adım)">
          <Select value={values.duration} onValueChange={(v) => set("duration", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30 dəqiqə</SelectItem>
              <SelectItem value="60">60 dəqiqə</SelectItem>
              <SelectItem value="custom">Fərdi interval</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        {values.duration === "custom" && (
          <NumberField
            label="Fərdi interval (dəq)"
            value={values.customDuration}
            onChange={(v) => set("customDuration", v)}
            min={5}
            step={5}
          />
        )}
        <NumberField
          label="Eyni vaxtda göstəriləcək slot sayı"
          value={values.capacity}
          onChange={(v) => set("capacity", v)}
          max={50}
          className="sm:col-span-2"
        />
      </div>

      <BreakBox
        title="Nahar fasiləsi"
        desc="Aktiv olarsa, seçilən saat aralığında slot yaradılmayacaq."
        enabled={values.breakEnabled}
        onToggle={(v) => set("breakEnabled", v)}
        start={values.breakStart}
        end={values.breakEnd}
        onStart={(v) => set("breakStart", v)}
        onEnd={(v) => set("breakEnd", v)}
      />
    </section>
  );
}
