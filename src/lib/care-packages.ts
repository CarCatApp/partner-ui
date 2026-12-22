import { fetchCarePackages } from "@/lib/staff-catalog";
import type { CarePackage } from "@/types/api";

type Listener = (rows: CarePackage[]) => void;

const labels = new Map<string, string>();
let rows: CarePackage[] = [];
let started = false;
const listeners = new Set<Listener>();

function publish(next: CarePackage[]) {
  rows = next;
  labels.clear();
  for (const row of next) {
    labels.set(`pkg:${row.id}`, row.name || String(row.id));
  }
  listeners.forEach((listener) => listener(rows));
}

/** Branch packages from GET /care-packages. One in-flight load, then subscribers. */
export function subscribeCarePackages(listener: Listener): () => void {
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

export function carePackageLabel(id: string) {
  return labels.get(id) || "";
}
