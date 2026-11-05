import { cn } from "@/lib/utils";

const LABEL = {
  new: "yeni müştəri",
  old: "köhnə müştəri",
};

/** Green for a new customer, yellow for an old one. Empty when the VIN has no status row. */
export function CustomerStatusBadge({ status }) {
  const label = LABEL[status];
  if (!label) return null;
  const old = status === "old";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 py-1 text-[12px] font-semibold leading-none",
        old
          ? "bg-amber-100 text-amber-950 dark:bg-amber-400/20 dark:text-amber-50"
          : "bg-emerald-100 text-emerald-950 dark:bg-emerald-400/20 dark:text-emerald-50",
      )}
    >
      {label}
    </span>
  );
}
