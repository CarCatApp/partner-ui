/** Service name → Azerbaijani label + default price, used by the completion form. */
export const SERVICE_AZ = {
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
export const SERVICE_PRICES = {
  "Engine Oil Change": 180,
  "Oil Filter Change": 60,
  "Air Filter Change": 45,
  "Cabin Filter Change": 55,
  "Fuel Filter Change": 90,
  "Brake Fluid Change": 120,
  "Spark Plug Replacement": 140,
  "Coolant Check & Change": 95,
  "Brake Pad Replacement": 220,
  "Tire Rotation": 40,
  "Wheel Alignment": 80,
  "Battery Replacement": 260,
  "Transmission Oil Change": 240,
  "Timing Belt Replacement": 380,
  "Suspension Check": 70,
  "Engine Diagnostic": 50,
};
export const ALL_SERVICES = Object.keys(SERVICE_AZ);
export const serviceLabel = (name, lang) => (lang === "az" ? (SERVICE_AZ[name] ?? name) : name);
export const MONTH_PRESETS = [6, 12, 18, 24];
export const MILEAGE_PRESETS = [5000, 10000, 20000, 50000];
export const todayIso = () => new Date().toISOString().slice(0, 10);
export const addMonths = (iso, months) => {
  const d = iso ? new Date(iso) : new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
};
/** Price minus discount percentage (clamped to 0–100). */
export const finalAmount = (price, discount) => {
  const p = parseFloat(price) || 0;
  const d = Math.min(Math.max(parseFloat(discount) || 0, 0), 100);
  return p - (p * d) / 100;
};
