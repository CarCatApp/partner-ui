import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { requestOf } from "@/lib/booking-request";
import { formatDateLabel, weekdayLabel } from "@/lib/bookings-data";
import { customerLabel } from "@/lib/customer-label";
import { slotCode } from "@/lib/slots/store";
import { cn } from "@/lib/utils";
import { useLang } from "../LanguageProvider";
import { CopyBtn, PlateBadge } from "./badges";
import { FILTER_DEFS, matchesStatus } from "./useBookingFilters";

const sameVin = (a, b) => (a || "").trim().toLowerCase() === (b || "").trim().toLowerCase();

function tabOf(booking) {
  return FILTER_DEFS.find((f) => matchesStatus(booking, f.value))?.value || "pending";
}

function VinHistoryBody({ focus, bookings, branchName }) {
  const { t, lang } = useLang();
  const [status, setStatus] = useState(() => tabOf(focus));
  const vin = focus.vin.trim();
  const mine = bookings.filter((row) => sameVin(row.vin, vin));
  const rows = mine
    .filter((row) => matchesStatus(row, status))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.time || "").localeCompare(a.time || ""));
  const vehicle = [focus.brand, focus.model].filter(Boolean).join(" ");
  const plate = (focus.plate || "").trim();
  const vehicleLine = [vehicle, plate].filter(Boolean).join(" · ");
  return (
    <>
      <SheetHeader className="shrink-0 space-y-1 border-b border-border px-5 py-4 pr-12 text-left">
        <SheetTitle className="flex items-center gap-2 pr-2 text-[15px] font-bold text-foreground">
          <span className="truncate font-mono tracking-wide">{vin}</span>
          <CopyBtn value={vin} />
        </SheetTitle>
        <SheetDescription className="text-[12.5px] text-muted-foreground">
          {vehicleLine ? <span className="block">{vehicleLine}</span> : null}
          <span className={cn("block text-foreground", vehicleLine && "mt-0.5")}>
            {branchName || t("vin.history.lead")}
          </span>
        </SheetDescription>
      </SheetHeader>

      <div className="flex shrink-0 items-center gap-2 overflow-x-auto px-4 py-3">
        {FILTER_DEFS.map((f) => {
          const active = status === f.value;
          const count = mine.filter((row) => matchesStatus(row, f.value)).length;
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatus(f.value)}
              aria-pressed={active}
              className={cn(
                "bk-chip flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full pl-3 pr-2 text-[12px] font-semibold",
                active ? `bk-active-${f.value} shadow-sm ring-1 ring-current/25` : `bk-${f.value}`,
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full bg-current",
                  active && "ring-2 ring-current/25",
                )}
              />
              {t(f.key)}
              <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-current/15 px-1.5 text-[11px] font-bold tabular-nums">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-6">
        {rows.length === 0 && (
          <div className="rounded-xl border border-dashed border-border bg-muted/40 px-4 py-10 text-center text-[13px] text-muted-foreground">
            {t("vin.history.empty")}
          </div>
        )}
        {rows.map((row) => {
          const service = requestOf(row).label || row.service || "";
          return (
            <article
              key={row.id}
              className={cn(
                "rounded-xl border bg-card p-3 text-card-foreground",
                row.id === focus.id ? "border-primary" : "border-border",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold tabular-nums text-foreground">
                    {row.time}
                  </div>
                  <div className="text-[11.5px] text-muted-foreground">
                    {formatDateLabel(row.date, lang)}
                    <span> · {weekdayLabel(row.date, lang)}</span>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-semibold tracking-wider text-foreground">
                  {slotCode(row.id)}
                </span>
              </div>
              {service && (
                <div className="mt-2 text-[13px] font-medium leading-snug text-foreground">
                  {service}
                </div>
              )}
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-[12.5px] text-foreground">
                  {customerLabel(row.customerName, row.phone)}
                </span>
                {row.plate ? <PlateBadge value={row.plate} /> : null}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

/** Branch bookings for one VIN. The main list filters stay as they are. */
export function VinHistorySheet({ focus, bookings, branchName, onOpenChange }) {
  const vin = focus?.vin?.trim() || "";
  return (
    <Sheet open={Boolean(vin)} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full w-full flex-col gap-0 overflow-hidden bg-background p-0 text-foreground sm:max-w-[520px]"
      >
        {focus && vin ? (
          <VinHistoryBody key={vin} focus={focus} bookings={bookings} branchName={branchName} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
