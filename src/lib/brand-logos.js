// Avtomobil brendlərinin real loqoları (AutoTrader brend siyahısındaki kimi tam loqo şəkilləri).
// Mənbə: açıq "car-logos-dataset" (carlogos.org) — jsDelivr CDN ilə verilir, açar tələb etmir.
const LOGO_CDN =
  "https://cdn.jsdelivr.net/gh/filippofilip95/car-logos-dataset@master/logos/optimized";
/** Brend adı → loqo slug-ı */
export const BRAND_SLUGS = {
  acura: "acura",
  "alfa romeo": "alfa-romeo",
  alfa: "alfa-romeo",
  "aston martin": "aston-martin",
  aston: "aston-martin",
  audi: "audi",
  bentley: "bentley",
  bmw: "bmw",
  bugatti: "bugatti",
  buick: "buick",
  byd: "byd",
  cadillac: "cadillac",
  chery: "chery",
  chevrolet: "chevrolet",
  chrysler: "chrysler",
  citroen: "citroen",
  citroën: "citroen",
  cupra: "cupra",
  dacia: "dacia",
  daewoo: "daewoo",
  dodge: "dodge",
  ferrari: "ferrari",
  fiat: "fiat",
  ford: "ford",
  genesis: "genesis",
  gmc: "gmc",
  "great wall": "great-wall",
  haval: "haval",
  honda: "honda",
  hummer: "hummer",
  hyundai: "hyundai",
  infiniti: "infiniti",
  isuzu: "isuzu",
  jaguar: "jaguar",
  jeep: "jeep",
  kia: "kia",
  lada: "lada",
  lamborghini: "lamborghini",
  "land rover": "land-rover",
  landrover: "land-rover",
  lexus: "lexus",
  lincoln: "lincoln",
  lucid: "lucid",
  maserati: "maserati",
  mazda: "mazda",
  mclaren: "mclaren",
  mercedes: "mercedes-benz",
  "mercedes-benz": "mercedes-benz",
  "mercedes benz": "mercedes-benz",
  mg: "mg",
  mini: "mini",
  mitsubishi: "mitsubishi",
  nissan: "nissan",
  opel: "opel",
  peugeot: "peugeot",
  polestar: "polestar",
  porsche: "porsche",
  ram: "ram",
  renault: "renault",
  "rolls royce": "rolls-royce",
  "rolls-royce": "rolls-royce",
  rolls: "rolls-royce",
  saab: "saab",
  seat: "seat",
  skoda: "skoda",
  škoda: "skoda",
  smart: "smart",
  ssangyong: "ssangyong",
  subaru: "subaru",
  suzuki: "suzuki",
  tesla: "tesla",
  toyota: "toyota",
  volkswagen: "volkswagen",
  vw: "volkswagen",
  volvo: "volvo",
  zeekr: "zeekr",
};
/** Slug tapılmayan hallar üçün ehtiyat domen (favicon fallback). */
export const BRAND_DOMAINS = {
  ds: "dsautomobiles.com",
  "ds automobiles": "dsautomobiles.com",
  wuling: "wuling.com",
  exeed: "exeedcar.com",
  jetour: "jetour.com",
  omoda: "omoda.com",
  jaecoo: "jaecoo.com",
  gac: "gacmotor.com",
  changan: "globalchangan.com",
  faw: "faw.com",
  moskvich: "moskvich-auto.ru",
  uaz: "uaz.global",
  gaz: "gazgroup.ru",
};
function key(brand) {
  return brand.trim().toLowerCase().replace(/\s+/g, " ");
}
/** Brendin loqo slug-ı (tam və qismən uyğunluq). */
export function getBrandSlug(brand) {
  const k = key(brand);
  if (!k) return null;
  if (BRAND_SLUGS[k]) return BRAND_SLUGS[k];
  const first = k.split(/[\s-]/)[0];
  if (BRAND_SLUGS[first]) return BRAND_SLUGS[first];
  const hit = Object.keys(BRAND_SLUGS).find((s) => k.includes(s));
  return hit ? BRAND_SLUGS[hit] : null;
}
/** Əsas loqo URL-i (real brend loqosu). */
export function getBrandLogoUrl(brand) {
  const slug = getBrandSlug(brand);
  return slug ? `${LOGO_CDN}/${slug}.png` : null;
}
/** Loqo yüklənməzsə istifadə olunan ehtiyat URL (favicon). */
export function getBrandFallbackUrl(brand, size = 128) {
  const k = key(brand);
  const domain =
    BRAND_DOMAINS[k] ??
    BRAND_DOMAINS[k.split(/[\s-]/)[0]] ??
    (getBrandSlug(brand) ? `${getBrandSlug(brand).replace(/-/g, "")}.com` : null);
  return domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=${size}` : null;
}
