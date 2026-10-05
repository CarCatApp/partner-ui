const listeners = new Set();

export function subscribeSlotRefresh(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifySlotsChanged() {
  listeners.forEach((listener) => listener());
}
