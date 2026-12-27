/** Azerbaijani / UI label. new | reactivated | old | failed | - */
export function customerStatusLabel(status) {
  if (status === "old") return "təkrar müştəri";
  if (status === "reactivated") return "geri qazanılmış müştəri";
  if (status === "failed") return "failed";
  if (status === "-" || status === "—") return "—";
  if (status === "new") return "yeni müştəri";
  return "failed";
}

/** Keep loyalty codes for the row model; unknown → failed (never silent new). */
export function normalizeCustomerStatus(status) {
  if (
    status === "old" ||
    status === "reactivated" ||
    status === "new" ||
    status === "failed" ||
    status === "-" ||
    status === "—"
  ) {
    return status === "—" ? "-" : status;
  }
  return "failed";
}
