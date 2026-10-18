/** Presets, dates and money math for the completion form. Same formulas as BookingCompletionService. */
export const MONTH_PRESETS = [6, 12, 18, 24];
export const MILEAGE_PRESETS = [5000, 10000, 20000, 50000];

export const todayIso = () => new Date().toISOString().slice(0, 10);

export const addMonths = (iso, months) => {
  const d = iso ? new Date(iso) : new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
};

/** "" / invalid → 0. Negative values are clamped by the inputs (min=0), not here. */
export const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

export const round2 = (n) => Math.round(n * 100) / 100;

export const money = (n) => `${round2(n).toFixed(2)} ₼`;

/** Price minus discount percentage (clamped to 0–100). */
export const applyPercent = (amount, percent) => {
  const d = Math.min(Math.max(num(percent), 0), 100);
  return round2(amount - (amount * d) / 100);
};

/** Product total: manual value, else unit price × qty. Package lines: included → 0. */
export function productAmount(card, goodsById) {
  if (card.priceIncluded) return 0;
  if (card.productAmount !== "") return num(card.productAmount);
  const good = card.goodId ? goodsById.get(card.goodId) : null;
  if (!good || good.price == null) return 0;
  return round2(num(good.price) * (card.qty === "" ? 1 : num(card.qty)));
}

/** Service + product, before discount. */
export function lineGross(card, goodsById) {
  if (card.priceIncluded) return 0;
  return round2(num(card.price) + productAmount(card, goodsById));
}

export function lineFinal(card, goodsById) {
  if (card.priceIncluded) return 0;
  if (card.finalOverride !== "") return num(card.finalOverride);
  return applyPercent(lineGross(card, goodsById), card.discount);
}

/** Visit totals as the mobile "Service summary" shows them. */
export function totals(form, goodsById) {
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
