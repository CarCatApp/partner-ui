export function formatMileage(km: number) {
  return `${Number(km).toLocaleString("en-US").replace(/,/g, " ")} km`;
}
