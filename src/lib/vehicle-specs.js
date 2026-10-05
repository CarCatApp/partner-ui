function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
const ENGINES = [1600, 1800, 2000, 2400, 2500, 3000, 3500, 4000];
const BODIES = ["Sedan", "SUV", "Hetçbek", "Universal", "Kupe", "Pikap"];
const FUELS = ["Benzin", "Dizel", "Hibrid", "Qaz (LPG)"];
/** Deterministic demo specs derived from the VIN so values stay stable per vehicle. */
export function vehicleSpecs(vin, brand, model) {
  const h = hash(vin || `${brand}${model}`);
  const electric = /tesla/i.test(brand);
  return {
    brand,
    model,
    year: 2015 + (h % 11),
    engine: electric ? "Elektrik" : `${ENGINES[(h >>> 3) % ENGINES.length]} sm³`,
    mileage: 15000 + ((h >>> 5) % 220) * 1000 + ((h >>> 2) % 10) * 100,
    body: /suv|tahoe|patrol|macan|outlander|sportage|tiguan|xc60|velar|gle|outback|model y/i.test(
      `${model} ${brand}`,
    )
      ? "SUV"
      : BODIES[(h >>> 7) % BODIES.length],
    fuel: electric ? "Elektrik" : FUELS[(h >>> 11) % FUELS.length],
  };
}
export function formatMileage(km) {
  return `${km.toLocaleString("en-US").replace(/,/g, " ")} km`;
}
