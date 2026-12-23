/** Shared input shell used across the completion form. */
export const inputClass =
  "w-full h-11 rounded-xl bg-background border border-border px-3.5 text-[13px] text-foreground outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15";

/** Light red fill while a required field is empty. Pulse is the border after Complete is clicked. */
export function emptyTone(empty, pulse) {
  if (!empty) return "";
  const fill = "!bg-red-50 !text-neutral-950 placeholder:!text-neutral-500";
  return pulse ? `${fill} field-pulse` : fill;
}

export function Field({ label, required, invalid, children }) {
  return (
    <div data-invalid={invalid ? "true" : undefined}>
      <div className="text-[12.5px] font-medium mb-1.5">
        {label} {required && <span className="text-destructive">*</span>}
      </div>
      {children}
    </div>
  );
}
export function PresetBtn({ children, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="h-12 rounded-lg border border-border bg-background text-[11.5px] font-semibold leading-tight text-center hover:border-primary/40 hover:bg-accent/40 transition-colors tabular-nums disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-background disabled:hover:border-border"
    >
      {children}
    </button>
  );
}
const KM_PER_MILE = 1.609344;

export function kmToMile(km) {
  if (km === "" || km == null || Number.isNaN(Number(km))) return "";
  return String(Math.round(Number(km) / KM_PER_MILE));
}

export function mileToKm(mile) {
  if (mile === "" || mile == null || Number.isNaN(Number(mile))) return "";
  return String(Math.round(Number(mile) * KM_PER_MILE));
}

export function MileageInput({ value, onChange, placeholder, disabled, empty, pulse, unit = "km" }) {
  const preview = unit === "mi" ? mileToKm(value) : kmToMile(value);
  const previewUnit = unit === "mi" ? "km" : "mi";
  return (
    <div>
      <div className="relative">
        <input
          type="number"
          inputMode="numeric"
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} pr-11 tabular-nums disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground ${emptyTone(empty, pulse)}`}
        />
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] text-muted-foreground font-medium pointer-events-none">
          {unit}
        </span>
      </div>
      {preview !== "" && (
        <div className="mt-1 text-[11px] text-muted-foreground tabular-nums">
          ≈ {preview} {previewUnit}
        </div>
      )}
    </div>
  );
}
export function MenuItem({ onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium text-foreground hover:bg-accent transition-colors"
    >
      {icon}
      {label}
    </button>
  );
}
