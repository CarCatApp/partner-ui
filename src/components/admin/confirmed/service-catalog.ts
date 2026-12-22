import type { CompletionGood, CompletionKind } from "@/types/api";

/** One service of the completion form. Amounts and dates are what the inputs hold. */
export interface CompletionCard {
  uid: string;
  /** Added by the staff, not part of the booking. */
  added: boolean;
  kind: CompletionKind;
  offeredServiceId: number | null;
  individualServiceId: number | null;
  title: string;
  groupTitle: string;
  maintenanceCode: string | null;
  priceIncluded: boolean;
  priceMin: number | null;
  priceMax: number | null;
  price: string;
  discount: string;
  finalOverride: string;
  goodId: number | null;
  productMode: "other" | "preset";
  productName: string;
  productUnit: string;
  productAmount: string;
  productDiscount: string;
  productFinalOverride: string;
  qty: string;
  nextDate: string;
  nextDateOff: boolean;
  nextDateOpen: boolean;
  nextMileage: string;
  nextMileageOff: boolean;
  nextMileageOpen: boolean;
  notes: string;
}

export type GoodsById = Map<number, CompletionGood & { heading?: string }>;

/** Picks the text of the current language. */
export type Tx = (az: string, en: string, ru: string) => string;

/** Presets, dates and money math for the completion form. Same formulas as BookingCompletionService. */
export const MONTH_PRESETS = [6, 12, 18, 24];
export const MILEAGE_PRESETS = [5000, 10000, 20000, 50000];

/** Stored as the id. Labels follow the panel language. */
export const PRODUCT_UNITS = [
  { id: "ədəd", az: "ədəd", en: "pcs", ru: "шт" },
  { id: "litr", az: "litr", en: "L", ru: "л" },
  { id: "dəst", az: "dəst", en: "set", ru: "компл." },
  { id: "kq", az: "kq", en: "kg", ru: "кг" },
];

export const todayIso = () => new Date().toISOString().slice(0, 10);

export const addMonths = (iso: string, months: number) => {
  const d = iso ? new Date(iso) : new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
};

/** "" / invalid → 0. Negative values are clamped by the inputs (min=0), not here. */
export const num = (v: string | number | null | undefined) => {
  const n = parseFloat(String(v));
  return Number.isFinite(n) ? n : 0;
};

export const round2 = (n: number) => Math.round(n * 100) / 100;

export const money = (n: number) => `${round2(n).toFixed(2)} ₼`;

/** Price minus discount percentage (clamped to 0–100). */
export const applyPercent = (amount: number, percent: string) => {
  const d = Math.min(Math.max(num(percent), 0), 100);
  return round2(amount - (amount * d) / 100);
};

/** Product total before its own discount. A package line has no product charge. */
export function productGross(card: CompletionCard, goodsById: GoodsById) {
  if (card.priceIncluded) return 0;
  if (card.productAmount !== "") return num(card.productAmount);
  const good = card.goodId ? goodsById.get(card.goodId) : null;
  if (!good || good.price == null) return 0;
  return round2(num(good.price) * (card.qty === "" ? 1 : num(card.qty)));
}

/** @deprecated use productGross */
export function productAmount(card: CompletionCard, goodsById: GoodsById) {
  return productGross(card, goodsById);
}

export function productFinal(card: CompletionCard, goodsById: GoodsById) {
  if (card.priceIncluded) return 0;
  if (card.productFinalOverride !== "") return num(card.productFinalOverride);
  return applyPercent(productGross(card, goodsById), card.productDiscount);
}

export function serviceGross(card: CompletionCard) {
  if (card.priceIncluded) return 0;
  return num(card.price);
}

export function serviceFinal(card: CompletionCard) {
  if (card.priceIncluded) return 0;
  if (card.finalOverride !== "") return num(card.finalOverride);
  return applyPercent(serviceGross(card), card.discount);
}

/** Service + product, before discounts. A package line contributes nothing; its price is the package price. */
export function lineGross(card: CompletionCard, goodsById: GoodsById) {
  return round2(serviceGross(card) + productGross(card, goodsById));
}

/** Discounted service + discounted product. */
export function lineFinal(card: CompletionCard, goodsById: GoodsById) {
  return round2(serviceFinal(card) + productFinal(card, goodsById));
}

/** Visit totals as the mobile "Service summary" shows them. */
export function totals(
  form: { packagePrice: number; cards: CompletionCard[]; discountPercent: string },
  goodsById: GoodsById,
) {
  const pkg = num(form.packagePrice);
  let gross = pkg;
  let net = pkg;
  for (const card of form.cards) {
    gross += lineGross(card, goodsById);
    net += lineFinal(card, goodsById);
  }
  gross = round2(gross);
  net = round2(net);
  const total = applyPercent(net, form.discountPercent);
  return {
    subtotal: gross,
    lineDiscount: round2(gross - net),
    afterLines: net,
    total,
    discount: round2(gross - total),
  };
}
