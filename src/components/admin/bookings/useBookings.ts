import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { isHeadAdmin } from "@/lib/auth";
import { mapBooking } from "@/lib/bookings/booking";
import { subscribeBookingRefresh } from "@/lib/bookings/refresh";
import {
  acceptStaffBooking,
  type BookingActionBody,
  completeStaffBooking,
  fetchHeadBookings,
  fetchStaffBookings,
  fetchStaffNotes,
  noShowStaffBooking,
  rejectStaffBooking,
  returnReadyStaffBooking,
  startProcessingStaffBooking,
} from "@/lib/staff-catalog";
import { useHeadScope } from "../HeadBranchScope";
import { useStaffProfile } from "../StaffProfileProvider";
import { errorMessage } from "@/lib/utils";
import type { NoteKind, StaffNote } from "@/types/api";
import type { Booking } from "@/lib/bookings/booking";

export type StatusChange =
  "confirmed" | "canceled" | "processing" | "ready" | "completed" | "no_show";

/** Changes the status of one booking. Resolves true on success. */
export type ChangeStatus = (status: StatusChange, body?: BookingActionBody) => Promise<boolean>;

const CHANGE_STATUS: Record<
  StatusChange,
  (id: string, body?: BookingActionBody) => Promise<unknown>
> = {
  confirmed: acceptStaffBooking,
  canceled: rejectStaffBooking,
  processing: startProcessingStaffBooking,
  ready: returnReadyStaffBooking,
  completed: completeStaffBooking,
  no_show: noShowStaffBooking,
};

const showError = (err: unknown) => toast.error(errorMessage(err));

/** Bookings of the current branch, or of every branch in the head admin's filter. */
export function useBookings() {
  const head = isHeadAdmin();
  const { profile } = useStaffProfile();
  const scope = useHeadScope();
  const manyBranches = head && scope.branchIds.length !== 1;
  const branchId = head ? scope.branchIds[0] : profile?.branchId;
  const branchKey = head ? scope.branchIds.join() : "";
  const waiting = head && !scope.ready;
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((n) => n + 1), []);

  useEffect(() => setBookings(null), [branchKey]);
  useEffect(() => subscribeBookingRefresh(refresh), [refresh]);
  useEffect(() => {
    if (waiting) return undefined;
    let alive = true;
    const request = manyBranches
      ? fetchHeadBookings({ status: "all", page: 1 })
      : fetchStaffBookings(branchId);
    request
      .then((body) => {
        if (!alive) return;
        const picked = manyBranches && branchKey ? branchKey.split(",").map(Number) : null;
        setBookings(
          (body?.items ?? [])
            .filter((row) => row.day && (!picked || picked.includes(Number(row.branchId))))
            .map(mapBooking),
        );
      })
      .catch((err) => {
        if (!alive) return;
        setBookings([]);
        showError(err);
      });
    return () => {
      alive = false;
    };
  }, [waiting, manyBranches, branchId, branchKey, version]);

  /** Resolves true on success, so a dialog can stay open (and keep its form) on an API error. */
  const changeStatus = async (id: string, status: StatusChange, payload?: BookingActionBody) => {
    try {
      await CHANGE_STATUS[status](id, payload);
      refresh();
      return true;
    } catch (err) {
      showError(err);
      return false;
    }
  };

  return { bookings, changeStatus, manyBranches };
}

/** Reasons the branch can pick from. `kind` is "reject" or "no_show". */
export function useStaffNotes(kind: NoteKind) {
  const { profile } = useStaffProfile();
  const [notes, setNotes] = useState<StaffNote[]>([]);
  useEffect(() => {
    fetchStaffNotes(kind)
      .then((body) => setNotes(body?.items ?? []))
      .catch(() => setNotes([]));
  }, [kind, profile?.branchId]);
  return notes;
}
