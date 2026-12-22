import type { BookingArrival } from "./api";
import type { OpenBookingRequest } from "@/lib/booking-chat";

/** Events the parts of the panel send each other through `window`. */
declare global {
  interface WindowEventMap {
    "carcat-open-booking": CustomEvent<OpenBookingRequest>;
    "carcat-booking-arrival": CustomEvent<BookingArrival>;
    "carcat-booking-gone": CustomEvent<{ bookingId: number | null }>;
    "chat-audio-play": CustomEvent<string>;
  }
}
