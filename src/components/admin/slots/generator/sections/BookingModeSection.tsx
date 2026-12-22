import { CheckCheck, ShieldCheck, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../fields";
import type { SlotForm } from "@/components/admin/slots/generator/useSlotForm";
import type { BookingMode } from "@/types/api";
import type { LucideIcon } from "lucide-react";
const BOOKING_MODES: { id: BookingMode; icon: LucideIcon; title: string; desc: string }[] = [
  {
    id: "instant",
    icon: Zap,
    title: "Ani rezervasiya (Instant book)",
    desc: "Müştəri slotu seçən kimi rezervasiya avtomatik təsdiqlənir.",
  },
  {
    id: "approval",
    icon: CheckCheck,
    title: "Təsdiqli rezervasiya (Approval book)",
    desc: "Sorğu «Gözləyən» siyahısına düşür, admin təsdiqləyir.",
  },
];
interface ModePickerProps {
  value: BookingMode;
  onChange: (mode: BookingMode) => void;
}

function ModePicker({ value, onChange }: ModePickerProps) {
  return (
    <div className="grid gap-2.5">
      {BOOKING_MODES.map((m) => {
        const isOn = value === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg border p-3 text-left transition",
              isOn
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50 hover:bg-muted/40",
            )}
          >
            <span
              className={cn(
                "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border",
                isOn ? "bg-primary/10 text-primary" : "bg-muted/40 text-muted-foreground",
              )}
            >
              <m.icon className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold">{m.title}</span>
              <span className="block text-[13px] text-muted-foreground">{m.desc}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
/** A2. Booking mode: instant book vs approval required, per weekday / weekend. */
export function BookingModeSection({ form }: { form: SlotForm }) {
  const { values, set, weekendOn } = form;
  return (
    <section className="space-y-3">
      <SectionHeading
        icon={ShieldCheck}
        title="Rezervasiya qaydası"
        description="Həftəiçi və həftəsonu üçün rezervasiyanın təsdiq qaydasını ayrıca seçin."
      />
      <div className="space-y-2 rounded-lg border border-border p-3">
        <p className="text-[13px] font-semibold text-muted-foreground">Həftəiçi (B.e–Cümə · 1–5)</p>
        <ModePicker value={values.bookingMode} onChange={(v) => set("bookingMode", v)} />
      </div>
      {weekendOn && (
        <div className="space-y-2 rounded-lg border border-border bg-background p-3">
          <p className="text-[13px] font-semibold text-muted-foreground">
            Həftəsonu (Şənbə–Bazar · 6–7)
          </p>
          <ModePicker
            value={values.weekendBookingMode}
            onChange={(v) => set("weekendBookingMode", v)}
          />
        </div>
      )}
    </section>
  );
}
