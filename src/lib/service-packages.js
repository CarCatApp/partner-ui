// Service packages (Hyper Extra only) — activation, package-level pricing,
// per-item on/off and quantity, persisted to localStorage.
const STORAGE_KEY = "hs_service_packages_v5";
export const PACKAGES = [
  {
    id: "hyper",
    name: "Hyper Extra",
    interval: "36 ay / 60 000 km",
    checks: 43,
    defaultPrice: 129,
  },
];
export const GROUP_LABELS = {
  replace: { az: "Dəyişdirmə", en: "Replace" },
  extra: { az: "Əlavə etmə", en: "Top up" },
  inspect: { az: "YOXLANIŞ VƏ DİAQNOZ", en: "Check & diagnose" },
  service: { az: "Servis göstəricisi", en: "Service indicator" },
};
const item = (group, name, _s, _m, _l) => ({
  name,
  group,
  in: { hyper: true },
});
const counted = (group, name, _s, _m, l) => ({
  name,
  group,
  countable: true,
  in: { hyper: true },
  qty: { hyper: l },
});
export const PACKAGE_ITEMS = [
  // A. Dəyişdirmə
  item("replace", "Mühərrik yağı", true, true, true),
  item("replace", "Mühərrikin yağ filtri", true, true, true),
  item("replace", "Hava filtri", false, true, true),
  item("replace", "Yanacaq filtri", false, true, true),
  item("replace", "Salon (kabin) filtri", false, false, true),
  // B. Əlavə etmə
  item("extra", "Şüşəyuyan mayesi", true, true, true),
  item("extra", "Sükan gücləndiricisi mayesi", true, true, true),
  item("extra", "Soyutma mayesi (antifriz)", true, true, true),
  item("extra", "Əyləc mayesi", false, false, true),
  item("extra", "Akkumulyator mayesi", false, false, true),
  // C. YOXLANIŞ VƏ DİAQNOZ
  item("inspect", "AdBlue", true, true, true),
  item("inspect", "Əyləc diskləri", true, true, true),
  item("inspect", "Əyləc boruları və şlanqları", false, true, true),
  item("inspect", "Əyləc supportları", false, true, true),
  item("inspect", "Baraban əyləcləri", false, true, true),
  item("inspect", "Əyləc Qəlibləri", false, true, true),
  item("inspect", "Əl əyləci", false, true, true),
  item("inspect", "Əyləc mayesi", true, true, true),
  item("inspect", "Paylayıcı qayış", true, true, true),
  item("inspect", "İlişmə Muftası", false, true, true),
  item("inspect", "Köməkçi qayışlar", false, true, true),
  item("inspect", "Mühərrik yağı sızmaları", true, true, true),
  item("inspect", "Radiator və antifriz şlanqları", false, false, true),
  item("inspect", "Mühərrikin performansı", false, false, true),
  item("inspect", "Yanacaq sistemi və çəni", true, true, true),
  item("inspect", "Güzgülər", true, true, true),
  item("inspect", "Yanacaq çəninin qapağı", true, true, true),
  item("inspect", "Qapı, kapot və kilidlərin işləməsi", true, true, true),
  item("inspect", "Siqnal", true, true, true),
  item("inspect", "Kondisioner", false, false, true),
  item("inspect", "Amortizatorlar", false, true, true),
  item("inspect", "Təkər (podşipniklər)", true, true, true),
  item("inspect", "Sükan reykası və hissələri", true, true, true),
  item("inspect", "Təkərlərin vəziyyəti və protektoru", true, true, true),
  item("inspect", "Təkər təzyiqi", true, true, true),
  item("inspect", "Təkər boltlarının yoxlanışı", false, false, true),
  item("inspect", "Egzozda tüstü yoxlanışı", true, true, true),
  item("inspect", "Egzoz sistemi", true, true, true),
  item("inspect", "Transmissiya Mayesi", false, false, true),
  item("inspect", "Generator Qayışı", true, true, true),
];
/** Display name for a package (owner override wins over the catalog name). */
export function packageName(id, state) {
  const s = state ?? read();
  const custom = s[id]?.name?.trim();
  return custom || PACKAGES.find((p) => p.id === id).name;
}
export function setPackageName(id, name) {
  const s = read();
  s[id] = { ...s[id], name: name.slice(0, 40) };
  write(s);
}
/** Returns the fixed package-level price. */
export function packageTotal(id, state) {
  const s = state ?? read();
  return s[id].price;
}
const listeners = new Set();
function defaults() {
  return {
    hyper: {
      active: true,
      price: PACKAGES[0].defaultPrice,
      excluded: [],
      custom: [],
      quantities: {},
    },
  };
}
function read() {
  if (typeof window === "undefined") return defaults();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw);
    const base = defaults();
    for (const p of PACKAGES) {
      const v = parsed?.[p.id];
      if (v && typeof v === "object") {
        const quantities = {};
        if (v.quantities && typeof v.quantities === "object") {
          for (const [k, n] of Object.entries(v.quantities)) {
            if (Number.isFinite(Number(n))) quantities[k] = Math.max(0, Math.round(Number(n)));
          }
        }
        const parsedPrice = Number(v.price);
        base[p.id] = {
          active: Boolean(v.active),
          custom: parseCustom(v.custom),
          name: typeof v.name === "string" ? v.name : undefined,
          price: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : p.defaultPrice,
          excluded: Array.isArray(v.excluded)
            ? v.excluded.filter((n) => typeof n === "string")
            : [],
          quantities,
        };
      }
    }
    return base;
  } catch {
    return defaults();
  }
}
function write(state) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }
  listeners.forEach((l) => l());
}
export function getPackages() {
  return read();
}
export function setPackageActive(id, active) {
  const s = read();
  s[id] = { ...s[id], active };
  write(s);
}
export function setPackagePrice(id, price) {
  const s = read();
  s[id] = { ...s[id], price: Math.max(0, Number(price) || 0) };
  write(s);
}
export function resetPackages() {
  write(defaults());
}
/** Normalises persisted custom items (migrates the legacy string[] shape). */
function parseCustom(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const v of raw) {
    if (typeof v === "string") {
      out.push({ id: newId(), group: "replace", az: v, en: v, ru: v });
    } else if (v && typeof v === "object") {
      const o = v;
      const az = typeof o.az === "string" ? o.az : "";
      if (!az) continue;
      out.push({
        id: typeof o.id === "string" && o.id ? o.id : newId(),
        group: ["replace", "extra", "inspect", "service"].includes(o.group) ? o.group : "replace",
        az,
        en: typeof o.en === "string" && o.en ? o.en : az,
        ru: typeof o.ru === "string" && o.ru ? o.ru : az,
      });
    }
  }
  return out;
}
function newId() {
  return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
/** Owner-added custom services live only in the Hyper Extra package. */
const CUSTOM_OWNER = "hyper";
/** Owner-added custom services for a package (optionally filtered by group). */
export function customItems(id, group, state) {
  if (id !== CUSTOM_OWNER) return [];
  const s = state ?? read();
  const list = s[id].custom ?? [];
  return group ? list.filter((it) => it.group === group) : list;
}
const trim = (v) => v.trim().slice(0, 60);
export function addCustomItem(id, data) {
  if (id !== CUSTOM_OWNER) return null;
  const az = trim(data.az);
  if (!az) return null;
  const entry = {
    id: newId(),
    group: data.group,
    az,
    en: trim(data.en ?? "") || az,
    ru: trim(data.ru ?? "") || az,
  };
  const s = read();
  s[CUSTOM_OWNER] = {
    ...s[CUSTOM_OWNER],
    custom: [...(s[CUSTOM_OWNER].custom ?? []), entry],
  };
  write(s);
  return entry;
}
export function updateCustomItem(id, itemId, patch) {
  if (id !== CUSTOM_OWNER) return;
  const s = read();
  const list = (s[id].custom ?? []).map((it) =>
    it.id === itemId
      ? {
          ...it,
          ...patch,
          az: patch.az !== undefined ? trim(patch.az) || it.az : it.az,
          en: patch.en !== undefined ? trim(patch.en) : it.en,
          ru: patch.ru !== undefined ? trim(patch.ru) : it.ru,
        }
      : it,
  );
  s[id] = { ...s[id], custom: list };
  write(s);
}
export function removeCustomItem(id, itemId) {
  if (id !== CUSTOM_OWNER) return;
  const s = read();
  s[id] = {
    ...s[id],
    custom: (s[id].custom ?? []).filter((it) => it.id !== itemId),
    excluded: s[id].excluded.filter((n) => n !== customKey(itemId)),
  };
  write(s);
}
/** Exclusion key for a custom item. */
export const customKey = (itemId) => `custom:${itemId}`;
export function isCustomEnabled(id, itemId, state) {
  if (id !== CUSTOM_OWNER) return false;
  const s = state ?? read();
  return !s[id].excluded.includes(customKey(itemId));
}
export function setCustomEnabled(id, itemId, enabled) {
  if (id !== CUSTOM_OWNER) return;
  const s = read();
  const set = new Set(s[id].excluded);
  if (enabled) set.delete(customKey(itemId));
  else set.add(customKey(itemId));
  s[id] = { ...s[id], excluded: [...set] };
  write(s);
}
/** Default (catalog) inclusion — cannot be exceeded by the service owner. */
export function isDefaultIncluded(id, name) {
  if (PACKAGE_ITEMS.some((it) => it.name === name && it.in[id])) return true;
  if (id !== CUSTOM_OWNER) return false;
  const st = read()[id];
  return (st.custom ?? []).some((it) => it.az === name);
}
/** Effective inclusion: default AND not disabled by the service owner. */
export function isItemEnabled(id, name, state) {
  if (!isDefaultIncluded(id, name)) return false;
  const s = state ?? read();
  return !s[id].excluded.includes(name);
}
/** Turn a default-included service off/on for a package. */
export function setItemEnabled(id, name, enabled) {
  if (!isDefaultIncluded(id, name)) return;
  const s = read();
  const set = new Set(s[id].excluded);
  if (enabled) set.delete(name);
  else set.add(name);
  s[id] = { ...s[id], excluded: [...set] };
  write(s);
}
/** Package column switch for an API service id. Does not consult the mock catalog. */
export function setKeyedEnabled(id, key, enabled) {
  const s = read();
  if (!s[id]) return;
  const set = new Set(s[id].excluded);
  const token = String(key);
  if (enabled) set.delete(token);
  else set.add(token);
  s[id] = { ...s[id], excluded: [...set] };
  write(s);
}
/** Effective quantity for a countable item in a package. */
export function itemQuantity(id, name, state) {
  const meta = PACKAGE_ITEMS.find((it) => it.name === name);
  if (!meta?.countable) return 0;
  const s = state ?? read();
  const override = s[id].quantities[name];
  return Number.isFinite(override) ? override : (meta.qty?.[id] ?? 0);
}
export function setItemQuantity(id, name, qty) {
  const meta = PACKAGE_ITEMS.find((it) => it.name === name);
  if (!meta?.countable) return;
  const s = read();
  const next = Math.max(0, Math.min(99, Math.round(Number(qty) || 0)));
  s[id] = { ...s[id], quantities: { ...s[id].quantities, [name]: next } };
  write(s);
}
/** Items included in a package, in table order (respects owner exclusions). */
export function itemsFor(id) {
  const s = read();
  const base = PACKAGE_ITEMS.filter((it) => it.in[id] && !s[id].excluded.includes(it.name));
  if (id !== CUSTOM_OWNER) return base;
  const extra = (s[CUSTOM_OWNER].custom ?? [])
    .filter((it) => !s[CUSTOM_OWNER].excluded.includes(customKey(it.id)))
    .map((it) => ({
      name: it.az,
      group: it.group,
      in: { hyper: true },
    }));
  return [...base, ...extra];
}
/** Only active packages may be used to create slots / queue. */
export function activePackages() {
  const s = read();
  return PACKAGES.filter((p) => s[p.id].active);
}
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
