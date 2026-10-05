import { useMemo, useState } from "react";
import { Calendar, ChevronDown } from "lucide-react";
import { bookings as seedBookings, formatDateLabel, weekdayLabel } from "@/lib/bookings-data";
import { useLang } from "./LanguageProvider";
import { BookingFilters } from "./bookings/BookingFilters";
import { BookingRow } from "./bookings/BookingRow";
import { matchesStatus, useBookingFilters } from "./bookings/useBookingFilters";
export function BookingsManager({ initialFilter = "pending", hideFilters = false, lockedStatus }) {
  const { t, lang } = useLang();
  const filters = useBookingFilters();
  const [data, setData] = useState(seedBookings);
  const [filter, setFilter] = useState(initialFilter);
  const [collapsed, setCollapsed] = useState({});
  const effectiveFilter = lockedStatus ?? filter;
  /** Bookings grouped by service date, ascending. */
  const grouped = useMemo(() => {
    const map = new Map();
    for (const b of data) {
      if (!matchesStatus(b, effectiveFilter) || !filters.matches(b)) continue;
      if (!map.has(b.date)) map.set(b.date, []);
      map.get(b.date).push(b);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [data, effectiveFilter, filters.matches]);
  const updateStatus = (id, status, reason) =>
    setData((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status, cancelReason: reason ?? b.cancelReason } : b)),
    );
  return (
    <div className="space-y-6">
      {!hideFilters && (
        <BookingFilters
          filters={filters}
          filter={filter}
          onFilterChange={setFilter}
          data={data}
          t={t}
        />
      )}

      <div className="space-y-4">
        {grouped.length === 0 && (
          <div className="glass rounded-2xl p-12 text-center text-muted-foreground text-[13px]">
            {t("bookings.empty")}
          </div>
        )}

        {grouped.map(([date, items]) => {
          const open = !collapsed[date];
          const countLabel = `${items.length} ${items.length !== 1 ? t("bookings.count.many") : t("bookings.count.one")}`;
          return (
            <section
              key={date}
              className={`glass rounded-2xl overflow-hidden transition-shadow duration-200 ${open ? "shadow-sm" : "hover:shadow-sm"}`}
            >
              <button
                onClick={() => setCollapsed((p) => ({ ...p, [date]: open }))}
                aria-expanded={open}
                className="group relative w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-accent/40 transition-colors"
              >
                <span
                  className={`absolute left-0 top-0 h-full w-[3px] transition-all duration-200 ${open ? "bg-primary" : "bg-transparent group-hover:bg-primary/40"}`}
                  aria-hidden
                />
                <div
                  className={`h-10 w-10 shrink-0 rounded-full border flex items-center justify-center transition-colors ${open ? "bg-primary/10 border-primary/25 text-primary" : "bg-accent border-border text-foreground"}`}
                >
                  <Calendar className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold tracking-tight truncate">
                    {formatDateLabel(date, lang)}
                  </div>
                  <div className="text-[11.5px] text-muted-foreground">
                    {weekdayLabel(date, lang)}
                    <span className="sm:hidden"> · {countLabel}</span>
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-3 shrink-0">
                  <span className="hidden sm:inline-flex items-center h-7 px-3 rounded-full border border-border bg-background/60 text-[11.5px] font-semibold text-muted-foreground tabular-nums">
                    {countLabel}
                  </span>
                  <span className="h-8 w-8 rounded-full border border-border inline-flex items-center justify-center group-hover:bg-accent transition-colors">
                    <ChevronDown
                      className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                    />
                  </span>
                </div>
              </button>

              {open && (
                <div className="border-t border-border divide-y divide-border">
                  {items.map((b) => (
                    <BookingRow
                      key={b.id}
                      booking={b}
                      t={t}
                      onStatusChange={(status, reason) => updateStatus(b.id, status, reason)}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
