export function formatMileage(km) {
  return `${Number(km).toLocaleString("en-US").replace(/,/g, " ")} km`;
}
