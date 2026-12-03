/** Currently open staff chat booking id (dock or row). Null when closed. */
let openBookingId = null;

export function setOpenChatBookingId(bookingId) {
  openBookingId =
    bookingId == null || bookingId === ""
      ? null
      : Number(bookingId);
  if (Number.isNaN(openBookingId)) openBookingId = null;
}

export function getOpenChatBookingId() {
  return openBookingId;
}
