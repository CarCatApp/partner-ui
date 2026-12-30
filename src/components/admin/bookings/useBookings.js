import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { isHeadAdmin, isPartnerAdmin } from "@/lib/auth";
import { mapBooking } from "@/lib/bookings/booking";
import { subscribeBookingRefresh } from "@/lib/bookings/refresh";
import {
  acceptStaffBooking,
  completeStaffBooking,
  fetchHeadBookings,
  fetchStaffBookings,
  fetchStaffNotes,
  noShowStaffBooking,
  refuseStaffBooking,
  rejectStaffBooking,
  startProcessingStaffBooking,
} from "@/lib/staff-catalog";
import { useHeadScope } from "../HeadBranchScope";
import { useStaffProfile } from "../StaffProfileProvider";

const CHANGE_STATUS = {
  confirmed: acceptStaffBooking,
  canceled: rejectStaffBooking,
  processing: startProcessingStaffBooking,
  completed: completeStaffBooking,
  no_show: noShowStaffBooking,
  refused: refuseStaffBooking,
};

const showError = (err) => toast.error(err instanceof Error ? err.message : "");

/** Bookings of the current branch, every partner branch, or the head admin's filter. */
export function useBookings() {
  const head = isHeadAdmin();
  const partnerAdmin = isPartnerAdmin();
  const { profile } = useStaffProfile();
  const scope = useHeadScope();
  const headMany = head && scope.branchIds.length !== 1;
  const manyBranches = partnerAdmin || headMany;
  const branchId = head ? scope.branchIds[0] : partnerAdmin ? null : profile?.branchId;
  const branchKey = head ? scope.branchIds.join() : "";
  const waiting = head && !scope.ready;
  const [bookings, setBookings] = useState(null);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((n) => n + 1), []);

  useEffect(() => setBookings(null), [branchKey]);
  useEffect(() => subscribeBookingRefresh(refresh), [refresh]);
  useEffect(() => {
    if (waiting) return undefined;
    let alive = true;
    const request = headMany
      ? fetchHeadBookings({ status: "all", page: 1 })
      : fetchStaffBookings(branchId);
    request
      .then((body) => {
        if (!alive) return;
        const picked = headMany && branchKey ? branchKey.split(",").map(Number) : null;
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
  }, [waiting, headMany, branchId, branchKey, version]);

  /** Resolves true on success, so a dialog can stay open (and keep its form) on an API error. */
  const changeStatus = async (id, status, payload) => {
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

/** Reasons the branch can pick from. `kind` is "reject" or "no_show". Ready no-show and processing refuse share "no_show". */
export function useStaffNotes(kind) {
  const { profile } = useStaffProfile();
  const [notes, setNotes] = useState([]);
  useEffect(() => {
    fetchStaffNotes(kind)
      .then((body) => setNotes(body?.items ?? []))
      .catch(() => setNotes([]));
  }, [kind, profile?.branchId]);
  return notes;
}
