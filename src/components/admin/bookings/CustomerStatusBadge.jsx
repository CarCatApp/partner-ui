import { cn } from "@/lib/utils";
import { customerStatusLabel } from "@/lib/customer-status";

const TONE = {
  new: "bg-emerald-100 text-emerald-950 dark:bg-emerald-400/20 dark:text-emerald-50",
  old: "bg-amber-100 text-amber-950 dark:bg-amber-400/20 dark:text-amber-50",
};

/** Green new, yellow old, gray when the VIN has no decision yet. */
export function CustomerStatusBadge({ status }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 py-1 text-[12px] font-semibold leading-none",
        TONE[status] || "bg-neutral-200 text-neutral-950 dark:bg-neutral-700 dark:text-neutral-50",
      )}
    >
      {customerStatusLabel(status)}
    </span>
  );
}
