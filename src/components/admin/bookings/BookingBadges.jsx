import { cn } from "@/lib/utils";
import { tabOf } from "@/lib/bookings/booking";
import { useLang } from "../LanguageProvider";

const PILL =
  "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold";

export function StatusBadge({ booking, className }) {
  const { t } = useLang();
  const label = booking.status === "no_show" ? t("status.noShow") : t(`filter.${booking.status}`);
  return <span className={cn(PILL, "bk-chip", `bk-${tabOf(booking)}`, className)}>{label}</span>;
}

const CUSTOMER_TYPE = {
  new: "bg-emerald-100 text-emerald-950 dark:bg-emerald-400/20 dark:text-emerald-50",
  reactivated: "bg-sky-100 text-sky-950 dark:bg-sky-400/20 dark:text-sky-50",
  old: "bg-amber-100 text-amber-950 dark:bg-amber-400/20 dark:text-amber-50",
  failed: "bg-red-100 text-red-950 dark:bg-red-400/20 dark:text-red-50",
};

/** New, returning or won-back customer. Nothing when the API has no status ("-"). */
export function CustomerTypeBadge({ status }) {
  const { t } = useLang();
  if (!CUSTOMER_TYPE[status]) return null;
  return (
    <span className={cn(PILL, CUSTOMER_TYPE[status])}>
      <span className="size-2 rounded-full bg-current opacity-60" />
      {t(`customerType.${status}`)}
    </span>
  );
}

export function PlateBadge({ value }) {
  if (!value) return null;
  return (
    <span className="inline-flex h-[26px] items-center whitespace-nowrap rounded-[7px] border border-input px-2 text-[13px] font-medium tabular-nums">
      {value}
    </span>
  );
}

const DISCOUNT_UNIT = { percentage: "%", amount: "₼" };

/** Promo code with its discount: "WINTER · 10%". */
export function PromoBadge({ booking }) {
  if (!booking.promoCode) return null;
  const type = booking.discountType.trim().toLowerCase();
  const discount =
    booking.discountValue == null
      ? ""
      : `${booking.discountValue}${DISCOUNT_UNIT[type] ?? ` ${type}`}`.trim();
  return (
    <span className={cn(PILL, "bg-green-900 text-yellow-100")}>
      {[booking.promoCode, discount].filter(Boolean).join(" · ")}
    </span>
  );
}
