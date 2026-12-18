/** Currently open staff chat booking id (dock or row). Null when closed. */
let openBookingId = null;
/** Open direct thread id. Booking id stays null while this is set. */
let openDirectId = null;

export function setOpenChatBookingId(bookingId) {
  if (typeof bookingId === "string" && bookingId.startsWith("d:")) {
    openBookingId = null;
    const next = Number(bookingId.slice(2));
    openDirectId = Number.isNaN(next) ? null : next;
    return;
  }
  openDirectId = null;
  openBookingId =
    bookingId == null || bookingId === ""
      ? null
      : Number(bookingId);
  if (Number.isNaN(openBookingId)) openBookingId = null;
}

export function getOpenChatBookingId() {
  return openBookingId;
}

export function getOpenDirectChatId() {
  return openDirectId;
}
