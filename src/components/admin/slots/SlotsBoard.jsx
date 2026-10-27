import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLang } from "@/components/admin/LanguageProvider";
import { useStaffProfile } from "@/components/admin/StaffProfileProvider";
import { catalogText, REPAIR_DIAGNOSTICS } from "@/lib/service-categories";
import { subscribeCarePackages } from "@/lib/care-packages";
import { subscribeIndividualServices } from "@/lib/individual-services";
import {
  changeStaffSlotCapacity,
  deleteStaffCalendar,
  deleteStaffSlotsFromToday,
  fetchStaffSlotCoverage,
  fetchStaffSlots,
  setStaffSlotDayHidden,
  setStaffSlotHidden,
} from "@/lib/staff-catalog";
import { notifySlotsChanged, subscribeSlotRefresh } from "@/lib/slots/refresh";
import { isoDate } from "@/lib/slots/store";
import { slotCoverage } from "./coverage";
import { SERVICE_IDS, SERVICE_LABELS, isRoutineId, serviceLabel } from "./labels";
import { BookingDetailsDialog } from "./BookingDetailsDialog";
import { RoutineKeyTabs } from "./RoutineKeyTabs";
import { SlotDateBar } from "./SlotDateBar";
import { SlotRow } from "./SlotRow";
import { CoverageTooltip } from "./CoverageTooltip";

function coverageSlot(row) {
  let serviceItemId = "repair";
  if (row.packageId != null) serviceItemId = `pkg:${row.packageId}`;
  else if (row.individualServiceId != null) serviceItemId = `svc:${row.individualServiceId}`;
  return {
    service_item_id: serviceItemId,
    date: row.day,
    state: "open",
    capacity: 0,
    bookings: [],
  };
}

function mapSlot(row) {
  let serviceItemId = "repair";
  if (row.packageId != null) serviceItemId = `pkg:${row.packageId}`;
  else if (row.individualServiceId != null) serviceItemId = `svc:${row.individualServiceId}`;
  const open = row.status === "AVAILABLE";
  return {
    id: String(row.slotId),
    calendarId: row.calendarId ?? null,
    service_item_id: serviceItemId,
    date: row.day,
    start_time: row.start,
    end_time: row.end,
    capacity: row.capacity ?? 0,
    bookedCount: row.bookedCount ?? 0,
    hasBookings: row.hasBookings === true,
    bookings: [],
    state: open ? "open" : "closed",
    dayHidden: row.dayHidden === true,
    booking_mode: row.bookingMode,
  };
}

function dayTarget(serviceItemId) {
  if (serviceItemId.startsWith("pkg:")) {
    const packageId = Number(serviceItemId.slice(4));
    return Number.isFinite(packageId) ? { packageId } : null;
  }
  if (serviceItemId.startsWith("svc:")) {
    const individualServiceId = Number(serviceItemId.slice(4));
    return Number.isFinite(individualServiceId) ? { individualServiceId } : null;
  }
  if (serviceItemId === "repair") return { repairInspection: true };
  return null;
}

const ROUTINE_PACKAGE_ORDER = ["pkg:hyper"];
/** Hyper Extra package first, then individual routine services. */
function sortRoutineKeys(keys) {
  const packages = keys
    .filter((k) => k.startsWith("pkg:"))
    .sort((a, b) => ROUTINE_PACKAGE_ORDER.indexOf(a) - ROUTINE_PACKAGE_ORDER.indexOf(b));
  const services = keys
    .filter((k) => k.startsWith("svc:"))
    .sort((a, b) => serviceLabel(a).localeCompare(serviceLabel(b), "az"));
  return [...packages, ...services];
}
export function SlotsBoard() {
  const { lang } = useLang();
  const { profile } = useStaffProfile();
  const [slots, setSlots] = useState([]);
  const [coverageSlots, setCoverageSlots] = useState(null);
  const [labelTick, setLabelTick] = useState(0);
  useEffect(() => subscribeIndividualServices(() => setLabelTick((n) => n + 1)), []);
  useEffect(() => subscribeCarePackages(() => setLabelTick((n) => n + 1)), []);
  const [service, setService] = useState("routine");
  const [routineKey, setRoutineKey] = useState(null);
  const [date, setDate] = useState(() => isoDate(new Date()));
  // Past days are not shown. A page left open overnight moves to the new today.
  useEffect(() => {
    const id = setInterval(() => {
      const today = isoDate(new Date());
      setDate((d) => (d < today ? today : d));
    }, 60_000);
    return () => clearInterval(id);
  }, []);
  const [detailSlotId, setDetailSlotId] = useState(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  async function change(action) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await action();
      notifySlotsChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    let cancel = false;
    const load = () => {
      fetchStaffSlots(date, profile?.branchId)
        .then((body) => {
          if (!cancel) setSlots((body?.slots ?? []).map(mapSlot));
        })
        .catch((err) => {
          if (!cancel) {
            setSlots([]);
            toast.error(err instanceof Error ? err.message : "");
          }
        });
    };
    load();
    const stop = subscribeSlotRefresh(load);
    return () => {
      cancel = true;
      stop();
    };
  }, [date, profile?.branchId]);
  useEffect(() => {
    let cancel = false;
    const loadCoverage = () => {
      fetchStaffSlotCoverage(profile?.branchId)
        .then((body) => {
          if (!cancel) setCoverageSlots((body?.days ?? []).map(coverageSlot));
        })
        .catch((err) => {
          if (!cancel) {
            setCoverageSlots([]);
            toast.error(err instanceof Error ? err.message : "");
          }
        });
    };
    loadCoverage();
    const stop = subscribeSlotRefresh(loadCoverage);
    return () => {
      cancel = true;
      stop();
    };
  }, [profile?.branchId]);
  const routineKeys = useMemo(() => {
    const source = coverageSlots ?? [];
    const ids = Array.from(
      new Set(source.filter((s) => isRoutineId(s.service_item_id)).map((s) => s.service_item_id)),
    );
    return sortRoutineKeys(ids.filter((id) => slotCoverage(source, id).days > 0));
  }, [coverageSlots, labelTick]);
  useEffect(() => {
    if (routineKeys.length === 0) {
      setRoutineKey(null);
      return;
    }
    setRoutineKey((k) => (k && routineKeys.includes(k) ? k : routineKeys[0]));
  }, [routineKeys]);
  const coverage = coverageSlots ?? [];
  const activeService = service === "routine" ? (routineKey ?? "routine") : service;
  const daySlots = useMemo(
    () =>
      slots
        .filter((s) => s.date === date && s.service_item_id === activeService)
        .sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [slots, date, activeService],
  );
  const dayClosed = daySlots.length > 0 && daySlots.every((s) => s.dayHidden);
  const calendarId = daySlots.find((s) => s.calendarId != null)?.calendarId ?? null;
  // Delete touches only the active service's hours, so only its bookings matter.
  const dayHasBookings = daySlots.some((s) => s.hasBookings);
  const findSlot = (id) => (id ? (slots.find((s) => s.id === id) ?? null) : null);
  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-5">
        <Tabs value={service} onValueChange={setService}>
          <TabsList className="flex h-auto w-full flex-wrap items-center justify-start gap-1 rounded-xl bg-muted p-1.5">
            {SERVICE_IDS.map((id) => (
              <CoverageTooltip key={id} slots={coverage} serviceKey={id}>
                <TabsTrigger value={id} className="rounded-lg px-4 py-2 text-[13px] font-medium">
                  {id === "repair" ? catalogText(REPAIR_DIAGNOSTICS.title, lang) : SERVICE_LABELS[id]}
                </TabsTrigger>
              </CoverageTooltip>
            ))}
          </TabsList>
        </Tabs>

        {service === "routine" && coverageSlots != null && (
          <RoutineKeyTabs
            keys={routineKeys}
            value={routineKey}
            slots={coverage}
            onChange={setRoutineKey}
          />
        )}

        <SlotDateBar
          date={date}
          onDateChange={setDate}
          summary={`${serviceLabel(activeService, lang)} · ${daySlots.length} vaxt intervalı`}
          dayClosed={dayClosed}
          dayToggleDisabled={busy || daySlots.length === 0}
          onToggleDay={() => {
            const target = dayTarget(activeService);
            if (!target || daySlots.length === 0) return;
            change(() =>
              setStaffSlotDayHidden({
                day: date,
                branchId: profile?.branchId,
                hidden: !dayClosed,
                ...target,
              }),
            );
          }}
          deleteDisabled={busy || calendarId == null || !dayTarget(activeService)}
          dayHasBookings={dayHasBookings}
          serviceName={serviceLabel(activeService, lang)}
          onDeleteDay={() => {
            const target = dayTarget(activeService);
            if (calendarId == null || !target) return;
            change(async () => {
              await deleteStaffCalendar(calendarId, target);
              toast.success(
                dayHasBookings
                  ? "Xidmətin slotları silindi, rezervasiyalar rədd edildi"
                  : "Xidmətin slotları silindi",
              );
            });
          }}
          onDeleteAll={() => {
            const target = dayTarget(activeService);
            if (!target) return;
            change(async () => {
              const body = await deleteStaffSlotsFromToday(target, profile?.branchId);
              if (body?.message) toast.success(body.message);
            });
          }}
        />

        {daySlots.length === 0 ? (
          <section className="glass rounded-2xl p-10 text-center">
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-muted/40">
              <CalendarDays className="h-6 w-6 text-muted-foreground" />
            </span>
            <h2 className="mt-4 text-[16px] font-bold">Slot tapılmadı</h2>
            <p className="mx-auto mt-1.5 max-w-md text-[13px] text-muted-foreground">
              Bu tarix və xidmət üzrə slot yoxdur. “Slot Yarat” düyməsi ilə yeni slotlar yaradın.
            </p>
          </section>
        ) : (
          <div className="glass w-full overflow-hidden rounded-2xl">
            <>
              <Table className="w-full table-fixed">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[14%] whitespace-nowrap px-4 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Vaxt intervalı
                    </TableHead>
                    <TableHead className="w-[16%] whitespace-nowrap px-4 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Tutum və vəziyyət
                    </TableHead>
                    <TableHead className="w-[15%] whitespace-nowrap px-4 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Rezervasiyanın növü
                    </TableHead>
                    <TableHead className="w-[28%] px-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Müştəri və avtomobil
                    </TableHead>
                    <TableHead className="w-[27%] px-2 text-right text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Əməliyyatlar
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {daySlots.map((s) => (
                    <SlotRow
                      key={s.id}
                      slot={s}
                      onOpenDetails={() => setDetailSlotId(s.id)}
                      onIncrease={() => change(() => changeStaffSlotCapacity(s.id, 1))}
                      onDecrease={() => change(() => changeStaffSlotCapacity(s.id, -1))}
                      onToggle={() => change(() => setStaffSlotHidden(s.id, s.state === "open"))}
                    />
                  ))}
                </TableBody>
              </Table>
            </>
          </div>
        )}

        <BookingDetailsDialog
          slot={findSlot(detailSlotId)}
          onOpenChange={(open) => !open && setDetailSlotId(null)}
        />
      </div>
    </TooltipProvider>
  );
}
