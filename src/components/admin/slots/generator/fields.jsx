import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
const clockSelectCls =
  "h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm tabular-nums text-foreground shadow-sm outline-none [color-scheme:light] focus:ring-1 focus:ring-ring dark:[color-scheme:dark] [.red_&]:[color-scheme:dark]";

function clockParts(value) {
  const [rawH = "00", rawM = "00"] = (value || "00:00").split(":");
  const hour = rawH.padStart(2, "0");
  const minute = rawM.padStart(2, "0");
  return [HOURS.includes(hour) ? hour : "00", MINUTES.includes(minute) ? minute : "00"];
}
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
  const [hour, minute] = clockParts(value);
  return (
    <Field label={label}>
      <div className="flex items-center gap-1.5">
        <select
          aria-label={`${label} saat`}
          className={clockSelectCls}
          value={hour}
          onChange={(e) => onChange(`${e.target.value}:${minute}`)}
        >
          {HOURS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <span className="text-sm font-semibold text-foreground" aria-hidden="true">
          :
        </span>
        <select
          aria-label={`${label} dəqiqə`}
          className={clockSelectCls}
          value={minute}
          onChange={(e) => onChange(`${hour}:${e.target.value}`)}
        >
          {MINUTES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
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
