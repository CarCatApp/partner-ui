/** Azerbaijani label for the VIN customer decision. Missing row is not a third customer type. */
export function customerStatusLabel(status) {
  if (status === "old") return "köhnə müştəri";
  if (status === "new") return "yeni müştəri";
  return "təyin edilməyib";
}
