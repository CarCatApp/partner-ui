/** "-" when the API has no status. */
export type CustomerStatus = "new" | "old" | "reactivated" | "failed" | "-";

/** Azerbaijani / UI label. new | reactivated | old | failed | - */
export function customerStatusLabel(status: CustomerStatus | "—") {
  if (status === "old") return "köhnə müştəri";
  if (status === "reactivated") return "geri qazanılmış müştəri";
  if (status === "failed") return "failed";
  if (status === "-" || status === "—") return "—";
  if (status === "new") return "yeni müştəri";
  return "failed";
}

/** Keep loyalty codes for the row model; unknown → failed (never silent new). */
export function normalizeCustomerStatus(status: string | undefined): CustomerStatus {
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
