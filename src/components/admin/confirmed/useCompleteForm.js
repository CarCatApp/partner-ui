import { useEffect, useMemo, useState } from "react";
import { bookingRequest } from "@/lib/booking-request";
import { resolveCategory, subscribe as subscribeCatalog } from "@/lib/maintenance-catalog";
import { PACKAGES, itemsFor, packageName } from "@/lib/service-packages";
import { vehicleSpecs } from "@/lib/vehicle-specs";
import { ALL_SERVICES, SERVICE_PRICES, todayIso } from "./service-catalog";
/** Re-render catalog dropdowns when the settings catalog changes. */
function useCatalogVersion() {
  const [v, setV] = useState(0);
  useEffect(() => subscribeCatalog(() => setV((x) => x + 1)), []);
  return v;
}
const blankService = (name, mileage) => ({
  name,
  price: String(SERVICE_PRICES[name] ?? ""),
  discount: "",
  finalOverride: "",
  compDate: todayIso(),
  nextDate: "",
  nextDateOff: false,
  curMileage: mileage,
  nextMileage: "",
  nextMileageOff: false,
  productBrand: "",
  productBrandMode: "preset",
  qty: "1",
  notes: "",
});
/**
 * Which services the completion form starts with:
 * a bought package lists its "Dəyişdirmə" items, otherwise the requested services.
 */
function initialServiceNames(booking) {
  const req = bookingRequest(booking.id);
  if (req.packageName) {
    const pkg = PACKAGES.find(
      (p) => p.name === req.packageName || packageName(p.id) === req.packageName,
    );
    if (pkg) {
      const items = itemsFor(pkg.id).filter((it) => it.group === "replace");
      if (items.length > 0) return items.map((it) => resolveCategory(it.name));
    }
  }
  if (req.services?.length) return req.services.map(resolveCategory);
  return booking.service
    .split(",")
    .map((s) => resolveCategory(s.trim()))
    .filter(Boolean);
}
/** All state of the "complete service" dialog. */
export function useCompleteForm(booking) {
  useCatalogVersion();
  // Mileage matches the bookings list vehicle popover (technician can override).
  const defMileage = String(vehicleSpecs(booking.vin, booking.brand, booking.model).mileage);
  const names = useMemo(() => initialServiceNames(booking), [booking.id, booking.service]);
  const [services, setServices] = useState(() => names.map((n) => blankService(n, defMileage)));
  const [pickName, setPickName] = useState("");
  const update = (i, patch) =>
    setServices((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  const removeAt = (i) => setServices((prev) => prev.filter((_, idx) => idx !== i));
  const addService = () => {
    if (!pickName) return;
    setServices((prev) => [...prev, blankService(pickName, defMileage)]);
    setPickName("");
  };
  const used = new Set(services.map((s) => s.name));
  const available = ALL_SERVICES.filter((n) => !used.has(n));
  const canSubmit =
    services.length > 0 &&
    services.every((s) => s.price.trim() && s.compDate && s.curMileage.trim());
  return { services, update, removeAt, pickName, setPickName, addService, available, canSubmit };
}
