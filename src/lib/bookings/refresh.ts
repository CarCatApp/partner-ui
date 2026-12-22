const listeners = new Set<() => void>();

export function subscribeBookingRefresh(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyBookingsChanged() {
  listeners.forEach((listener) => listener());
}
