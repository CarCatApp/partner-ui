import { useEffect, useState } from "react";
import {
  Car,
  ChevronDown,
  Filter as FilterIcon,
  Hash,
  Phone,
  RotateCcw,
  Search as SearchIcon,
  User,
} from "lucide-react";
import { FILTER_DEFS, matchesStatus } from "./useBookingFilters";
const INPUT =
  "h-10 w-full min-w-0 rounded-xl bg-background/60 border border-border px-3 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all [color-scheme:light] dark:[color-scheme:dark]";
const ICON =
  "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none";
export function BookingFilters({
  filters,
  filter,
  onFilterChange,
  data,
  counts,
  serverCounts = false,
  t,
}) {
  const [open, setOpen] = useState(false);
  const { values, setters, matches, reset } = filters;
  useEffect(() => {
    if (values.ref) setOpen(true);
  }, [values.ref]);
  const resetAll = () => {
    reset();
    onFilterChange("all");
  };
  const countFor = (f) =>
    serverCounts
      ? Number(counts?.[f.value] ?? 0)
      : (data || []).filter((b) => matchesStatus(b, f) && matches(b)).length;
  return (
    <div className="glass rounded-2xl p-4 sm:p-5 space-y-4">
      {/* Mobile: filter toggle bar */}
      <div className="flex items-center justify-between gap-2 sm:hidden">
        <button
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-border text-[13px] font-semibold hover:bg-accent transition-colors"
          aria-expanded={open}
        >
          <FilterIcon className="h-4 w-4" /> {t("filter.search")}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        <button
          onClick={resetAll}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-[12.5px] font-semibold text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" /> {t("filter.reset")}
        </button>
      </div>

      <div className={`${open ? "block" : "hidden"} sm:block`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          <div className="relative">
            <Hash className={ICON} />
            <input
              value={values.ref}
              onChange={(e) => setters.setRef(e.target.value)}
              placeholder={t("filter.ref")}
              spellCheck={false}
              autoComplete="off"
              className={`${INPUT} pl-9 font-mono`}
            />
          </div>
          <div className="relative">
            <SearchIcon className={ICON} />
            <input
              value={values.vin}
              onChange={(e) => setters.setVin(e.target.value)}
              placeholder={t("filter.vin")}
              className={`${INPUT} pl-9`}
            />
          </div>
          <div className="relative">
            <Car className={ICON} />
            <input
              value={values.plate}
              onChange={(e) => setters.setPlate(e.target.value)}
              placeholder={t("filter.plate")}
              className={`${INPUT} pl-9 font-mono`}
            />
          </div>
          <input
            type="date"
            value={values.dateFrom}
            onChange={(e) => setters.setDateFrom(e.target.value)}
            aria-label={t("filter.dateFrom")}
            className={INPUT}
          />
          <input
            type="date"
            value={values.dateTo}
            onChange={(e) => setters.setDateTo(e.target.value)}
            aria-label={t("filter.dateTo")}
            className={INPUT}
          />

          <div className="relative">
            <User className={ICON} />
            <input
              value={values.firstName}
              onChange={(e) => setters.setFirstName(e.target.value)}
              placeholder={t("filter.firstName")}
              className={`${INPUT} pl-9`}
            />
          </div>
          <div className="relative">
            <User className={ICON} />
            <input
              value={values.lastName}
              onChange={(e) => setters.setLastName(e.target.value)}
              placeholder={t("filter.lastName")}
              className={`${INPUT} pl-9`}
            />
          </div>
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Phone className={ICON} />
            <input
              value={values.phone}
              onChange={(e) => setters.setPhone(e.target.value)}
              placeholder={t("filter.phone")}
              className={`${INPUT} pl-9`}
            />
          </div>
          <div className="hidden sm:flex items-center justify-end gap-2 sm:col-span-2 lg:col-span-2">
            <button
              onClick={resetAll}
              className="h-10 px-4 rounded-full border border-border text-[13px] font-semibold text-muted-foreground hover:text-foreground hover:bg-accent transition-colors inline-flex items-center gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" /> {t("filter.reset")}
            </button>
            <button className="h-10 px-5 rounded-full bg-primary text-primary-foreground text-[13px] font-semibold hover:opacity-90 transition-opacity inline-flex items-center gap-2">
              <SearchIcon className="h-4 w-4" /> {t("filter.search")}
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto max-w-full sm:w-fit -mx-1 sm:mx-0 px-1 pt-1 no-scrollbar">
        {FILTER_DEFS.map((f) => {
          const active = filter === f.value;
          return (
            <button
              key={f.value}
              onClick={() => onFilterChange(f.value)}
              aria-pressed={active}
              className={[
                "pl-3.5 pr-2.5 h-10 rounded-full text-[12.5px] font-semibold whitespace-nowrap flex items-center gap-2 shrink-0 bk-chip",
                "transition-all duration-200 hover:-translate-y-px",
                active
                  ? `bk-active-${f.value} shadow-sm ring-1 ring-current/25`
                  : `bk-${f.value} opacity-80 hover:opacity-100`,
              ].join(" ")}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full bg-current ${active ? "ring-2 ring-current/25" : ""}`}
              />
              {t(f.key)}
              <span className="ml-0.5 min-w-6 px-1.5 h-6 inline-flex items-center justify-center rounded-full bg-current/15 text-[11px] font-bold tabular-nums">
                {countFor(f.value)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
