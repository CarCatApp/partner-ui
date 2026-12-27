import { CalendarDays, ChevronDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BOOKING_TABS } from "@/lib/bookings/booking";
import { CANCEL_WHO_FILTERS } from "@/lib/bookings/cancel-who";
import { formatDateLabel, isoOf, shiftIso } from "@/lib/bookings/format";
import { cn } from "@/lib/utils";
import { useLang } from "../LanguageProvider";

const dateOf = (iso) => (iso ? new Date(`${iso}T00:00:00`) : undefined);

function DateFilter({ range, onChange }) {
  const { t, lang } = useLang();
  const { from, to } = range;
  const today = isoOf(new Date());
  const presets = [
    { labelKey: "filter.today", from: today, to: today },
    { labelKey: "filter.tomorrow", from: shiftIso(today, 1), to: shiftIso(today, 1) },
  ];
  const label = from
    ? [...new Set([from, to ?? from])].map((iso) => formatDateLabel(iso, lang)).join(" – ")
    : t("filter.anyDate");
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" className="h-14 rounded-lg bg-card text-[15px] font-medium">
          <CalendarDays />
          {label}
          <ChevronDown />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto space-y-3">
        <div className="flex gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.labelKey}
              size="sm"
              variant={from === preset.from && to === preset.to ? "default" : "soft"}
              onClick={() => onChange({ from: preset.from, to: preset.to })}
            >
              {t(preset.labelKey)}
            </Button>
          ))}
          {from && (
            <Button size="sm" variant="ghost" onClick={() => onChange({})}>
              {t("filter.clear")}
            </Button>
          )}
        </div>
        <Calendar
          mode="range"
          className="p-0"
          defaultMonth={dateOf(from)}
          selected={{ from: dateOf(from), to: dateOf(to) }}
          onSelect={(next) =>
            onChange({
              from: next?.from && isoOf(next.from),
              to: next?.to && isoOf(next.to),
            })
          }
        />
      </PopoverContent>
    </Popover>
  );
}

function StatusTabs({ value, counts, onChange }) {
  const { t } = useLang();
  return (
    <div
      role="group"
      aria-label={t("filter.status")}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
    >
      {BOOKING_TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          aria-pressed={tab === value}
          onClick={() => onChange(tab)}
          className={cn(
            "bk-chip flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors duration-200",
            tab === value ? `bk-active-${tab}` : `bk-${tab}`,
          )}
        >
          {t(`filter.${tab}`)}
          <span className="font-medium tabular-nums">{counts[tab] ?? 0}</span>
        </button>
      ))}
    </div>
  );
}

function CancelWhoTabs({ value, counts, onChange }) {
  const { t } = useLang();
  const keys = counts.unknown > 0 ? [...CANCEL_WHO_FILTERS, "unknown"] : CANCEL_WHO_FILTERS;
  return (
    <div
      role="group"
      aria-label={t("bookings.col.who")}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
    >
      {keys.map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className={cn(
            "flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors duration-200",
            key === value
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-card text-card-foreground",
          )}
        >
          {t(`cancelWho.filter.${key}`)}
          <span className="font-medium tabular-nums">{counts[key] ?? 0}</span>
        </button>
      ))}
    </div>
  );
}

export function BookingFilters({
  query,
  onQuery,
  range,
  onRange,
  tab,
  onTab,
  counts,
  who,
  onWho,
  whoCounts,
}) {
  const { t } = useLang();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <label className="flex h-14 min-w-0 flex-[1_1_20rem] items-center gap-3 rounded-lg bg-card px-4 focus-within:ring-2 focus-within:ring-ring">
          <Search className="size-5 shrink-0" strokeWidth={1.75} />
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={t("filter.query")}
            aria-label={t("filter.query")}
            autoComplete="off"
            className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => onQuery("")}
              aria-label={t("filter.clear")}
              className="-mr-2 size-9"
            >
              <X />
            </Button>
          )}
        </label>
        <DateFilter range={range} onChange={onRange} />
      </div>
      <StatusTabs value={tab} counts={counts} onChange={onTab} />
      {tab === "rejected" && whoCounts && (
        <CancelWhoTabs value={who} counts={whoCounts} onChange={onWho} />
      )}
    </div>
  );
}
