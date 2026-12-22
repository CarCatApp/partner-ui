import { slotCode } from "@/lib/slots/time";

/** Real booking ref when the API sent one. Otherwise the code printed on older rows. */
export function bookingNumber(booking: { id: string; ref: string }) {
  const ref = String(booking?.ref || "").trim();
  if (ref) return ref;
  return slotCode(String(booking?.id ?? ""));
}
