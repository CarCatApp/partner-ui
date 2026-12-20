import React from "react";
import { Check } from "lucide-react";
import { PopoverArrow, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatCreatedAt, formatLeadTime, requestOf } from "@/lib/booking-request";
import { cn } from "@/lib/utils";
import { useLang } from "../LanguageProvider";
import { HoverPopover } from "./HoverPopover";

/** Shared popover that shows the service details for a booking. */
export function ServicePopover({ booking, children, showKind = false }) {
  return (
    <HoverPopover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side="top"
        align="center"
        sideOffset={8}
        className="w-[280px] rounded-2xl border-0 bg-[#1c1c1e] p-0 text-white shadow-[0_16px_40px_rgba(0,0,0,0.45)] ring-1 ring-white/10"
      >
        <ServiceDetails booking={booking} showKind={showKind} />
        <PopoverArrow width={16} height={8} className="fill-[#1c1c1e]" />
      </PopoverContent>
    </HoverPopover>
  );
}

/** Which of the two bookable service types this reservation belongs to. */
export function ServiceKindBadge({ booking, truncate = false }) {
  const req = requestOf(booking);
  return (
    <ServicePopover booking={booking}>
      <button
        title={req.label}
        className={cn(
          "max-w-full text-[13.5px] font-medium text-foreground underline decoration-dotted decoration-foreground/70 underline-offset-[5px] transition-colors hover:text-foreground",
          truncate ? "block w-full truncate text-center" : "inline-flex items-center text-left",
        )}
      >
        {truncate ? req.label : <span className="line-clamp-2">{req.label}</span>}
      </button>
    </ServicePopover>
  );
}

function ServiceDetails({ booking, showKind }) {
  const { t, lang } = useLang();
  const req = requestOf(booking);
  const zone = booking.timezone;
  const createdAt = booking.createdAt ? formatCreatedAt(booking.createdAt, zone) : null;
  const auto = String(booking.bookingMode || "").toLowerCase() === "instant";
  const ready = booking.status === "confirmed" || booking.status === "processing";
  const done = booking.status === "completed";
  const rejected = booking.status === "rejected";
  const acceptedAt =
    !auto && (ready || done) && booking.acceptedTime
      ? formatCreatedAt(booking.acceptedTime, zone)
      : null;
  const acceptWait = acceptedAt
    ? formatLeadTime(booking.createdAt, booking.acceptedTime, lang)
    : null;
  const completeWait = done
    ? formatLeadTime(booking.acceptedTime, booking.completedTime, lang)
    : null;
  const rejectWait = rejected
    ? formatLeadTime(booking.createdAt, booking.rejectedTime, lang)
    : null;
  const showAuto = auto && (ready || done);
  const hasBody = Boolean(showKind || req.packageName || req.services?.length || req.detail);
  const hasTimes = Boolean(createdAt || showAuto || acceptedAt || completeWait || rejectWait);
  return (
    <div>
      {hasBody && (
        <div className="space-y-3 px-4 pb-3 pt-3.5">
          {showKind && (
            <div className="text-[14px] font-semibold leading-snug text-white">{req.label}</div>
          )}
          {req.packageName && (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[13px] text-neutral-400">Paket</span>
              <span className="inline-flex items-center rounded-full bg-[#2c2c2e] px-3 py-1 text-[13px] font-medium text-white">
                {req.packageName}
              </span>
            </div>
          )}
          {req.services?.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[13px] text-neutral-400">Seçilmiş xidmətlər</div>
              <div className="space-y-1.5">
                {req.services.map((service, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
                      strokeWidth={2.75}
                    />
                    <span className="text-[14px] font-semibold leading-snug text-white">
                      {service}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {req.detail && (
            <p className="text-[14px] font-medium leading-snug text-white">{req.detail}</p>
          )}
        </div>
      )}
      {hasTimes && (
        <div className="space-y-3 border-t border-white/10 px-4 py-3">
          <TimeLine label="Sorğu yaradıldı" value={createdAt} />
          {showAuto && (
            <div className="text-[14px] font-medium leading-snug text-white">
              {t("popover.autoQueue")}
            </div>
          )}
          <TimeLine label={t("popover.accepted")} value={acceptedAt} />
          <TimeLine label={t("popover.acceptWait")} value={acceptWait} />
          <TimeLine label={t("popover.completeWait")} value={completeWait} />
          <TimeLine label={t("popover.rejectWait")} value={rejectWait} />
        </div>
      )}
    </div>
  );
}

function TimeLine({ label, value }) {
  if (!value) return null;
  return (
    <div>
      <div className="text-[13px] text-neutral-400">{label}</div>
      <div className="mt-0.5 text-[14px] font-medium tabular-nums text-white">{value}</div>
    </div>
  );
}
