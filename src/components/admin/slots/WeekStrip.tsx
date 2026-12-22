import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLang } from "@/components/admin/LanguageProvider";
import { weekdayLabel } from "@/lib/bookings/format";
import { addDays, isoDate } from "@/lib/slots/time";
import { cn } from "@/lib/utils";

const WEEK = 7;
const dateOf = (iso: string) => new Date(`${iso}T00:00:00`);

/** The seven days, counted from today, that `date` falls in. */
function weekOf(date: string, today: string) {
  let start = today;
  while (addDays(start, WEEK) <= date) start = addDays(start, WEEK);
  return Array.from({ length: WEEK }, (_, i) => addDays(start, i));
}

interface WeekStripProps {
  date: string;
  onDateChange: (date: string) => void;
  slotDays: string[];
}

/** Day picker. Past days can't be reached. */
export function WeekStrip({ date, onDateChange, slotDays }: WeekStripProps) {
  const { t, lang } = useLang();
  const [picking, setPicking] = useState(false);
  const today = isoDate(new Date());
  const week = weekOf(date, today);
  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <Button
        size="icon"
        variant="ghost"
        className="-ml-2 shrink-0"
        aria-label={t("slots.prevWeek")}
        disabled={week[0] === today}
        onClick={() => onDateChange(addDays(week[0], -WEEK))}
      >
        <ChevronLeft />
      </Button>
      <div
        role="group"
        aria-label={t("slots.day")}
        className="flex min-w-0 flex-1 gap-2 overflow-x-auto p-0.5 [scrollbar-width:none]"
      >
        {week.map((day) => {
          const selected = day === date;
          const subtle = selected ? "text-primary-foreground/75" : "text-muted-foreground";
          return (
            <button
              key={day}
              type="button"
              aria-pressed={selected}
              onClick={() => onDateChange(day)}
              className={cn(
                "flex h-[84px] min-w-[84px] flex-1 cursor-pointer flex-col items-center justify-center rounded-lg transition-colors",
                selected ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
              )}
            >
              <span className={cn("text-[13px]", subtle)}>{weekdayLabel(day, lang)}</span>
              <span className="text-xl font-semibold leading-7">{dateOf(day).getDate()}</span>
              <span className={cn("text-[12px]", subtle)}>
                {t(slotDays.includes(day) ? "slots.has" : "slots.none")}
              </span>
            </button>
          );
        })}
      </div>
      <Button
        size="icon"
        variant="ghost"
        className="shrink-0"
        aria-label={t("slots.nextWeek")}
        onClick={() => onDateChange(addDays(week[0], WEEK))}
      >
        <ChevronRight />
      </Button>
      <Popover open={picking} onOpenChange={setPicking}>
        <PopoverTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className="shrink-0 bg-card"
            aria-label={t("slots.pickDate")}
          >
            <CalendarDays />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto">
          <Calendar
            mode="single"
            className="p-0"
            defaultMonth={dateOf(date)}
            selected={dateOf(date)}
            disabled={{ before: dateOf(today) }}
            onSelect={(next) => {
              if (next) onDateChange(isoDate(next));
              setPicking(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
