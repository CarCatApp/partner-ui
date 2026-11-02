import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { formatDateLabel, weekdayLabel } from "@/lib/bookings-data";
import {
  acceptStaffBooking,
  completeStaffBooking,
  fetchHeadBookings,
  fetchStaffBookings,
  fetchStaffNotes,
  hideStaffBooking,
  noShowStaffBooking,
  rejectStaffBooking,
} from "@/lib/staff-catalog";
import { useLang } from "./LanguageProvider";
import { useStaffProfile } from "./StaffProfileProvider";
import { BookingFilters } from "./bookings/BookingFilters";
import { BookingRow } from "./bookings/BookingRow";
import { VinHistorySheet } from "./bookings/VinHistorySheet";
import { matchesStatus, useBookingFilters } from "./bookings/useBookingFilters";
import { subscribeBookingRefresh } from "@/lib/bookings/refresh";
import { isHeadAdmin } from "@/lib/auth";

function durationOf(start, end) {
  if (!start || !end) return "30m";
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const mins = eh * 60 + em - (sh * 60 + sm);
  return `${mins > 0 ? mins : 30}m`;
}

function startMinutes(time) {
  const match = /^(\d{1,2}):(\d{2})/.exec(time || "");
  if (!match) return Number.MAX_SAFE_INTEGER;
  return Number(match[1]) * 60 + Number(match[2]);
}

function byRangeStart(a, b) {
  return startMinutes(a.time) - startMinutes(b.time) || Number(a.id) - Number(b.id);
}

function mapBooking(row) {
  const status =
    row.status === "auto_accepted" || row.status === "accepted"
      ? "confirmed"
      : row.status === "cancelled"
        ? "canceled"
        : row.status;
  const customerName = (row.customerName || "").trim();
  return {
    id: String(row.bookingId),
    date: row.day,
    time: row.start || "",
    duration: durationOf(row.start, row.end),
    service: row.serviceLabel || row.packageName || "",
    serviceLabel: row.serviceLabel,
    packageName: row.packageName,
    individualServices: row.individualServices || [],
    inspection: row.inspection,
    vin: row.vin || "",
    carId: row.carId ?? null,
    brand: row.carBrand || row.car?.brand || "",
    model: row.carModel || row.car?.model || "",
    plate: row.plateNumber || row.car?.plateNumber || "",
    car: row.car || null,
    customerName,
    customerUserId: row.customerUserId,
    phone: row.phone || "",
    status,
    bookingMode: row.bookingMode,
    cancelReason: row.cancelNote || "",
    createdAt: row.createdAt || null,
    timezone: row.timezone || "Asia/Baku",
    branchId: row.branchId ?? null,
    branchName: row.branchName || "",
    completionMode: row.completionMode || "",
  };
}

export function BookingsManager({ initialFilter = "pending", hideFilters = false, lockedStatus }) {
  const { t, lang } = useLang();
  const { profile } = useStaffProfile();
  const filters = useBookingFilters();
  const { vin, plate, firstName, lastName, phone, dateFrom, dateTo } = filters.values;
  const [data, setData] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, confirmed: 0, completed: 0, rejected: 0 });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [cancelNotes, setCancelNotes] = useState([]);
  const [noShowNotes, setNoShowNotes] = useState([]);
  const [filter, setFilter] = useState(initialFilter);
  const [collapsed, setCollapsed] = useState({});
  const [vinFocus, setVinFocus] = useState(null);
  const head = isHeadAdmin();
  const effectiveFilter = lockedStatus ?? filter;
  const filterKey = [vin, plate, firstName, lastName, phone, dateFrom, dateTo].join("\u0000");
  const [debouncedKey, setDebouncedKey] = useState(filterKey);
  const scopeKey = `${effectiveFilter}|${debouncedKey}`;
  const prevScope = useRef(scopeKey);
  useEffect(() => {
    if (!head) return undefined;
    const timer = setTimeout(() => setDebouncedKey(filterKey), 300);
    return () => clearTimeout(timer);
  }, [head, filterKey]);
  useEffect(() => {
    if (head) return undefined;
    const load = () => {
      fetchStaffBookings(profile?.branchId)
        .then((body) => setData((body?.items ?? []).filter((row) => row.day).map(mapBooking)))
        .catch((err) => {
          setData([]);
          toast.error(err instanceof Error ? err.message : "");
        });
    };
    load();
    return subscribeBookingRefresh(load);
  }, [head, profile?.branchId]);
  useEffect(() => {
    if (!head) return undefined;
    if (prevScope.current !== scopeKey) {
      prevScope.current = scopeKey;
      if (page !== 1) {
        setPage(1);
        return undefined;
      }
    }
    let alive = true;
    const [dVin, dPlate, dFirst, dLast, dPhone, dFrom, dTo] = debouncedKey.split("\u0000");
    fetchHeadBookings({
      status: effectiveFilter,
      page,
      vin: dVin,
      plate: dPlate,
      firstName: dFirst,
      lastName: dLast,
      phone: dPhone,
      dateFrom: dFrom,
      dateTo: dTo,
    })
      .then((body) => {
        if (!alive) return;
        const rows = (body?.items ?? []).map(mapBooking);
        const next = {
          pending: Number(body?.pending ?? 0),
          confirmed: Number(body?.confirmed ?? 0),
          completed: Number(body?.completed ?? 0),
          rejected: Number(body?.rejected ?? 0),
        };
        if (next[effectiveFilter] != null) {
          const onPage = rows.filter((row) => matchesStatus(row, effectiveFilter)).length;
          next[effectiveFilter] = Math.max(next[effectiveFilter], onPage);
        }
        setData(rows);
        setCounts(next);
        setTotalPages(body?.totalPages || 1);
        if (body?.page && body.page !== page) setPage(body.page);
      })
      .catch((err) => {
        if (!alive) return;
        setData([]);
        toast.error(err instanceof Error ? err.message : "");
      });
    return () => {
      alive = false;
    };
  }, [head, scopeKey, page, reloadTick, debouncedKey, effectiveFilter]);
  useEffect(() => {
    if (!head) return undefined;
    return subscribeBookingRefresh(() => setReloadTick((n) => n + 1));
  }, [head]);
  useEffect(() => {
    fetchStaffNotes("reject")
      .then((body) => setCancelNotes(body?.items ?? []))
      .catch(() => setCancelNotes([]));
    fetchStaffNotes("no_show")
      .then((body) => setNoShowNotes(body?.items ?? []))
      .catch(() => setNoShowNotes([]));
  }, [profile?.branchId]);
  const refreshList = () => {
    if (isHeadAdmin()) {
      setReloadTick((n) => n + 1);
      return;
    }
    fetchStaffBookings(profile?.branchId)
      .then((body) => setData((body?.items ?? []).filter((row) => row.day).map(mapBooking)))
      .catch((err) => {
        setData([]);
        toast.error(err instanceof Error ? err.message : "");
      });
  };
  const grouped = useMemo(() => {
    if (head) {
      const groups = [];
      for (const b of data) {
        const key = b.date || "";
        const last = groups[groups.length - 1];
        if (!last || last[0] !== key) groups.push([key, [b]]);
        else last[1].push(b);
      }
      return groups;
    }
    const map = new Map();
    for (const b of data) {
      if (!b.date || !matchesStatus(b, effectiveFilter) || !filters.matches(b)) continue;
      if (!map.has(b.date)) map.set(b.date, []);
      map.get(b.date).push(b);
    }
    for (const items of map.values()) items.sort(byRangeStart);
    const byDay = ([a], [b]) => a.localeCompare(b);
    const newestDayFirst = effectiveFilter === "completed" || effectiveFilter === "rejected";
    return Array.from(map.entries()).sort(newestDayFirst ? (a, b) => byDay(b, a) : byDay);
  }, [data, effectiveFilter, filters.matches, head]);
  /** Resolves true on success so dialogs can stay open (and keep the form) on an API error. */
  const updateStatus = async (id, status, payload) => {
    try {
      if (status === "confirmed") await acceptStaffBooking(id);
      else if (status === "canceled") await rejectStaffBooking(id, payload || {});
      else if (status === "completed") await completeStaffBooking(id, payload);
      else if (status === "no_show") await noShowStaffBooking(id, payload || {});
      refreshList();
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "");
      return false;
    }
  };
  const hideBooking = async (id) => {
    try {
      await hideStaffBooking(id);
      refreshList();
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "");
      return false;
    }
  };
  return (
    <div className="space-y-6">
      {!hideFilters && (
        <BookingFilters
          filters={filters}
          filter={filter}
          onFilterChange={setFilter}
          data={head ? null : data}
          counts={counts}
          serverCounts={head}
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
                    {date ? formatDateLabel(date, lang) : "—"}
                  </div>
                  <div className="text-[11.5px] text-muted-foreground">
                    {date ? weekdayLabel(date, lang) : null}
                    {date ? <span className="sm:hidden"> · {countLabel}</span> : <span className="sm:hidden">{countLabel}</span>}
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
                      cancelNotes={cancelNotes}
                      noShowNotes={noShowNotes}
                      onStatusChange={(status, payload) => updateStatus(b.id, status, payload)}
                      onHide={() => hideBooking(b.id)}
                      onVinClick={setVinFocus}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {head && totalPages > 1 && (
        <nav aria-label={t("bookings.page")} className="flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label={t("bookings.prev")}
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-accent disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-24 text-center text-[13px] font-semibold tabular-nums text-foreground">
            {t("bookings.page")} {page} / {totalPages}
          </span>
          <button
            type="button"
            aria-label={t("bookings.next")}
            disabled={page >= totalPages}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-accent disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}

      <VinHistorySheet
        focus={vinFocus}
        branchId={head ? vinFocus?.branchId : profile?.branchId}
        branchName={head ? vinFocus?.branchName || "" : profile?.name || ""}
        onOpenChange={(open) => {
          if (!open) setVinFocus(null);
        }}
      />
    </div>
  );
}
