import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { PopoverArrow, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  formatSignedMinutes,
  formatTimelineAt,
  minutesSince,
  requestOf,
} from "@/lib/booking-request";
import { fetchStaffBookingHistory } from "@/lib/staff-catalog";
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
        className="w-[300px] rounded-2xl border-0 bg-[#1c1c1e] p-0 text-white shadow-[0_16px_40px_rgba(0,0,0,0.45)] ring-1 ring-white/10"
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

function statusLabel(status, t) {
  const value = String(status || "").toLowerCase();
  if (value === "created") return t("popover.created");
  if (value === "pending") return t("filter.pending");
  if (value === "confirmed" || value === "auto_accepted" || value === "accepted") {
    return t("filter.confirmed");
  }
  if (value === "processing") return t("filter.processing");
  if (value === "completed") return t("filter.completed");
  if (value === "rejected") return t("filter.rejected");
  if (value === "canceled" || value === "cancelled") return t("filter.canceled");
  if (value === "no_show") return t("status.noShow");
  return status || "—";
}

function appointmentLabel(booking, lang) {
  if (booking.appointmentAt) return formatTimelineAt(booking.appointmentAt, booking.timezone, lang);
  if (booking.date && booking.time) {
    const stamp = formatTimelineAt(`${booking.date}T${booking.time}:00`, booking.timezone, lang);
    return stamp === "—" ? `${booking.date} ${booking.time}` : stamp;
  }
  return "—";
}

function liveMinutes(item, now) {
  if (!item?.live || !item.liveFrom) return item?.durationMinutes ?? null;
  return minutesSince(item.liveFrom, now);
}

function durationClass(item, minutes) {
  const vsAppointment = item?.live ? Boolean(item.liveSigned) : item?.durationType === "vs_appointment";
  if (!vsAppointment || minutes == null) return "text-white";
  return minutes > 0 ? "text-orange-400" : "text-emerald-400";
}

function ServiceDetails({ booking, showKind }) {
  const { t, lang } = useLang();
  const req = requestOf(booking);
  const zone = booking.timezone;
  const [timeline, setTimeline] = useState(booking.timeline || []);
  const [now, setNow] = useState(() => Date.now());
  const hasBody = Boolean(showKind || req.packageName || req.services?.length || req.detail);

  useEffect(() => {
    setTimeline(booking.timeline || []);
    if (!booking?.id) return undefined;
    let alive = true;
    fetchStaffBookingHistory(booking.id)
      .then((body) => {
        if (alive && Array.isArray(body?.timeline)) setTimeline(body.timeline);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [booking?.id, booking?.status, booking?.timeline]);

  useEffect(() => {
    const live = (timeline || []).some((item) => item?.live);
    if (!live) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, [timeline]);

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
          <div className="text-[13px] text-neutral-300">
            {t("popover.appointment")}: {appointmentLabel(booking, lang)}
          </div>
        </div>
      )}
      <div className="space-y-2.5 border-t border-white/10 px-4 py-3">
        {(timeline.length ? timeline : fallbackTimeline(booking)).map((item, index) => {
          const minutes = liveMinutes(item, now);
          const signed = item.live ? Boolean(item.liveSigned) : true;
          const showDuration =
            Boolean(item.live) ||
            (item.status !== "created" && (minutes != null || item.durationMinutes != null));
          const rejected = item.status === "rejected";
          return (
            <div key={`${item.status}-${item.at || "none"}-${index}`} className="flex gap-2">
              <span
                className={cn(
                  "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                  rejected ? "bg-red-500" : "bg-white/70",
                )}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className={cn(
                      "text-[13px] font-medium",
                      rejected ? "text-red-400" : "text-white",
                    )}
                  >
                    {statusLabel(item.status, t)}
                  </span>
                  {showDuration && (
                    <span className={cn("text-[12px] tabular-nums", durationClass(item, minutes))}>
                      ({formatSignedMinutes(minutes, lang, signed || minutes < 0)})
                    </span>
                  )}
                </div>
                <div className="text-[12px] tabular-nums text-neutral-400">
                  {formatTimelineAt(item.at, zone, lang)}
                </div>
                {rejected && (
                  <div className="mt-0.5 text-[12px] text-red-300">
                    {[
                      item.changedByRole ? t(`popover.by.${item.changedByRole}`) : null,
                      item.reason,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function fallbackTimeline(booking) {
  const rows = [{ status: "created", at: booking.createdAt || null }];
  if (booking.acceptedTime) {
    rows.push({
      status: booking.bookingMode === "instant" ? "auto_accepted" : "confirmed",
      at: booking.acceptedTime,
    });
  }
  if (booking.status === "processing" || booking.status === "completed") {
    rows.push({ status: "processing", at: null });
  }
  if (booking.completedTime) rows.push({ status: "completed", at: booking.completedTime });
  if (booking.rejectedTime) {
    rows.push({
      status: "rejected",
      at: booking.rejectedTime,
      reason: booking.cancelReason || null,
    });
  }
  return rows;
}
