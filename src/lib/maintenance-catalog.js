// Per-maintenance brand/model catalog, persisted to localStorage.
// Used by the "Complete Service" dialog brand dropdown and managed in Settings.
const STORAGE_KEY = "hs_maintenance_catalog_v2";
export const MAINTENANCE_CATEGORIES = [
  "Engine Oil Change",
  "Oil Filter Change",
  "Air Filter Change",
  "Cabin Filter Change",
  "Fuel Filter Change",
  "Brake Fluid Change",
  "Spark Plug Replacement",
  "Coolant Check & Change",
  "Brake Pad Replacement",
  "Tire Rotation",
  "Wheel Alignment",
  "Battery Replacement",
  "Transmission Oil Change",
  "Timing Belt Replacement",
  "Suspension Check",
  "Engine Diagnostic",
];
export const CATEGORY_AZ = {
  "Engine Oil Change": "Mühərrik yağı dəyişimi",
  "Oil Filter Change": "Yağ filteri dəyişimi",
  "Air Filter Change": "Hava filteri dəyişimi",
  "Cabin Filter Change": "Salon filteri dəyişimi",
  "Fuel Filter Change": "Yanacaq filteri dəyişimi",
  "Brake Fluid Change": "Əyləc mayesi dəyişimi",
  "Spark Plug Replacement": "Şam dəyişimi",
  "Coolant Check & Change": "Soyuducu mayenin yoxlanışı və dəyişimi",
  "Brake Pad Replacement": "Əyləc qəlibinin dəyişimi",
  "Tire Rotation": "Təkərlərin yerdəyişməsi",
  "Wheel Alignment": "Təkərlərin tarazlanması",
  "Battery Replacement": "Akkumulyatorun dəyişimi",
  "Transmission Oil Change": "Transmissiya yağı dəyişimi",
  "Timing Belt Replacement": "Qayış dəyişimi",
  "Suspension Check": "Asqı sistemi yoxlaması",
  "Engine Diagnostic": "Mühərrik diaqnostikası",
};
export const DEFAULT_CATALOG = {
  "Engine Oil Change": [
    {
      name: "Amsoil",
      series: "Signature",
      viscosity: "0W-30",
      unit: "litr",
      price: 28,
      country: "ABŞ",
    },
    {
      name: "Bardahl",
      series: "Xtec",
      viscosity: "5W-30",
      unit: "litr",
      price: 26,
      country: "İtaliya",
    },
    {
      name: "Mobil 1",
      series: "ESP",
      viscosity: "5W-40",
      unit: "litr",
      price: 24.5,
      country: "ABŞ",
    },
    {
      name: "Liqui Moly",
      series: "Top Tec 4200",
      viscosity: "5W-30",
      unit: "litr",
      price: 26,
      country: "Almaniya",
    },
    {
      name: "Shell",
      series: "Helix Ultra",
      viscosity: "5W-40",
      unit: "litr",
      price: 22,
      country: "Hollandiya",
    },
    {
      name: "Castrol",
      series: "EDGE",
      viscosity: "5W-30",
      unit: "litr",
      price: 23.5,
      country: "Böyük Britaniya",
    },
    {
      name: "Motul",
      series: "8100 X-clean",
      viscosity: "5W-40",
      unit: "litr",
      price: 27,
      country: "Fransa",
    },
    {
      name: "Ravenol",
      series: "VSI",
      viscosity: "5W-40",
      unit: "litr",
      price: 25,
      country: "Almaniya",
    },
  ],
  "Oil Filter Change": [
    { name: "MANN-FILTER HU 7008 z", unit: "eded", price: 26, country: "Almaniya" },
    { name: "Mahle OX 388D", unit: "eded", price: 22, country: "Almaniya" },
    { name: "Bosch F 026 407 023", unit: "eded", price: 19, country: "Almaniya" },
    { name: "Hengst E340H D259", unit: "eded", price: 24, country: "Almaniya" },
    { name: "Mahle Original OC 90", unit: "eded", price: 17.5, country: "Almaniya" },
  ],
  "Air Filter Change": [
    { name: "MANN-FILTER C 30 130", unit: "eded", price: 32, country: "Almaniya" },
    { name: "Mahle LX 1566", unit: "eded", price: 28, country: "Almaniya" },
    {
      name: "K&N 33-2304 (yuyulabilən)",
      unit: "eded",
      price: 95,
      country: "ABŞ",
      note: "Təkrar istifadə olunan sport filtr.",
    },
    { name: "Bosch F 026 400 492", unit: "eded", price: 24, country: "Almaniya" },
    { name: "Hengst E1010L", unit: "eded", price: 26, country: "Almaniya" },
  ],
  "Cabin Filter Change": [
    { name: "MANN-FILTER CUK 2939 (kömürlü)", unit: "eded", price: 38, country: "Almaniya" },
    { name: "Bosch M2081", unit: "eded", price: 27, country: "Almaniya" },
    { name: "Mahle LAK 181", unit: "eded", price: 29, country: "Almaniya" },
    { name: "Filtron K 1152A", unit: "eded", price: 21, country: "Polşa" },
  ],
  "Fuel Filter Change": [
    { name: "Bosch F 026 402 837", unit: "eded", price: 45, country: "Almaniya" },
    { name: "MANN-FILTER WK 820/2 x", unit: "eded", price: 52, country: "Almaniya" },
    { name: "Mahle KL 313", unit: "eded", price: 41, country: "Almaniya" },
    { name: "Hengst H70WK14", unit: "eded", price: 47, country: "Almaniya" },
  ],
  "Brake Fluid Change": [
    { name: "Bosch DOT 4", unit: "litr", price: 16, country: "Almaniya" },
    { name: "Brembo DOT 4", unit: "litr", price: 18, country: "İtaliya" },
    {
      name: "Motul RBF 600",
      unit: "litr",
      price: 42,
      country: "Fransa",
      note: "Yüksək qaynama nöqtəsi, idman istifadəsi.",
    },
    { name: "ATE Type 200", unit: "litr", price: 34, country: "Almaniya" },
  ],
  "Spark Plug Replacement": [
    { name: "NGK Iridium IX", unit: "eded", price: 24, country: "Yaponiya" },
    { name: "Denso Iridium TT", unit: "eded", price: 22, country: "Yaponiya" },
    { name: "Bosch Platinum FR7DPP", unit: "eded", price: 17, country: "Almaniya" },
    { name: "Champion RC8PYPB4", unit: "eded", price: 13.5, country: "ABŞ" },
  ],
  "Coolant Check & Change": [
    { name: "G12++ konsentrat", unit: "litr", price: 14, country: "Almaniya" },
    { name: "G13 hazır qarışıq", unit: "litr", price: 12, country: "Almaniya" },
    { name: "Prestone 50/50", unit: "litr", price: 15.5, country: "ABŞ" },
    { name: "Ravenol HTC", unit: "litr", price: 17, country: "Almaniya" },
  ],
  "Brake Pad Replacement": [
    { name: "Brembo P 85 020 (ön dəst)", unit: "dest", price: 165, country: "İtaliya" },
    { name: "ATE 13.0460-7223 (dəst)", unit: "dest", price: 142, country: "Almaniya" },
    { name: "TRW GDB1330 (dəst)", unit: "dest", price: 128, country: "Almaniya" },
    { name: "Ferodo FDB1636 (dəst)", unit: "dest", price: 135, country: "Böyük Britaniya" },
    { name: "Akebono AN-4176K (dəst)", unit: "dest", price: 118, country: "Yaponiya" },
  ],
  "Tire Rotation": [
    {
      name: "Təkərlərin yerdəyişməsi (4 təkər)",
      unit: "servis",
      price: 40,
      note: "Balanslaşdırma daxil deyil.",
    },
    { name: "Balanslaşdırma ilə yerdəyişmə", unit: "servis", price: 65 },
  ],
  "Wheel Alignment": [
    { name: "3D ön ox tarazlanması", unit: "servis", price: 55 },
    { name: "3D tam tarazlanma (4 təkər)", unit: "servis", price: 85 },
  ],
  "Battery Replacement": [
    { name: "Varta Blue Dynamic 60Ah", unit: "eded", price: 185, country: "Almaniya" },
    { name: "Bosch S4 70Ah", unit: "eded", price: 210, country: "Almaniya" },
    { name: "Exide Premium 74Ah", unit: "eded", price: 225, country: "Fransa" },
    { name: "Mutlu SFB 65Ah", unit: "eded", price: 155, country: "Türkiyə" },
    { name: "Topla Energy 62Ah", unit: "eded", price: 140, country: "Sloveniya" },
  ],
  "Transmission Oil Change": [
    { name: "ZF Lifeguard 8", unit: "litr", price: 38, country: "Almaniya" },
    { name: "Mobil ATF 3309", unit: "litr", price: 32, country: "ABŞ" },
    { name: "Ravenol ATF Dexron VI", unit: "litr", price: 29, country: "Almaniya" },
    { name: "Liqui Moly ATF 1200", unit: "litr", price: 34, country: "Almaniya" },
  ],
  "Timing Belt Replacement": [
    { name: "Gates K015607XS (dəst)", unit: "dest", price: 245, country: "Belçika" },
    { name: "Continental CT1028K2 (dəst)", unit: "dest", price: 265, country: "Almaniya" },
    { name: "Dayco KTB765 (dəst)", unit: "dest", price: 215, country: "İtaliya" },
    { name: "INA 530 0201 10 (dəst)", unit: "dest", price: 235, country: "Almaniya" },
  ],
  "Suspension Check": [
    { name: "Asqı sisteminin tam yoxlanışı", unit: "servis", price: 70 },
    { name: "Səs və lüft diaqnostikası", unit: "servis", price: 45 },
  ],
  "Engine Diagnostic": [
    { name: "Kompüter diaqnostikası (OBD-II)", unit: "servis", price: 50 },
    { name: "Genişləndirilmiş diaqnostika + hesabat", unit: "servis", price: 90 },
  ],
};
export const PRODUCT_UNITS = [
  { value: "eded", az: "ədəd", en: "piece" },
  { value: "litr", az: "litr", en: "liter" },
  { value: "kq", az: "kq", en: "kg" },
  { value: "metr", az: "metr", en: "meter" },
  { value: "dest", az: "dəst", en: "set" },
  { value: "servis", az: "xidmət", en: "service" },
];
/** Categories where oil series + viscosity are required. */
export const OIL_CATEGORIES = ["Engine Oil Change", "Transmission Oil Change"];
export const VISCOSITY_OPTIONS = [
  "5W-30",
  "5W-40",
  "0W-20",
  "10W-40",
  "0W-30",
  "0W-40",
  "5W-20",
  "10W-30",
  "15W-40",
  "20W-50",
  "5W-50",
  "10W-50",
  "10W-60",
  "15W-50",
  "15W-60",
  "0W-16",
  "15W-30",
  "20W-40",
  "20W-60",
  "0W-12",
  "0W-8",
  "20W-30",
  "25W-40",
  "25W-50",
  "25W-60",
  "5W-60",
  "10W-20",
  "0W-50",
  "0W-60",
  "5W-16",
];
export function isOilCategory(category) {
  return OIL_CATEGORIES.includes(category);
}
/** Full display label for a product (oil products include series & viscosity). */
export function productLabel(p) {
  return [p.name, p.series, p.viscosity].filter(Boolean).join(" ");
}
const listeners = new Set();
function makeId() {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
function toProduct(v) {
  if (typeof v === "string") {
    return { id: makeId(), name: v, unit: "eded", price: 0 };
  }
  if (v && typeof v === "object") {
    const o = v;
    if (!o.name) return null;
    return {
      id: o.id || makeId(),
      name: String(o.name),
      unit: o.unit || "eded",
      price: Number(o.price) || 0,
      imageUrl: o.imageUrl || undefined,
      country: o.country || undefined,
      note: o.note || undefined,
      series: o.series || undefined,
      viscosity: o.viscosity || undefined,
    };
  }
  return null;
}
function normalize(raw) {
  const out = {};
  for (const key of Object.keys(raw)) {
    const list = Array.isArray(raw[key]) ? raw[key] : [];
    out[key] = list.map(toProduct).filter(Boolean);
  }
  return out;
}
function defaults() {
  return normalize(DEFAULT_CATALOG);
}
function read() {
  if (typeof window === "undefined") return defaults();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw);
    return { ...defaults(), ...normalize(parsed) };
  } catch {
    return defaults();
  }
}
function write(c) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(c));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}
export function getCatalog() {
  return read();
}
export function getProductsFor(category) {
  return read()[category] ?? [];
}
/** Find a product by name inside a category. */
export function findProduct(category, name) {
  const n = name.trim().toLowerCase();
  return getProductsFor(category).find((p) => p.name.toLowerCase() === n);
}
/** Price stats for a category — used by the catalog UI. */
export function categoryStats(category) {
  const list = getProductsFor(category);
  const prices = list.map((p) => p.price ?? 0).filter((n) => n > 0);
  const total = prices.reduce((a, b) => a + b, 0);
  return {
    count: list.length,
    min: prices.length ? Math.min(...prices) : 0,
    max: prices.length ? Math.max(...prices) : 0,
    avg: prices.length ? total / prices.length : 0,
  };
}
/** Names only — used by the service completion dropdown. */
export function getBrandsFor(category) {
  return getProductsFor(category).map((p) => productLabel(p));
}
export function addProduct(category, product) {
  const name = product.name.trim();
  if (!name) return;
  const c = read();
  const list = c[category] ?? [];
  c[category] = [...list, { ...product, name, id: makeId() }];
  write(c);
}
export function updateProduct(category, id, patch) {
  const c = read();
  c[category] = (c[category] ?? []).map((p) =>
    p.id === id ? { ...p, ...patch, name: (patch.name ?? p.name).trim() || p.name } : p,
  );
  write(c);
}
export function removeProduct(category, id) {
  const c = read();
  c[category] = (c[category] ?? []).filter((p) => p.id !== id);
  write(c);
}
/** Legacy helpers kept for compatibility. */
export function addBrand(category, name) {
  addProduct(category, { name, unit: "eded", price: 0 });
}
export function removeBrand(category, name) {
  const c = read();
  c[category] = (c[category] ?? []).filter((p) => p.name !== name);
  write(c);
}
export function resetCatalog() {
  write(defaults());
}
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
/**
 * Maps free-form service / package item names (Azerbaijani wording used in the
 * packages and routine-care modules) onto the canonical catalog categories, so
 * the completion form's brand dropdown always finds the products configured in
 * Settings.
 */
const ALIASES = {
  // Engine oil
  "mühərrik yağı": "Engine Oil Change",
  "muherrik yagi": "Engine Oil Change",
  "mühərrik yağı dəyişimi": "Engine Oil Change",
  "motor yağı": "Engine Oil Change",
  // Oil filter
  "mühərrik yağ filtri": "Oil Filter Change",
  "mühərrikin yağ filtri": "Oil Filter Change",
  "yağ filtri": "Oil Filter Change",
  "yağ filteri": "Oil Filter Change",
  "yağ filteri dəyişimi": "Oil Filter Change",
  "yağ filtrinin dəyişimi": "Oil Filter Change",
  // Air filter
  "hava filtri": "Air Filter Change",
  "hava filteri": "Air Filter Change",
  "hava filteri dəyişimi": "Air Filter Change",
  // Cabin filter
  "salon filtri": "Cabin Filter Change",
  "salon (kabin) filtri": "Cabin Filter Change",
  "salon (kabin) filtri dəyişimi": "Cabin Filter Change",
  "təkərlərin düzlənməsi (razval)": "Wheel Alignment",
  "salon filteri": "Cabin Filter Change",
  "salon filteri dəyişimi": "Cabin Filter Change",
  // Fuel filter
  "yanacaq filtri": "Fuel Filter Change",
  "yanacaq filteri": "Fuel Filter Change",
  "yanacaq filteri dəyişimi": "Fuel Filter Change",
  // Fluids
  "tormoz mayesi": "Brake Fluid Change",
  "əyləc mayesi": "Brake Fluid Change",
  "əyləc mayesi dəyişimi": "Brake Fluid Change",
  "əyləc mayesinin dəyişilməsi": "Brake Fluid Change",
  "soyuducu maye / antifriz": "Coolant Check & Change",
  "soyuducu maye": "Coolant Check & Change",
  antifriz: "Coolant Check & Change",
  "transmissiya yağı": "Transmission Oil Change",
  // Misc
  şam: "Spark Plug Replacement",
  şamlar: "Spark Plug Replacement",
  "şam dəyişimi": "Spark Plug Replacement",
  akkumulyator: "Battery Replacement",
  "akkumulyatorun dəyişimi": "Battery Replacement",
  "tormoz diskləri": "Brake Pad Replacement",
  "əyləc qəlibi": "Brake Pad Replacement",
  qayış: "Timing Belt Replacement",
  "aşırıcı kəmər / qrm": "Timing Belt Replacement",
  amortizatorlar: "Suspension Check",
  "asqı sistemi yoxlaması": "Suspension Check",
  "mühərrik fəaliyyəti": "Engine Diagnostic",
  "mühərrik diaqnostikası": "Engine Diagnostic",
};
/** Reverse index: Azerbaijani catalog labels -> canonical category. */
const AZ_TO_CATEGORY = Object.fromEntries(
  Object.entries(CATEGORY_AZ).map(([en, az]) => [az.toLowerCase(), en]),
);
/**
 * Returns the canonical catalog category for any service name, or the input
 * unchanged when no match exists.
 */
export function resolveCategory(name) {
  const raw = (name ?? "").trim();
  if (!raw) return raw;
  if (MAINTENANCE_CATEGORIES.includes(raw)) return raw;
  const key = raw.toLowerCase();
  return AZ_TO_CATEGORY[key] ?? ALIASES[key] ?? raw;
}
