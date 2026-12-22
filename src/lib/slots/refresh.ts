const listeners = new Set<() => void>();

export function subscribeSlotRefresh(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifySlotsChanged() {
  listeners.forEach((listener) => listener());
}
