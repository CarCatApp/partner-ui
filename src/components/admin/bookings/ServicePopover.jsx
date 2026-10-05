import React from "react";
import { Car, Check, Clock, Package, Wrench } from "lucide-react";
import { PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatCreatedAt, requestCreatedAt, requestOf } from "@/lib/booking-request";
import { HoverPopover } from "./HoverPopover";
/** Colour + icon per bookable service type. */
const KIND_META = {
  routine: {
    icon: <Car className="h-3.5 w-3.5" />,
    chip: "bg-blue-500/12 text-blue-600 dark:text-blue-400 ring-blue-500/25",
    soft: "bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20",
    bar: "bg-blue-500",
  },
  repair: {
    icon: <Wrench className="h-3.5 w-3.5" />,
    chip: "bg-amber-500/12 text-amber-600 dark:text-amber-400 ring-amber-500/25",
    soft: "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20",
    bar: "bg-amber-500",
  },
  both: {
    icon: <Wrench className="h-3.5 w-3.5" />,
    chip: "bg-primary/12 text-primary ring-primary/25",
    soft: "bg-primary/10 text-primary ring-primary/20",
    bar: "bg-primary",
  },
};
const metaFor = (kind) => KIND_META[kind] ?? KIND_META.routine;
/** Shared popover that shows the service details for a booking. */
export function ServicePopover({ booking, children }) {
  return (
    <HoverPopover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-0 overflow-hidden shadow-lg">
        <ServiceDetails booking={booking} />
      </PopoverContent>
    </HoverPopover>
  );
}
/** Which of the two bookable service types this reservation belongs to. */
export function ServiceKindBadge({ booking }) {
  const req = requestOf(booking);
  return (
    <ServicePopover booking={booking}>
      <button
        title={req.label}
        className="inline-flex max-w-full items-center text-left text-[11.5px] font-medium leading-snug text-foreground/80 hover:text-foreground transition-colors"
      >
        <span className="line-clamp-2">{req.label}</span>
      </button>
    </ServicePopover>
  );
}
function ServiceDetails({ booking }) {
  const req = requestOf(booking);
  const meta = metaFor(req.kind);
  const createdAt = req.createdAt
    ? formatCreatedAt(new Date(req.createdAt))
    : booking.date
      ? formatCreatedAt(requestCreatedAt(booking.id, booking.date))
      : null;
  return (
    <div>
      <div className="relative flex items-center gap-2.5 px-4 py-3 bg-muted/50 border-b border-border">
        <span className={`absolute left-0 top-0 h-full w-1 ${meta.bar}`} />
        <span
          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ring-1 ring-inset ${meta.soft}`}
        >
          {meta.icon}
        </span>
        <span className="text-[12.5px] font-semibold leading-snug">{req.label}</span>
      </div>

      <div className="space-y-3 p-4">
        {req.packageName && (
          <div className="space-y-2">
            <div className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
              Paket
            </div>
            <div className="inline-flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-[12.5px] font-semibold text-primary ring-1 ring-primary/20">
              <Package className="h-3.5 w-3.5" />
              {req.packageName}
            </div>
          </div>
        )}
        {req.services?.length > 0 && (
          <div className="space-y-2">
            <div className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
              Seçilmiş xidmətlər
            </div>
            <div className="space-y-1.5">
              {req.services.map((s, i) => (
                <div key={i} className="flex items-start gap-2 text-[12px] text-foreground/90">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {req.detail && (
          <div className="rounded-xl bg-accent/60 border border-border/70 p-3">
            <div className="text-[12.5px] font-medium text-foreground/90 leading-relaxed">
              {req.detail}
            </div>
          </div>
        )}
      </div>

      {createdAt && (
        <div className="flex items-center gap-2 border-t border-border bg-muted/40 px-4 py-2.5">
          <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <div className="text-[9.5px] font-semibold uppercase tracking-wider text-muted-foreground">
              Sorğu yaradıldı
            </div>
            <div className="text-[12px] font-semibold tabular-nums">{createdAt}</div>
          </div>
        </div>
      )}
    </div>
  );
}
