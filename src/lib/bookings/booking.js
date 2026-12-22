import { bookingNumber } from "@/lib/booking-number";
import { normalizeCustomerStatus } from "@/lib/customer-status";
import { phoneDigits } from "@/lib/phone";

/** Statuses of the API that the panel shows as one of its own. */
const STATUS_ALIAS = { auto_accepted: "confirmed", accepted: "confirmed", cancelled: "canceled" };
const REJECTED = new Set(["rejected", "canceled", "no_show"]);

export const BOOKING_TABS = ["pending", "confirmed", "processing", "completed", "rejected"];

/** Tab of a booking. Canceled and no-show bookings share the "rejected" tab. */
export const tabOf = (booking) => (REJECTED.has(booking.status) ? "rejected" : booking.status);

function minutesOf(time) {
  const [hours, minutes] = String(time || "")
    .split(":")
    .map(Number);
  return hours * 60 + minutes;
}

/** Length of a booking. 30 when the end is missing or wrong. */
export const minutesBetween = (start, end) => Math.max(minutesOf(end) - minutesOf(start), 0) || 30;

/** Row of the bookings API to the shape the panel works with. */
export function mapBooking(row) {
  return {
    id: String(row.bookingId),
    ref: row.ref || "",
    date: row.day,
    time: row.start || "",
    minutes: minutesBetween(row.start, row.end),
    serviceLabel: row.serviceLabel,
    packageName: row.packageName,
    packagePrice: row.packagePrice ?? null,
    individualServices: row.individualServices || [],
    inspection: row.inspection,
    vin: (row.vin || "").trim(),
    paidAmounts: Array.isArray(row.paidAmounts) ? row.paidAmounts : [],
    promoCode: (row.promoCode || "").trim(),
    discountType: row.discountType || "",
    discountValue: row.discountValue ?? null,
    carId: row.carId ?? null,
    // car.* is the car as it was when booked; carBrand/carModel only come on legacy rows
    brand: row.car?.brand || row.carBrand || "",
    model: row.car?.model || row.carModel || "",
    plate: row.plateNumber || row.car?.plateNumber || "",
    car: row.car || null,
    customerName: (row.customerName || "").trim(),
    customerUserId: row.customerUserId,
    customerStatus: normalizeCustomerStatus(row.customerStatus),
    phone: row.phone || "",
    status: STATUS_ALIAS[row.status] ?? row.status,
    bookingMode: row.bookingMode,
    cancelReason: row.cancelNote || "",
    createdAt: row.createdAt || null,
    acceptedTime: row.acceptedTime || null,
    completedTime: row.completedTime || null,
    rejectedTime: row.rejectedTime || null,
    timeline: Array.isArray(row.timeline) ? row.timeline : [],
    timezone: row.timezone || "Asia/Baku",
    branchId: row.branchId ?? null,
    branchName: row.branchName || "",
    completionMode: row.completionMode || "",
  };
}

/** Lower case, no accents, spaces or dashes: "10-ES-001" is found by "10es001", "Şəhla" by "sehla". */
const fold = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\s-]/g, "")
    .replace(/ı/g, "i")
    .replace(/ə/g, "e");

/** One query over booking number, name, plate, VIN and phone (+994… and 0… forms). */
export function matchesQuery(booking, query) {
  const needle = fold(query);
  if (!needle) return true;
  const digits = phoneDigits(booking.phone);
  return [
    bookingNumber(booking),
    booking.customerName,
    booking.plate,
    booking.vin,
    `+994${digits}`,
    `0${digits}`,
  ].some((value) => fold(value).includes(needle));
}

export function inDateRange(booking, { from, to }) {
  return (!from || booking.date >= from) && (!to || booking.date <= to);
}

/** [[day, bookings by start time], …] */
export function groupByDay(bookings, { newestFirst = false } = {}) {
  const days = new Map();
  for (const booking of bookings) {
    days.set(booking.date, [...(days.get(booking.date) ?? []), booking]);
  }
  return [...days]
    .sort(([a], [b]) => (newestFirst ? b.localeCompare(a) : a.localeCompare(b)))
    .map(([day, rows]) => [
      day,
      rows.sort((a, b) => a.time.localeCompare(b.time) || Number(a.id) - Number(b.id)),
    ]);
}
