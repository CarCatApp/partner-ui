import { fetchIndividualServices } from "@/lib/staff-catalog";
import { catalogText } from "@/lib/service-categories";
import type { IndividualService } from "@/types/api";

type Listener = (rows: IndividualService[]) => void;

const labels = new Map<string, string>();
let rows: IndividualService[] = [];
let started = false;
const listeners = new Set<Listener>();

function publish(next: IndividualService[]) {
  rows = next;
  labels.clear();
  for (const row of next) {
    const name = catalogText(row.title, "az") || row.code || String(row.id);
    labels.set(`svc:${row.id}`, name);
  }
  listeners.forEach((listener) => listener(rows));
}

/** Catalog rows from GET /individual-services. One in-flight load, then subscribers. */
export function subscribeIndividualServices(listener: Listener): () => void {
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

export function individualServiceLabel(id: string) {
  return labels.get(id) || "";
}
