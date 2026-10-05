import { fetchCarePackages } from "@/lib/staff-catalog";

const labels = new Map();
let rows = [];
let started = false;
const listeners = new Set();

function publish(next) {
  rows = next;
  labels.clear();
  for (const row of next) {
    labels.set(`pkg:${row.id}`, row.name || String(row.id));
  }
  listeners.forEach((listener) => listener(rows));
}

/** Branch packages from GET /care-packages. One in-flight load, then subscribers. */
export function subscribeCarePackages(listener) {
  listeners.add(listener);
  listener(rows);
  if (!started) {
    started = true;
    fetchCarePackages()
      .then((body) => publish(body?.packages ?? []))
      .catch(() => {
        started = false;
        publish([]);
      });
  }
  return () => listeners.delete(listener);
}

export function carePackageLabel(id) {
  return labels.get(id) || "";
}
