import { CheckCheck, ShieldCheck, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../fields";
const BOOKING_MODES = [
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
function ModePicker({ value, onChange }) {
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
              "flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition",
              isOn
                ? "border-primary bg-primary/5 shadow-sm"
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
              <span className="block text-[12px] text-muted-foreground">{m.desc}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
/** A2. Booking mode: instant book vs approval required, per weekday / weekend. */
export function BookingModeSection({ form }) {
  const { values, set, weekendOn } = form;
  return (
    <section className="space-y-3">
      <SectionHeading
        icon={ShieldCheck}
        title="Rezervasiya qaydası"
        description="Həftəiçi və həftəsonu üçün rezervasiyanın təsdiq qaydasını ayrıca seçin."
      />
      <div className="space-y-2 rounded-2xl border border-border p-3">
        <p className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
          Həftəiçi (B.e–Cümə · 1–5)
        </p>
        <ModePicker value={values.bookingMode} onChange={(v) => set("bookingMode", v)} />
      </div>
      {weekendOn && (
        <div className="space-y-2 rounded-2xl border border-primary/20 bg-primary/[0.03] p-3">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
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
