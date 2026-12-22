import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useStaffProfile } from "@/components/admin/StaffProfileProvider";
import { notifySlotsChanged, subscribeSlotRefresh } from "@/lib/slots/refresh";
import { fetchStaffSlotCoverage, fetchStaffSlots } from "@/lib/staff-catalog";
import { errorMessage } from "@/lib/utils";
import type { BookingMode, SlotCoverageRow, SlotRow } from "@/types/api";

export interface Slot {
  id: string;
  calendarId: number | null;
  serviceId: string;
  date: string;
  start: string;
  end: string;
  capacity: number;
  booked: number;
  open: boolean;
  dayHidden: boolean;
  mode: BookingMode;
}

const showError = (err: unknown) => toast.error(errorMessage(err));

function serviceIdOf(row: SlotCoverageRow) {
  if (row.packageId != null) return `pkg:${row.packageId}`;
  if (row.individualServiceId != null) return `svc:${row.individualServiceId}`;
  return "repair";
}

function mapSlot(row: SlotRow): Slot {
  return {
    id: String(row.slotId),
    calendarId: row.calendarId ?? null,
    serviceId: serviceIdOf(row),
    date: row.day,
    start: row.start,
    end: row.end,
    capacity: row.capacity ?? 0,
    booked: row.bookedCount ?? 0,
    open: row.status === "AVAILABLE",
    dayHidden: row.dayHidden === true,
    mode: row.bookingMode ?? "approval",
  };
}

/** Loads now and after every slot change. Null until the first answer for this `load`. */
function useSlotData<T>(load: () => Promise<T[]>) {
  const [data, setData] = useState<T[] | null>(null);
  useEffect(() => {
    let alive = true;
    const run = () =>
      load()
        .then((rows) => alive && setData(rows))
        .catch((err) => {
          if (!alive) return;
          setData([]);
          showError(err);
        });
    setData(null);
    run();
    const stop = subscribeSlotRefresh(run);
    return () => {
      alive = false;
      stop();
    };
  }, [load]);
  return data;
}

export function useDaySlots(date: string) {
  const { profile } = useStaffProfile();
  const branchId = profile?.branchId;
  return useSlotData(
    useCallback(
      () => fetchStaffSlots(date, branchId).then((body) => (body?.slots ?? []).map(mapSlot)),
      [date, branchId],
    ),
  );
}

/** Every [service, day] of the branch that has slots. */
export function useSlotCoverage() {
  const { profile } = useStaffProfile();
  const branchId = profile?.branchId;
  return useSlotData(
    useCallback(
      () =>
        fetchStaffSlotCoverage(branchId).then((body) =>
          (body?.days ?? []).map((row) => ({ serviceId: serviceIdOf(row), date: row.day })),
        ),
      [branchId],
    ),
  );
}

/** Runs one slot change at a time and reloads the slots after it. */
export function useSlotChange() {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  async function change(action: () => Promise<unknown>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await action();
      notifySlotsChanged();
    } catch (err) {
      showError(err);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { busy, change };
}
