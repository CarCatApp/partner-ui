import { ChevronDown, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { requestOf } from "@/lib/booking-request";
import { formatDateLabel, weekdayName } from "@/lib/bookings/format";
import { customerLabel } from "@/lib/customer-label";
import { cn } from "@/lib/utils";
import { useLang } from "../LanguageProvider";
import { hasNextStep, isTooEarly, NextStepButton } from "./BookingActions";
import { PlateBadge } from "./BookingBadges";
import { BookingTimeline } from "./BookingTimeline";
import type { Booking } from "@/lib/bookings/booking";
import type { ChangeStatus } from "@/components/admin/bookings/useBookings";

/** Shared by the column titles and the rows, so the columns line up. */
const COLUMNS =
  "sm:grid sm:grid-cols-[48px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)_40px] sm:gap-x-3.5";
const COLUMNS_WITH_STEP =
  "sm:grid sm:grid-cols-[48px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)_128px_40px] sm:gap-x-3.5";

/** New bookings are accepted in the details, after a look at them. */
const canStepInRow = (booking: Booking) =>
  booking.status !== "pending" && hasNextStep(booking) && !isTooEarly(booking);

function ColumnTitles({ columns }: { columns: string }) {
  const { t } = useLang();
  return (
    <div
      aria-hidden="true"
      className={cn("hidden border-t px-5 py-2.5 text-[13px] text-muted-foreground", columns)}
    >
      <span>{t("bookings.col.time")}</span>
      <span>{t("bookings.col.car")}</span>
      <span>{t("bookings.col.customer")}</span>
      <span>{t("bookings.col.service")}</span>
    </div>
  );
}

interface BookingRowProps {
  booking: Booking;
  columns: string;
  selected: boolean;
  showBranch: boolean;
  onSelect: () => void;
  onStatusChange: ChangeStatus;
}

function BookingRow({
  booking,
  columns,
  selected,
  showBranch,
  onSelect,
  onStatusChange,
}: BookingRowProps) {
  const { t } = useLang();
  const { label: service } = requestOf(booking);
  const canStep = canStepInRow(booking);
  return (
    <Collapsible asChild>
      <li
        className={cn(
          "relative space-y-3 border-t px-5 py-4 sm:items-start sm:space-y-0",
          columns,
          // A bar marks the open booking and, lighter, the hovered one. A grey row would melt into
          // the page when it is the only one.
          "before:absolute before:inset-y-3 before:left-0 before:w-1 before:rounded-r-full before:bg-primary before:transition-[scale,opacity] before:duration-200",
          !selected &&
            "before:scale-y-0 before:opacity-0 hover:before:scale-y-100 hover:before:opacity-20",
        )}
      >
        {/* The button's ::after covers the row, so a click anywhere on it opens the booking */}
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
          className="grid w-full cursor-pointer grid-cols-[52px_minmax(0,1fr)] gap-x-4 gap-y-2 text-left text-[15px] after:absolute after:inset-0 sm:contents"
        >
          <span className="font-semibold tabular-nums">{booking.time}</span>
          <span className="min-w-0 space-y-1.5">
            <span className="block font-semibold">{`${booking.brand} ${booking.model}`}</span>
            <PlateBadge value={booking.plate} />
          </span>
          <span className="col-start-2 min-w-0 space-y-1 sm:col-start-auto">
            <span className="block">{customerLabel(booking.customerName, booking.phone)}</span>
            {showBranch && (
              <span className="block text-sm text-muted-foreground">{booking.branchName}</span>
            )}
          </span>
          <span className="col-start-2 min-w-0 sm:col-start-auto">
            {service}
            {booking.promoCode && <span className="font-semibold"> · %</span>}
          </span>
        </button>
        {canStep && (
          <div className="pl-[68px] sm:pl-0">
            <NextStepButton
              booking={booking}
              onStatusChange={onStatusChange}
              variant="secondary"
              className="relative z-10 w-full"
            />
          </div>
        )}
        <CollapsibleTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            aria-label={t("history.title")}
            title={t("history.title")}
            className="absolute right-3 top-2.5 z-10 !mt-0 size-10 text-muted-foreground data-[state=open]:bg-secondary data-[state=open]:text-foreground sm:relative sm:right-auto sm:top-0.5 sm:col-end-[-1] sm:row-start-1"
          >
            <Info className="!size-5" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="!mt-0 sm:col-span-full">
          <div className="mt-4 rounded-xl bg-background p-4">
            <BookingTimeline booking={booking} />
          </div>
        </CollapsibleContent>
      </li>
    </Collapsible>
  );
}

interface BookingListProps {
  days: [day: string, bookings: Booking[]][];
  collapsed: Record<string, boolean>;
  onToggleDay: (day: string) => void;
  selectedId?: string;
  onSelect: (id: string) => void;
  onStatusChange: (id: string, ...change: Parameters<ChangeStatus>) => Promise<boolean>;
  showBranch: boolean;
}

export function BookingList({
  days,
  collapsed,
  onToggleDay,
  selectedId,
  onSelect,
  onStatusChange,
  ...rowProps
}: BookingListProps) {
  const { lang } = useLang();
  const hasStep = days.some(([, rows]) => rows.some(canStepInRow));
  const columns = hasStep ? COLUMNS_WITH_STEP : COLUMNS;
  return (
    <div className="animate-fade-in space-y-6">
      {days.map(([day, bookings]) => (
        <Collapsible
          key={day}
          open={!collapsed[day]}
          onOpenChange={() => onToggleDay(day)}
          className="glass overflow-hidden rounded-2xl"
        >
          <h2>
            <CollapsibleTrigger className="group flex w-full cursor-pointer items-center gap-2.5 px-5 py-4 text-base">
              <span className="font-semibold">{weekdayName(day, lang)}</span>
              <span className="text-muted-foreground">{formatDateLabel(day, lang)}</span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-[13px] font-semibold tabular-nums">
                {bookings.length}
              </span>
              <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
            </CollapsibleTrigger>
          </h2>
          <CollapsibleContent>
            <ColumnTitles columns={columns} />
            <ul>
              {bookings.map((booking) => (
                <BookingRow
                  key={booking.id}
                  booking={booking}
                  columns={columns}
                  selected={booking.id === selectedId}
                  onSelect={() => onSelect(booking.id)}
                  onStatusChange={(status, payload) => onStatusChange(booking.id, status, payload)}
                  {...rowProps}
                />
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      ))}
    </div>
  );
}
