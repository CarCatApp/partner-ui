import { cn } from "@/lib/utils";
import { customerStatusLabel, normalizeCustomerStatus } from "@/lib/customer-status";

const TONE = {
  new: "bg-emerald-100 text-emerald-950 dark:bg-emerald-400/20 dark:text-emerald-50",
  reactivated: "bg-sky-100 text-sky-950 dark:bg-sky-400/20 dark:text-sky-50",
  old: "bg-amber-100 text-amber-950 dark:bg-amber-400/20 dark:text-amber-50",
  failed: "bg-red-100 text-red-950 dark:bg-red-400/20 dark:text-red-50",
  "-": "bg-neutral-200 text-neutral-950 dark:bg-neutral-700 dark:text-neutral-50",
};

/** Green new, blue reactivated, yellow old, red failed, gray dash. */
export function CustomerStatusBadge({ status, className }) {
  const tone = normalizeCustomerStatus(status);
  const label = customerStatusLabel(tone);
  return (
    <span
      title={label}
      className={cn(
        "inline-flex min-w-0 items-center justify-center rounded-lg px-2.5 py-1 text-[12px] font-semibold leading-none",
        TONE[tone] || TONE.failed,
        className,
      )}
    >
      <span className="min-w-0 max-w-full truncate">{label}</span>
    </span>
  );
}
