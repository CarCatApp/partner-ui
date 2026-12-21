import { useEffect, useMemo, useState } from "react";
import { Calendar, ChevronDown, Download } from "lucide-react";
import { toast } from "sonner";
import { downloadBookingsExcel } from "@/lib/bookings-excel";
import { formatDateLabel, weekdayLabel } from "@/lib/bookings-data";
import {
  acceptStaffBooking,
  completeStaffBooking,
  fetchHeadBookings,
  fetchStaffBookings,
  fetchStaffNotes,
  noShowStaffBooking,
  rejectStaffBooking,
  returnReadyStaffBooking,
  startProcessingStaffBooking,
} from "@/lib/staff-catalog";
import { useLang } from "./LanguageProvider";
import { useStaffProfile } from "./StaffProfileProvider";
import { BookingFilters } from "./bookings/BookingFilters";
import { BookingRow } from "./bookings/BookingRow";
import { VinHistorySheet } from "./bookings/VinHistorySheet";
import { matchesStatus, useBookingFilters } from "./bookings/useBookingFilters";
import { subscribeBookingRefresh } from "@/lib/bookings/refresh";
import { isHeadAdmin } from "@/lib/auth";
import { useHeadScope } from "./HeadBranchScope";
import { takeOpenBookingRequest } from "@/lib/booking-chat";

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

function mapBooking(row, staffHidden) {
  const status =
    row.status === "auto_accepted" || row.status === "accepted"
      ? "confirmed"
      : row.status === "cancelled"
        ? "canceled"
        : row.status;
  const customerName = (row.customerName || "").trim();
  return {
    id: String(row.bookingId),
    ref: row.ref || "",
    date: row.day,
    time: row.start || "",
    duration: durationOf(row.start, row.end),
    service: row.serviceLabel || row.packageName || "",
    serviceLabel: row.serviceLabel,
    packageName: row.packageName,
    individualServices: row.individualServices || [],
    inspection: row.inspection,
    vin: row.vin || "",
    paidAmounts: Array.isArray(row.paidAmounts) ? row.paidAmounts : [],
    promoCode: row.promoCode || "",
    discountType: row.discountType || "",
    discountValue: row.discountValue ?? null,
    carId: row.carId ?? null,
    // car.* = booking-time snap; carBrand/carModel only for legacy rows without snap
    brand: row.car?.brand || row.carBrand || "",
    model: row.car?.model || row.carModel || "",
    plate: row.plateNumber || row.car?.plateNumber || "",
    car: row.car || null,
    customerName,
    customerUserId: row.customerUserId,
    phone: row.phone || "",
    status,
    bookingMode: row.bookingMode,
    cancelReason: row.cancelNote || "",
    createdAt: row.createdAt || null,
    acceptedTime: row.acceptedTime || null,
    completedTime: row.completedTime || null,
    rejectedTime: row.rejectedTime || null,
    appointmentAt: row.appointmentAt || row.startsAt || null,
    timeline: Array.isArray(row.timeline) ? row.timeline : [],
    timezone: row.timezone || "Asia/Baku",
    branchId: row.branchId ?? null,
    branchName: row.branchName || "",
    completionMode: row.completionMode || "",
    customerStatus:
      row.customerStatus === "old" ||
      row.customerStatus === "reactivated" ||
      row.customerStatus === "new" ||
      row.customerStatus === "failed" ||
      row.customerStatus === "-" ||
      row.customerStatus === "—"
        ? row.customerStatus === "—"
          ? "-"
          : row.customerStatus
        : "failed",
    staffHidden: Boolean(staffHidden),
  };
}

function visibleRows(body) {
  return (body?.items ?? []).filter((row) => row.day).map((row) => mapBooking(row, false));
}

async function loadBookingRows({ head, branchId }) {
  const board = head
    ? await fetchHeadBookings({ status: "all", page: 1 })
    : await fetchStaffBookings(branchId);
  return visibleRows(board);
}

export function BookingsManager({ initialFilter = "pending", hideFilters = false, lockedStatus }) {
  const { t, lang } = useLang();
  const { profile } = useStaffProfile();
  const filters = useBookingFilters();
  const [data, setData] = useState([]);
  const [reloadTick, setReloadTick] = useState(0);
  const [cancelNotes, setCancelNotes] = useState([]);
  const [noShowNotes, setNoShowNotes] = useState([]);
  const [filter, setFilter] = useState(initialFilter);
  const [collapsed, setCollapsed] = useState({});
  const [vinFocus, setVinFocus] = useState(null);
  const head = isHeadAdmin();
  const scope = useHeadScope();
  const branchIds = head ? scope.branchIds || [] : [];
  const viewingAll = head && branchIds.length !== 1;
  const boardBranchId = head ? (branchIds.length === 1 ? branchIds[0] : null) : profile?.branchId;
  const scopeKey = head ? (branchIds.length ? branchIds.join(",") : "all") : "staff";
  const branchKey = branchIds.join(",");
  const effectiveFilter = lockedStatus ?? filter;
  useEffect(() => {
    setData([]);
  }, [scopeKey]);
  useEffect(() => {
    if (viewingAll) return undefined;
    if (head && !scope.ready) return undefined;
    if (head && boardBranchId == null) return undefined;
    let alive = true;
    const load = () => {
      loadBookingRows({ head: false, branchId: boardBranchId })
        .then((rows) => {
          if (alive) setData(rows);
        })
        .catch((err) => {
          if (!alive) return;
          setData([]);
          toast.error(err instanceof Error ? err.message : "");
        });
    };
    load();
    const stop = subscribeBookingRefresh(load);
    return () => {
      alive = false;
      stop();
    };
  }, [viewingAll, head, scope.ready, boardBranchId]);
  useEffect(() => {
    if (!viewingAll) return undefined;
    let alive = true;
    loadBookingRows({ head: true })
      .then((rows) => {
        if (!alive) return;
        const ids = branchKey ? branchKey.split(",").map(Number) : [];
        setData(ids.length > 1 ? rows.filter((row) => ids.includes(Number(row.branchId))) : rows);
      })
      .catch((err) => {
        if (!alive) return;
        setData([]);
        toast.error(err instanceof Error ? err.message : "");
      });
    return () => {
      alive = false;
    };
  }, [viewingAll, reloadTick, branchKey]);
  useEffect(() => {
    if (!viewingAll) return undefined;
    return subscribeBookingRefresh(() => setReloadTick((n) => n + 1));
  }, [viewingAll]);
  const setRef = filters.setters.setRef;
  useEffect(() => {
    const apply = (detail) => {
      if (!detail?.ref) return;
      setRef(detail.ref);
      if (!lockedStatus && detail.tab) setFilter(detail.tab);
    };
    apply(takeOpenBookingRequest());
    const onOpen = (event) => apply(event.detail);
    window.addEventListener("carcat-open-booking", onOpen);
    return () => window.removeEventListener("carcat-open-booking", onOpen);
  }, [setRef, lockedStatus]);
  useEffect(() => {
    fetchStaffNotes("reject")
      .then((body) => setCancelNotes(body?.items ?? []))
      .catch(() => setCancelNotes([]));
    fetchStaffNotes("no_show")
      .then((body) => setNoShowNotes(body?.items ?? []))
      .catch(() => setNoShowNotes([]));
  }, [profile?.branchId]);
  const refreshList = () => {
    if (viewingAll) {
      setReloadTick((n) => n + 1);
      return;
    }
    loadBookingRows({ head: false, branchId: boardBranchId })
      .then(setData)
      .catch((err) => {
        setData([]);
        toast.error(err instanceof Error ? err.message : "");
      });
  };
  const grouped = useMemo(() => {
    const map = new Map();
    for (const b of data) {
      if (!b.date || !matchesStatus(b, effectiveFilter) || !filters.matches(b)) continue;
      if (!map.has(b.date)) map.set(b.date, []);
      map.get(b.date).push(b);
    }
    for (const items of map.values()) items.sort(byRangeStart);
    const byDay = ([a], [b]) => a.localeCompare(b);
    const newestDayFirst =
      effectiveFilter === "completed" ||
      effectiveFilter === "rejected" ||
      effectiveFilter === "hidden";
    return Array.from(map.entries()).sort(newestDayFirst ? (a, b) => byDay(b, a) : byDay);
  }, [data, effectiveFilter, filters.matches]);
  /** Resolves true on success so dialogs can stay open (and keep the form) on an API error. */
  const updateStatus = async (id, status, payload) => {
    try {
      if (status === "confirmed") await acceptStaffBooking(id);
      else if (status === "canceled") await rejectStaffBooking(id, payload || {});
      else if (status === "processing") await startProcessingStaffBooking(id);
      else if (status === "ready") await returnReadyStaffBooking(id);
      else if (status === "completed") await completeStaffBooking(id, payload);
      else if (status === "no_show") await noShowStaffBooking(id, payload || {});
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
          data={data}
          t={t}
        />
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() =>
            downloadBookingsExcel(
              grouped.flatMap(([date, items]) => (collapsed[date] ? [] : items)),
              { head: viewingAll },
            )
          }
          disabled={grouped.every(([date]) => collapsed[date])}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-background px-4 text-[13px] font-semibold text-foreground hover:bg-accent disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {t("bookings.excel")}
        </button>
      </div>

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
                    {date ? (
                      <span className="sm:hidden"> · {countLabel}</span>
                    ) : (
                      <span className="sm:hidden">{countLabel}</span>
                    )}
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
                      onVinClick={setVinFocus}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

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
