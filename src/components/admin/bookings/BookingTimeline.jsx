import { useEffect, useState } from "react";
import {
  formatDurationWords,
  formatSignedMinutes,
  formatStartDiff,
  formatTimelineAt,
  minutesSince,
} from "@/lib/booking-request";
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

/** Steps a booking still has ahead of it. A closed booking has none. */
const NEXT_STEPS = {
  pending: ["confirmed", "processing", "completed"],
  confirmed: ["processing", "completed"],
  processing: ["completed"],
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
  const liveMinutes = live ? minutesSince(step.liveFrom, now) : null;
  const frozen = step.durationMinutes ?? null;
  const processing = step.status === "processing";
  const rejected =
    step.status === "rejected" || step.status === "cancelled" || step.status === "no_show";
  const reason = [step.changedByRole && t(`popover.by.${step.changedByRole}`), step.reason]
    .filter(Boolean)
    .join(" · ");
  const startDiff = processing && frozen != null ? formatStartDiff(frozen, lang) : null;
  const frozenMinutes = !processing && !live && frozen != null && step.status !== "created" ? frozen : null;
  const startLate = Boolean(step.liveSigned && liveMinutes != null && liveMinutes >= 0);
  return (
    <Step
      label={t(LABEL_KEYS[step.status] ?? `filter.${step.status}`)}
      dotClassName={rejected ? "border-destructive bg-destructive" : "border-primary bg-primary"}
    >
      <span className="block text-[13px] tabular-nums text-muted-foreground">
        {formatTimelineAt(step.at, timezone, lang)}
      </span>
      {startDiff && (
        <span
          className={cn(
            "block text-[13px]",
            frozen > 0
              ? "text-orange-700 dark:text-orange-400"
              : "text-emerald-700 dark:text-emerald-400",
          )}
        >
          {startDiff}
        </span>
      )}
      {frozenMinutes != null && (
        <span className="block text-[13px] tabular-nums text-muted-foreground">
          {formatSignedMinutes(frozenMinutes, lang, true)}
        </span>
      )}
      {liveMinutes != null && (
        <span
          className={cn(
            "block text-[13px] tabular-nums text-muted-foreground",
            step.liveSigned &&
              (liveMinutes > 0
                ? "text-orange-700 dark:text-orange-400"
                : "text-emerald-700 dark:text-emerald-400"),
          )}
        >
          {startLate
            ? `${t("timeline.startLate")} : ${formatDurationWords(liveMinutes, lang)}`
            : formatSignedMinutes(liveMinutes, lang, Boolean(step.liveSigned) || liveMinutes < 0)}
        </span>
      )}
      {rejected && reason && <span className="block text-[13px] text-destructive">{reason}</span>}
    </Step>
  );
}

/** One dot with its texts and the line to the next one: a column on phones, a row from there up. */
function Step({ label, dotClassName, children }) {
  return (
    <li className="group/step relative pb-4 pl-6 last:pb-0 sm:pb-0 sm:pl-0 sm:pr-3 sm:pt-5">
      <span className="absolute bottom-0 left-[5px] top-1.5 w-0.5 bg-input group-last/step:hidden sm:bottom-auto sm:left-0 sm:right-0 sm:top-[5px] sm:h-0.5 sm:w-auto" />
      <span
        className={cn("absolute left-0 top-1 size-3 rounded-full border-2 sm:top-0", dotClassName)}
      />
      <span className="block font-medium">{label}</span>
      {children}
    </li>
  );
}

/** Steps of a booking with their times, then the ones still ahead. */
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
  const { t } = useLang();
  const shown = steps.length ? steps : timelineFromBooking(booking);

  return (
    <ol className="text-sm sm:grid sm:grid-cols-[repeat(auto-fit,minmax(110px,1fr))] sm:gap-y-4">
      {shown.map((step, index) => (
        <TimelineStep
          key={`${step.status}-${index}`}
          step={step}
          now={now}
          timezone={booking.timezone}
        />
      ))}
      {(NEXT_STEPS[booking.status] ?? []).map((status) => (
        <Step
          key={status}
          label={<span className="text-muted-foreground">{t(`filter.${status}`)}</span>}
          dotClassName="border-input bg-card"
        />
      ))}
    </ol>
  );
}
