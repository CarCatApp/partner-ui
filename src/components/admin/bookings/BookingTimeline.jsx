import { useEffect, useState } from "react";
import { formatSignedMinutes, formatTimelineAt, minutesSince } from "@/lib/booking-request";
import { fetchStaffBookingHistory } from "@/lib/staff-catalog";
import { cn } from "@/lib/utils";
import { useLang } from "../LanguageProvider";

const MINUTE = 60_000;
const LABEL_KEYS = {
  created: "popover.created",
  auto_accepted: "filter.confirmed",
  accepted: "filter.confirmed",
  cancelled: "filter.canceled",
  no_show: "status.noShow",
};

/** Used until (or in case) the history request does not answer. */
function timelineFromBooking(booking) {
  const processing = booking.status === "processing" || booking.status === "completed";
  return [
    { status: "created", at: booking.createdAt },
    booking.acceptedTime && { status: "confirmed", at: booking.acceptedTime },
    processing && { status: "processing", at: null },
    booking.completedTime && { status: "completed", at: booking.completedTime },
    booking.rejectedTime && {
      status: "rejected",
      at: booking.rejectedTime,
      reason: booking.cancelReason,
    },
  ].filter(Boolean);
}

/** Current time, updated every minute while a step is still running. */
function useNow(live) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!live) return undefined;
    const timer = setInterval(() => setNow(Date.now()), MINUTE);
    return () => clearInterval(timer);
  }, [live]);
  return now;
}

function TimelineStep({ step, now, timezone }) {
  const { t, lang } = useLang();
  const live = Boolean(step.live && step.liveFrom);
  const minutes = live ? minutesSince(step.liveFrom, now) : (step.durationMinutes ?? null);
  const signed = step.live ? Boolean(step.liveSigned) : true;
  const againstAppointment = step.live ? signed : step.durationType === "vs_appointment";
  const rejected = step.status === "rejected";
  const reason = [step.changedByRole && t(`popover.by.${step.changedByRole}`), step.reason]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className="flex gap-3">
      <span
        className={cn(
          "mt-1.5 size-2 shrink-0 rounded-full",
          rejected ? "bg-destructive" : "bg-foreground/40",
        )}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-medium">
            {t(LABEL_KEYS[step.status] ?? `filter.${step.status}`)}
          </span>
          {minutes != null && step.status !== "created" && (
            <span
              className={cn(
                "shrink-0 text-[13px] tabular-nums text-muted-foreground",
                againstAppointment && (minutes > 0 ? "text-orange-600" : "text-emerald-700"),
              )}
            >
              {formatSignedMinutes(minutes, lang, signed || minutes < 0)}
            </span>
          )}
        </div>
        <div className="text-[13px] tabular-nums text-muted-foreground">
          {formatTimelineAt(step.at, timezone, lang)}
        </div>
        {rejected && reason && <div className="text-[13px] text-destructive">{reason}</div>}
      </div>
    </li>
  );
}

export function BookingTimeline({ booking }) {
  const [steps, setSteps] = useState(booking.timeline);
  useEffect(() => {
    let alive = true;
    setSteps(booking.timeline);
    fetchStaffBookingHistory(booking.id)
      .then((body) => {
        if (alive && Array.isArray(body?.timeline)) setSteps(body.timeline);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [booking.id, booking.status, booking.timeline]);
  const now = useNow(steps.some((step) => step.live));
  const shown = steps.length ? steps : timelineFromBooking(booking);

  return (
    <ol className="space-y-3 text-sm">
      {shown.map((step, index) => (
        <TimelineStep
          key={`${step.status}-${index}`}
          step={step}
          now={now}
          timezone={booking.timezone}
        />
      ))}
    </ol>
  );
}
