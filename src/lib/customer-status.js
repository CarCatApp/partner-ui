/** Azerbaijani label. Every booking is yeni or köhnə. */
export function customerStatusLabel(status) {
  if (status === "old") return "köhnə müştəri";
  return "yeni müştəri";
}
