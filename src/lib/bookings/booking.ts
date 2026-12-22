import { bookingNumber } from "@/lib/booking-number";
import { normalizeCustomerStatus } from "@/lib/customer-status";
import { phoneDigits } from "@/lib/phone";
import type { BookingMode, BookingRow, Car, CompletionMode, TimelineEntry } from "@/types/api";
import type { CustomerStatus } from "@/lib/customer-status";

export type BookingStatus =
  "pending" | "confirmed" | "processing" | "completed" | "rejected" | "canceled" | "no_show";

export type BookingTab = "pending" | "confirmed" | "processing" | "completed" | "rejected";

/** Days as yyyy-mm-dd. */
export interface DateRange {
  from?: string;
  to?: string;
}

/** Booking in the shape the panel works with. */
export interface Booking {
  id: string;
  ref: string;
  date: string;
  time: string;
  minutes: number;
  serviceLabel?: string;
  packageName?: string;
  packagePrice: number | null;
  individualServices: { name?: string }[];
  inspection?: { message?: string } | null;
  vin: string;
  paidAmounts: (number | string)[];
  promoCode: string;
  discountType: string;
  discountValue: number | null;
  carId: number | null;
  brand: string;
  model: string;
  plate: string;
  car: Car | null;
  customerName: string;
  customerUserId?: number | null;
  customerStatus: CustomerStatus;
  phone: string;
  status: BookingStatus;
  bookingMode?: BookingMode;
  cancelReason: string;
  createdAt: string | null;
  acceptedTime: string | null;
  completedTime: string | null;
  rejectedTime: string | null;
  timeline: TimelineEntry[];
  timezone: string;
  branchId: number | null;
  branchName: string;
  completionMode: CompletionMode | "";
}

/** Statuses of the API that the panel shows as one of its own. */
const STATUS_ALIAS: Record<string, BookingStatus> = {
  auto_accepted: "confirmed",
  accepted: "confirmed",
  cancelled: "canceled",
};
const REJECTED = new Set<BookingStatus>(["rejected", "canceled", "no_show"]);

export const BOOKING_TABS: BookingTab[] = [
  "pending",
  "confirmed",
  "processing",
  "completed",
  "rejected",
];

/** Tab of a booking. Canceled and no-show bookings share the "rejected" tab. */
export const tabOf = (booking: { status: BookingStatus }): BookingTab =>
  REJECTED.has(booking.status) ? "rejected" : (booking.status as BookingTab);

function minutesOf(time: string | undefined) {
  const [hours, minutes] = String(time || "")
    .split(":")
    .map(Number);
  return hours * 60 + minutes;
}

/** Length of a booking. 30 when the end is missing or wrong. */
export const minutesBetween = (start: string | undefined, end: string | undefined) =>
  Math.max(minutesOf(end) - minutesOf(start), 0) || 30;

/** Row of the bookings API to the shape the panel works with. */
export function mapBooking(row: BookingRow): Booking {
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
    status: STATUS_ALIAS[row.status] ?? (row.status as BookingStatus),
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
const fold = (text: string) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\s-]/g, "")
    .replace(/ı/g, "i")
    .replace(/ə/g, "e");

/** One query over booking number, name, plate, VIN and phone (+994… and 0… forms). */
export function matchesQuery(booking: Booking, query: string) {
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

export function inDateRange(booking: Booking, { from, to }: DateRange) {
  return (!from || booking.date >= from) && (!to || booking.date <= to);
}

/** [[day, bookings by start time], …] */
export function groupByDay(
  bookings: Booking[],
  { newestFirst = false } = {},
): [day: string, bookings: Booking[]][] {
  const days = new Map<string, Booking[]>();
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
