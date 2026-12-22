import type { ReactNode } from "react";

/** Shared input shell used across the completion form. */
export const inputClass =
  "w-full h-11 rounded-xl bg-background border border-border px-3.5 text-[13px] text-foreground outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15";

/** Light red fill while a required field is empty. Pulse is the border after Complete is clicked. */
export function emptyTone(empty: boolean | undefined, pulse: boolean | undefined) {
  if (!empty) return "";
  const fill = "!bg-red-50 !text-neutral-950 placeholder:!text-neutral-500";
  return pulse ? `${fill} field-pulse` : fill;
}

interface FieldProps {
  label: string;
  required?: boolean;
  invalid?: boolean;
  children: ReactNode;
}

export function Field({ label, required, invalid, children }: FieldProps) {
  return (
    <div data-invalid={invalid ? "true" : undefined}>
      <div className="text-[12.5px] font-medium mb-1.5">
        {label} {required && <span className="text-destructive">*</span>}
      </div>
      {children}
    </div>
  );
}
interface PresetBtnProps {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}

export function PresetBtn({ children, onClick, disabled }: PresetBtnProps) {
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
interface MileageInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  empty?: boolean;
  pulse?: boolean;
}

export function MileageInput({
  value,
  onChange,
  placeholder,
  disabled,
  empty,
  pulse,
}: MileageInputProps) {
  return (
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
        km
      </span>
    </div>
  );
}
interface MenuItemProps {
  onClick: () => void;
  icon: ReactNode;
  label: string;
}

export function MenuItem({ onClick, icon, label }: MenuItemProps) {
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
