import { formatPhone } from "@/lib/phone";

/** True when the customer has a real name. A dash placeholder does not count. */
export function hasCustomerName(name) {
  const text = String(name || "").trim();
  return text.length > 0 && text !== "—" && text !== "-";
}

/** Name when it exists. Otherwise the mobile number. */
export function customerLabel(name, phone) {
  if (hasCustomerName(name)) return String(name).trim();
  const formatted = formatPhone(phone);
  const text = String(formatted || phone || "").trim();
  return text || "—";
}
