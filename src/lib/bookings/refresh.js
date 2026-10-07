const listeners = new Set();

export function subscribeBookingRefresh(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyBookingsChanged() {
  listeners.forEach((listener) => listener());
}
