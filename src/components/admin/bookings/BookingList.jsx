import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { requestOf } from "@/lib/booking-request";
import { formatDateLabel, isoOf, shiftIso, weekdayLabel } from "@/lib/bookings/format";
import { customerLabel } from "@/lib/customer-label";
import { cn } from "@/lib/utils";
import { useLang } from "../LanguageProvider";
import { hasNextStep, isTooEarly, NextStepButton } from "./BookingActions";
import { CustomerTypeBadge, PlateBadge, StatusBadge } from "./BookingBadges";

function useDayTitle() {
  const { t, lang } = useLang();
  const today = isoOf(new Date());
  return (day) => {
    const name =
      day === today
        ? t("filter.today")
        : day === shiftIso(today, 1)
          ? t("filter.tomorrow")
          : weekdayLabel(day, lang);
    return `${name}, ${formatDateLabel(day, lang)}`;
  };
}

function BookingRow({ booking, selected, showStatus, showBranch, onSelect, onStatusChange }) {
  const { label: service } = requestOf(booking);
  return (
    <li
      className={cn(
        "relative flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg p-3 transition-colors hover:bg-background",
        selected && "bg-background",
      )}
    >
      {/* The button's ::after covers the row, so a click anywhere on it opens the booking */}
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className="grid min-w-0 flex-1 cursor-pointer grid-cols-[52px_minmax(0,1fr)] gap-x-3 gap-y-2 text-left after:absolute after:inset-0 after:rounded-lg sm:grid-cols-[52px_minmax(0,1.3fr)_minmax(0,1fr)]"
      >
        <span className="text-lg font-semibold tabular-nums">{booking.time}</span>
        <span className="min-w-0 space-y-1.5">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-base font-semibold">{`${booking.brand} ${booking.model}`}</span>
            <PlateBadge value={booking.plate} />
          </span>
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="text-sm text-muted-foreground">
              {customerLabel(booking.customerName, booking.phone)}
            </span>
            <CustomerTypeBadge status={booking.customerStatus} />
          </span>
        </span>
        <span className="col-start-2 min-w-0 space-y-1.5 text-sm sm:col-start-3">
          <span className="block">
            {service}
            {booking.promoCode && <span className="font-semibold"> · %</span>}
          </span>
          {showBranch && <span className="block text-muted-foreground">{booking.branchName}</span>}
          {showStatus && <StatusBadge booking={booking} />}
        </span>
      </button>
      {hasNextStep(booking) && !isTooEarly(booking) && (
        <NextStepButton
          booking={booking}
          onStatusChange={onStatusChange}
          variant={booking.status === "pending" ? "default" : "secondary"}
          className="relative z-10 ml-16 w-full min-w-28 sm:ml-0 sm:w-auto"
        />
      )}
    </li>
  );
}

export function BookingList({
  days,
  collapsed,
  onToggleDay,
  selectedId,
  onSelect,
  onStatusChange,
  ...rowProps
}) {
  const dayTitle = useDayTitle();
  return days.map(([day, bookings]) => (
    <Collapsible key={day} open={!collapsed[day]} onOpenChange={() => onToggleDay(day)}>
      <h2>
        <CollapsibleTrigger className="group flex w-full cursor-pointer items-center gap-2 px-3 pb-2 pt-5 text-sm font-semibold text-muted-foreground">
          {dayTitle(day)}
          <span className="font-medium tabular-nums">{bookings.length}</span>
          <ChevronDown className="ml-auto size-4 transition-transform group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
      </h2>
      <CollapsibleContent asChild>
        <ul>
          {bookings.map((booking) => (
            <BookingRow
              key={booking.id}
              booking={booking}
              selected={booking.id === selectedId}
              onSelect={() => onSelect(booking.id)}
              onStatusChange={(status, payload) => onStatusChange(booking.id, status, payload)}
              {...rowProps}
            />
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  ));
}
