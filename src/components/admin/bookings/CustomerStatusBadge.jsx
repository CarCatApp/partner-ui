import { cn } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/customer-status";

const TONE = {
  new: "bg-emerald-100 text-emerald-950 dark:bg-emerald-400/20 dark:text-emerald-50",
  old: "bg-amber-100 text-amber-950 dark:bg-amber-400/20 dark:text-amber-50",
};

/** Green new, yellow old. Anything else is shown as new. */
export function CustomerStatusBadge({ status, className }) {
  const tone = status === "old" ? "old" : "new";
  const label = customerStatusLabel(status);
  return (
    <span
      title={label}
      className={cn(
        "inline-flex min-w-0 items-center justify-center rounded-lg px-2.5 py-1 text-[12px] font-semibold leading-none",
        TONE[tone],
        className,
      )}
    >
      <span className="min-w-0 max-w-full truncate">{label}</span>
    </span>
  );
}
