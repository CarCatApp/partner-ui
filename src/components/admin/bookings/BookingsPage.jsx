import { useCallback, useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
import { isHeadAdmin, isPartnerAdmin } from "@/lib/auth";
import { takeOpenBookingRequest } from "@/lib/booking-chat";
import { BOOKING_TABS, groupByDay, inDateRange, matchesQuery, tabOf } from "@/lib/bookings/booking";
import { cancelWho } from "@/lib/bookings/cancel-who";
import { downloadBookingsExcel } from "@/lib/bookings-excel";
import { useLang } from "../LanguageProvider";
import { PageHeader } from "../PageHeader";
import { useStaffProfile } from "../StaffProfileProvider";
import { BookingDetails } from "./BookingDetails";
import { BookingFilters } from "./BookingFilters";
import { BookingList } from "./BookingList";
import { useBookings } from "./useBookings";
import { VinHistorySheet } from "./VinHistorySheet";
import { BookingDetailsSkeleton, BookingListSkeleton } from "../Skeletons";

/** Tabs that read better from the latest day back. */
const NEWEST_FIRST = new Set(["completed", "rejected"]);

/** Runs `onOpen` with { ref, tab } when another part of the panel asks to show a booking. */
function useOpenBookingRequest(onOpen) {
  useEffect(() => {
    const open = (request) => request?.ref && onOpen(request);
    const onEvent = (event) => open(event.detail);
    open(takeOpenBookingRequest());
    window.addEventListener("carcat-open-booking", onEvent);
    return () => window.removeEventListener("carcat-open-booking", onEvent);
  }, [onOpen]);
}

export function BookingsPage() {
  const { t } = useLang();
  const { profile } = useStaffProfile();
  const { bookings, changeStatus, manyBranches } = useBookings();
  const sideBySide = useMediaQuery("(min-width: 80rem)");
  const [tab, setTab] = useState("pending");
  const [who, setWho] = useState("all");
  const [query, setQuery] = useState("");
  const [range, setRange] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [collapsed, setCollapsed] = useState({});
  const [vinFocus, setVinFocus] = useState(null);
  useOpenBookingRequest(
    useCallback((request) => {
      setQuery(request.ref);
      if (request.tab) setTab(request.tab);
      setWho("all");
    }, []),
  );

  const matching = useMemo(
    () => (bookings ?? []).filter((b) => inDateRange(b, range) && matchesQuery(b, query)),
    [bookings, range, query],
  );
  const inTab = (key) => matching.filter((b) => tabOf(b) === key);
  const counts = Object.fromEntries(BOOKING_TABS.map((key) => [key, inTab(key).length]));
  const rejected = inTab("rejected");
  const whoCounts = {
    all: rejected.length,
    customer: rejected.filter((b) => cancelWho(b) === "customer").length,
    service: rejected.filter((b) => cancelWho(b) === "service").length,
    no_show: rejected.filter((b) => cancelWho(b) === "no_show").length,
    unknown: rejected.filter((b) => cancelWho(b) === "unknown").length,
  };
  const tabRows =
    tab === "rejected" && who !== "all" ? rejected.filter((b) => cancelWho(b) === who) : inTab(tab);
  const days = groupByDay(tabRows, { newestFirst: NEWEST_FIRST.has(tab) });
  // Collapsed days are left out of the Excel file too.
  const visible = days.flatMap(([day, rows]) => (collapsed[day] ? [] : rows));

  // A booking that just moved to another status stays open, so the next step is at hand.
  const picked = bookings?.find((b) => b.id === selectedId);
  const selected = picked ?? (sideBySide ? visible[0] : undefined);

  const details = selected && (
    <BookingDetails
      key={selected.id}
      booking={selected}
      showBranch={manyBranches}
      onStatusChange={(status, payload) => changeStatus(selected.id, status, payload)}
      onVinHistory={setVinFocus}
    />
  );

  return (
    <div className="space-y-5">
      <PageHeader title={t("sidebar.dashboard")}>
        <Button
          size="lg"
          variant="ghost"
          className="bg-card"
          disabled={visible.length === 0}
          onClick={() => downloadBookingsExcel(visible, { head: manyBranches })}
        >
          <Download />
          {t("bookings.excel")}
        </Button>
      </PageHeader>

      <BookingFilters
        query={query}
        onQuery={(next) => {
          setQuery(next);
          setSelectedId(null);
        }}
        range={range}
        onRange={setRange}
        tab={tab}
        onTab={(next) => {
          setTab(next);
          setWho("all");
          setSelectedId(null);
        }}
        counts={counts}
        who={who}
        onWho={(next) => {
          setWho(next);
          setSelectedId(null);
        }}
        whoCounts={whoCounts}
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        {!bookings ? (
          <BookingListSkeleton label={t("bookings.loading")} />
        ) : days.length > 0 ? (
          <BookingList
            key={tab}
            days={days}
            collapsed={collapsed}
            onToggleDay={(day) => setCollapsed((prev) => ({ ...prev, [day]: !prev[day] }))}
            selectedId={selected?.id}
            onSelect={setSelectedId}
            showBranch={manyBranches}
            showWho={tab === "rejected"}
          />
        ) : (
          <p className="glass rounded-2xl px-6 py-20 text-center text-[15px] text-muted-foreground">
            {t("bookings.empty")}
          </p>
        )}
        {sideBySide && !bookings && <BookingDetailsSkeleton />}
        {sideBySide && selected && (
          <aside
            aria-label={t("bookings.details")}
            className="glass sticky top-[92px] flex max-h-[calc(100dvh-172px)] flex-col rounded-2xl"
          >
            {details}
          </aside>
        )}
      </div>

      {!sideBySide && (
        <Sheet open={Boolean(selected)} onOpenChange={(open) => !open && setSelectedId(null)}>
          <SheetContent
            aria-describedby={undefined}
            className="flex w-full flex-col gap-0 p-0 pt-8 sm:max-w-md"
          >
            <SheetTitle className="sr-only">{t("bookings.details")}</SheetTitle>
            {details}
          </SheetContent>
        </Sheet>
      )}

      <VinHistorySheet
        focus={vinFocus}
        branchId={
          isHeadAdmin() || isPartnerAdmin() ? vinFocus?.branchId : profile?.branchId
        }
        branchName={
          isHeadAdmin() || isPartnerAdmin()
            ? vinFocus?.branchName || ""
            : profile?.name || ""
        }
        onOpenChange={(open) => !open && setVinFocus(null)}
      />
    </div>
  );
}
