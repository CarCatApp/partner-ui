import { tabOf } from "@/lib/bookings/booking";

/** Who closed a booking on the rejected tab. Status is enough; do not guess. */
export function cancelWho(booking) {
  const status = booking?.status;
  if (status === "canceled" || status === "cancelled") return "customer";
  if (status === "rejected") return "service";
  if (status === "no_show") return "no_show";
  if (booking && tabOf(booking) === "rejected") return "unknown";
  return null;
}

export const CANCEL_WHO_FILTERS = ["all", "customer", "service", "no_show"];

/** Excel stays Azerbaijani, like the other booking columns. */
export const CANCEL_WHO_EXCEL = {
  customer: "Müştəri",
  service: "Servis",
  no_show: "Müştəri gəlməyib",
  unknown: "Məlum deyil",
};

export function cancelWhoExcel(booking) {
  const who = cancelWho(booking);
  return who ? CANCEL_WHO_EXCEL[who] : "";
}

export function cancelReasonExcel(booking) {
  return cancelWho(booking) ? booking.cancelReason || "" : "";
}
