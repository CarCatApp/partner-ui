/** Azerbaijani / UI label. new | reactivated | old | failed | - */
export function customerStatusLabel(status) {
  if (status === "old") return "təkrar avtomobil";
  if (status === "reactivated") return "geri qazanılmış avtomobil";
  if (status === "failed") return "failed";
  if (status === "-" || status === "—") return "—";
  if (status === "new") return "yeni avtomobil";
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
