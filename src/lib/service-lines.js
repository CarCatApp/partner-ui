// Additional service lines the owner can activate and fill with
// products/services + prices: Təmir / Yoxlanış / Alqı-Satqı.
const STORAGE_KEY = "hs_service_lines_v1";
export const LINES = [
  {
    id: "routine",
    az: "Dövri qulluq xidməti",
    en: "Routine maintenance",
    hintAz: "Dövri qulluq üzrə xidmətlər",
    hintEn: "Routine maintenance services",
  },
  {
    id: "repair",
    az: "Təmir xidmətləri",
    en: "Repair services",
    hintAz: "Təmir xidmətləri",
    hintEn: "Repair services",
  },
  {
    id: "inspection",
    az: "Yoxlanış",
    en: "Inspection",
    hintAz: "Diaqnostika və yoxlanış xidmətləri",
    hintEn: "Diagnostics and inspection services",
  },
  {
    id: "trade",
    az: "Alqı-Satqı",
    en: "Trade",
    hintAz: "Avtomobilin alqı və satqı məqsədilə yoxlanılması",
    hintEn: "Vehicle inspection for buying and selling purposes",
  },
];
export function lineLabel(id, az) {
  const l = LINES.find((x) => x.id === id);
  return l ? (az ? l.az : l.en) : id;
}
export const TIERS = [
  { id: "simple", az: "Sadə", en: "Simple" },
  { id: "medium", az: "Nisbətən mürəkkəb", en: "Moderate" },
  { id: "complex", az: "Mürəkkəb", en: "Complex" },
];
export function emptyTiers() {
  return { simple: [], medium: [], complex: [] };
}
function normalizeTiers(v) {
  const out = emptyTiers();
  const raw = v ?? {};
  for (const t of TIERS) {
    const list = raw[t.id];
    if (Array.isArray(list)) {
      out[t.id] = list.map((e) => {
        const it = e ?? {};
        return { id: String(it.id ?? uid()), price: Number(it.price) || 0 };
      });
    }
  }
  return out;
}
function uid() {
  return `li-${Math.random().toString(36).slice(2, 9)}`;
}
const ROUTINE_NAMES = [
  "Mühərrik yağı və filtri dəyişimi",
  "Hava filtri dəyişimi",
  "Salon (kabin) filtri dəyişimi",
  "Təkərlərin balansı və yerdəyişməsi",
  "Təkərlərin düzlənməsi (razval)",
  "Əyləc bəndləri dəyişimi",
  "Əyləc mayesinin dəyişilməsi",
  "Yanacaq filtri dəyişimi",
  "Alışdırma şamları dəyişimi",
  "Soyutma mayesi (antifriz) dəyişimi",
  "Sükan gücləndiricisi mayesi dəyişimi",
  "Transmissiya yağı dəyişimi",
  "Kəmər dəyişimi",
  "Akkumulyator dəyişimi",
  "Təkərlərin dəyişimi",
];
/** Short 3-letter code shown in front of each routine-care service. */
export const ROUTINE_CODES = {
  "Mühərrik yağı və filtri dəyişimi": "MYF",
  "Hava filtri dəyişimi": "HVF",
  "Salon (kabin) filtri dəyişimi": "SLF",
  "Təkərlərin balansı və yerdəyişməsi": "TBY",
  "Təkərlərin düzlənməsi (razval)": "RZV",
  "Əyləc bəndləri dəyişimi": "EBD",
  "Əyləc mayesinin dəyişilməsi": "EMD",
  "Yanacaq filtri dəyişimi": "YNF",
  "Alışdırma şamları dəyişimi": "ASD",
  "Soyutma mayesi (antifriz) dəyişimi": "ANT",
  "Sükan gücləndiricisi mayesi dəyişimi": "SGM",
  "Transmissiya yağı dəyişimi": "TRY",
  "Kəmər dəyişimi": "KMR",
  "Akkumulyator dəyişimi": "AKM",
  "Təkərlərin dəyişimi": "TKD",
};
export const routineCode = (name) => ROUTINE_CODES[name] ?? "";
/** Fixed inspection list offered under the trade (Alqı-Satqı) line. */
export const TRADE_NAMES = [
  "Asqı və Sükan mexanizminin yoxanışı",
  "Mühərrik yoxlanışı",
  "Sürətlər Qutusunun yoxlanışı",
  "Diaqnostika və Elektronikanın yoxlanışı",
  "Elektrik hissələrinin yoxlanışı",
  "Dəmirçi",
  "Rəngsaz",
  "Soyutma sisteminin yoxlanışı",
  "Əyləc sisteminin yoxlanışı",
  "Salondakı avadanlıqların yoxlanılması",
  "Kondisioner sisteminin yoxlanışı",
  "Təkər",
  "Test sürüşü",
  "Sənədlər və tarixçə",
];
const DEFAULTS = {
  routine: {
    active: true,
    items: ROUTINE_NAMES.map((name, i) => ({
      id: `routine-${i + 1}`,
      name,
      kind: "service",
      unit: "xidmət",
      price: 0,
      active: true,
      tiers: emptyTiers(),
    })),
  },
  repair: { active: false, items: [] },
  inspection: { active: false, items: [] },
  trade: {
    active: false,
    items: TRADE_NAMES.map((name, i) => ({
      id: `trade-${i + 1}`,
      name,
      kind: "service",
      unit: "xidmət",
      price: 0,
      active: true,
      tiers: emptyTiers(),
    })),
  },
};
const listeners = new Set();
function read() {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw);
    const base = {
      routine: { active: false, items: [] },
      repair: { active: false, items: [] },
      inspection: { active: false, items: [] },
      trade: { active: false, items: [] },
    };
    for (const l of LINES) {
      const v = parsed?.[l.id];
      const stored = Array.isArray(v?.items)
        ? v.items.map((it) => ({
            id: String(it.id ?? uid()),
            name: String(it.name ?? ""),
            kind: it.kind === "product" ? "product" : "service",
            unit: String(it.unit ?? "ədəd"),
            price: Number(it.price) || 0,
            active: it.active !== false,
            tiers: normalizeTiers(it.tiers),
          }))
        : [];
      // Fixed service lists (routine care, trade inspection) always follow the
      // defaults; only the on/off state (and trade price) comes from storage.
      const items =
        l.id === "routine"
          ? DEFAULTS.routine.items.map((d) => {
              const s = stored.find((x) => x.name === d.name);
              return { ...d, active: s ? s.active : d.active, tiers: s ? s.tiers : emptyTiers() };
            })
          : l.id === "trade"
            ? DEFAULTS.trade.items.map((d) => {
                const s = stored.find((x) => x.name === d.name);
                return { ...d, active: s ? s.active : d.active, price: s ? s.price : d.price };
              })
            : stored;
      base[l.id] = { active: Boolean(v?.active), price: Number(v?.price) || 0, items };
    }
    return base;
  } catch {
    return DEFAULTS;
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
export function getLines() {
  return read();
}
export function setLineActive(id, active) {
  const s = read();
  s[id] = { ...s[id], active };
  write(s);
}
export function setLinePrice(id, price) {
  const s = read();
  s[id] = { ...s[id], price: Math.max(0, Number(price) || 0) };
  write(s);
}
export function addLineItem(id, item) {
  const s = read();
  s[id] = {
    ...s[id],
    items: [...s[id].items, { ...item, id: uid(), active: true, tiers: emptyTiers() }],
  };
  write(s);
}
export function updateLineItem(id, itemId, patch) {
  const s = read();
  s[id] = {
    ...s[id],
    items: s[id].items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
  };
  write(s);
}
export function removeLineItem(id, itemId) {
  const s = read();
  s[id] = { ...s[id], items: s[id].items.filter((it) => it.id !== itemId) };
  write(s);
}
function mapTiers(state, lineId, itemId, tier, fn) {
  return {
    ...state,
    [lineId]: {
      ...state[lineId],
      items: state[lineId].items.map((it) =>
        it.id === itemId ? { ...it, tiers: { ...it.tiers, [tier]: fn(it.tiers[tier] ?? []) } } : it,
      ),
    },
  };
}
export function addTierEntry(lineId, itemId, tier, entry) {
  write(mapTiers(read(), lineId, itemId, tier, (l) => [...l, { ...entry, id: uid() }]));
}
export function updateTierEntry(lineId, itemId, tier, entryId, patch) {
  write(
    mapTiers(read(), lineId, itemId, tier, (l) =>
      l.map((e) => (e.id === entryId ? { ...e, ...patch } : e)),
    ),
  );
}
export function removeTierEntry(lineId, itemId, tier, entryId) {
  write(mapTiers(read(), lineId, itemId, tier, (l) => l.filter((e) => e.id !== entryId)));
}
export function resetLines() {
  write(DEFAULTS);
}
/** Active lines with their active items — usable for queue/slot creation. */
export function activeLineItems() {
  const s = read();
  return LINES.filter((l) => s[l.id].active).map((l) => ({
    line: l.id,
    items: s[l.id].items.filter((it) => it.active),
  }));
}
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
