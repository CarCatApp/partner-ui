import type { ChatRef } from "@/lib/booking-chat";

/** Currently open staff chat booking id (dock or row). Null when closed. */
let openBookingId: number | null = null;
/** Open direct thread id. Booking id stays null while this is set. */
let openDirectId: number | null = null;

export function setOpenChatBookingId(bookingId: ChatRef | null) {
  if (typeof bookingId === "string" && bookingId.startsWith("d:")) {
    openBookingId = null;
    const next = Number(bookingId.slice(2));
    openDirectId = Number.isNaN(next) ? null : next;
    return;
  }
  openDirectId = null;
  openBookingId = bookingId == null || bookingId === "" ? null : Number(bookingId);
  if (openBookingId != null && Number.isNaN(openBookingId)) openBookingId = null;
}

export function getOpenChatBookingId() {
  return openBookingId;
}

export function getOpenDirectChatId() {
  return openDirectId;
}
