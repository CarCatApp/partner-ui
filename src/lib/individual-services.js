import { fetchIndividualServices } from "@/lib/staff-catalog";
import { catalogText } from "@/lib/service-categories";

const labels = new Map();
let rows = [];
let started = false;
const listeners = new Set();

function publish(next) {
  rows = next;
  labels.clear();
  for (const row of next) {
    const name = catalogText(row.title, "az") || row.code || String(row.id);
    labels.set(`svc:${row.id}`, name);
  }
  listeners.forEach((listener) => listener(rows));
}

/** Catalog rows from GET /individual-services. One in-flight load, then subscribers. */
export function subscribeIndividualServices(listener) {
  listeners.add(listener);
  listener(rows);
  if (!started) {
    started = true;
    fetchIndividualServices()
      .then((body) => publish(body?.services ?? []))
      .catch(() => {
        started = false;
        publish([]);
      });
  }
  return () => listeners.delete(listener);
}

export function individualServiceLabel(id) {
  return labels.get(id) || "";
}
