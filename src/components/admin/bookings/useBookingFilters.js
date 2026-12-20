import { useMemo, useState } from "react";
import { bookingNumber } from "@/lib/booking-number";
export const FILTER_DEFS = [
  { value: "pending", key: "filter.pending" },
  { value: "confirmed", key: "filter.confirmed" },
  { value: "processing", key: "filter.processing" },
  { value: "completed", key: "filter.completed" },
  { value: "rejected", key: "filter.rejected" },
];
const REJECTED = new Set(["rejected", "canceled", "cancelled", "no_show"]);
export const matchesStatus = (b, f) => {
  if (f === "hidden") return Boolean(b.staffHidden);
  if (b.staffHidden) return false;
  return f === "rejected" ? REJECTED.has(b.status) : f === "all" || b.status === f;
};
const norm = (s) => (s || "").toLowerCase().replace(/[\s-]/g, "");
/** Text/date query state for the bookings list. */
export function useBookingFilters() {
  const [ref, setRef] = useState("");
  const [vin, setVin] = useState("");
  const [plate, setPlate] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const reset = () => {
    setRef("");
    setVin("");
    setPlate("");
    setFirstName("");
    setLastName("");
    setPhone("");
    setDateFrom("");
    setDateTo("");
  };
  const matches = useMemo(() => {
    return (b) => {
      if (ref.trim() && !norm(bookingNumber(b)).includes(norm(ref))) return false;
      if (vin.trim() && !b.vin.toLowerCase().includes(vin.toLowerCase().trim())) return false;
      if (plate.trim() && !norm(b.plate).includes(norm(plate))) return false;
      if (phone.trim() && !norm(b.phone).includes(norm(phone))) return false;
      if (firstName.trim() || lastName.trim()) {
        const [first = "", ...rest] = (b.customerName || "").split(" ");
        const last = rest.join(" ");
        if (firstName.trim() && !first.toLowerCase().includes(firstName.toLowerCase().trim()))
          return false;
        if (lastName.trim() && !last.toLowerCase().includes(lastName.toLowerCase().trim()))
          return false;
      }
      if (dateFrom && b.date < dateFrom) return false;
      if (dateTo && b.date > dateTo) return false;
      return true;
    };
  }, [ref, vin, plate, firstName, lastName, phone, dateFrom, dateTo]);
  return {
    values: { ref, vin, plate, firstName, lastName, phone, dateFrom, dateTo },
    setters: {
      setRef,
      setVin,
      setPlate,
      setFirstName,
      setLastName,
      setPhone,
      setDateFrom,
      setDateTo,
    },
    matches,
    reset,
  };
}
