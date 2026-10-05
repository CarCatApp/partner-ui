import { SEED_ROWS } from "./seed-rows";
import { isoOf, shiftIso } from "./format";
const AZ_MAP = { ə: "e", ı: "i", ö: "o", ü: "u", ç: "c", ş: "s", ğ: "g" };
const emailOf = (name) =>
  `${name
    .toLowerCase()
    .replace(/[əıöüçşğ]/g, (c) => AZ_MAP[c])
    .replace(/[^a-z ]/g, "")
    .split(" ")
    .join(".")}@mail.az`;
const initialsOf = (name) =>
  name
    .split(" ")
    .map((p) => p[0])
    .join("");
/** Deterministic mode so the same booking always renders the same badge. */
function bookingModeFromId(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return hash % 2 === 0 ? "instant" : "approval";
}
function parseRow(row, index) {
  const [
    date,
    time,
    service,
    vin,
    brand,
    model,
    plate,
    name,
    img,
    phone,
    status,
    price,
    duration,
    cancelReason,
    email,
    initials,
  ] = row.split("|");
  const id = `BK-${10400 + index}`;
  return {
    id,
    date,
    time,
    service,
    vin,
    vehicle: `${brand} ${model}`,
    brand,
    model,
    plate,
    customerName: name,
    customerInitials: initials || initialsOf(name),
    avatarUrl: `https://i.pravatar.cc/120?img=${img}`,
    phone,
    email: email || emailOf(name),
    status: status,
    bookingMode: bookingModeFromId(id),
    price: Number(price),
    duration,
    ...(cancelReason ? { cancelReason } : {}),
  };
}
const rawBookings = SEED_ROWS.trim().split("\n").map(parseRow);
/* Shift the whole dataset so its first day is always today. */
const minDate = rawBookings.reduce((m, b) => (b.date < m ? b.date : m), rawBookings[0].date);
const dayShift = Math.round(
  (new Date(`${isoOf(new Date())}T00:00:00`).getTime() -
    new Date(`${minDate}T00:00:00`).getTime()) /
    86400000,
);
export const bookings = dayShift
  ? rawBookings.map((b) => ({ ...b, date: shiftIso(b.date, dayShift) }))
  : rawBookings;
