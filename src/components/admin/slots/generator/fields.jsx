import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
/** Labelled wrapper used by every generator input. */
export function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[12px] text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
/** Icon + title (+ description) header shown at the top of each section. */
export function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <Label className="text-[13px] font-bold">{title}</Label>
        {description && <p className="mt-0.5 text-[11.5px] text-muted-foreground">{description}</p>}
      </div>
    </div>
  );
}
export function TimeField({ label, value, onChange }) {
  return (
    <Field label={label}>
      <Input type="time" value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}
export function NumberField({ label, value, onChange, min = 1, max, step, className }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-[12px] text-muted-foreground">{label}</Label>
      <Input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
/** Lunch-break toggle with start/end time inputs. */
export function BreakBox({
  title,
  desc,
  enabled,
  onToggle,
  start,
  end,
  onStart,
  onEnd,
  bare = false,
}) {
  return (
    <div className={bare ? "space-y-3" : "rounded-2xl border border-border p-3"}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold">{title}</p>
          <p className="text-[12px] text-muted-foreground">{desc}</p>
        </div>
        <Switch checked={enabled} onCheckedChange={onToggle} />
      </div>
      {enabled && (
        <div className={cn("grid gap-3 sm:grid-cols-2", !bare && "mt-3")}>
          <TimeField label="Fasilənin başlaması" value={start} onChange={onStart} />
          <TimeField label="Fasilənin bitməsi" value={end} onChange={onEnd} />
        </div>
      )}
    </div>
  );
}
