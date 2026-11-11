import { X } from "lucide-react";
import { uiText } from "@/lib/service-categories";
import { Field, inputClass } from "./fields";
import { money, num, productFinal, productGross } from "./service-catalog";

const errorRing = "border-destructive focus:border-destructive focus:ring-destructive/15";

/**
 * Product on the line: brand/model from Settings (periodic) or free text (one-off).
 * One product max — after pick the select clears; attached row removes with X.
 * Own price / discount % / final triad — separate from the service triad.
 */
export function ProductPicker({ card, goods, goodsById, lang, errors = [], onChange }) {
  const oneOff = card.kind === "one_time" || card.kind === "inspection";
  const isOther = oneOff || card.productMode === "other";
  const good = card.goodId ? goodsById.get(card.goodId) : null;
  const hasProduct = isOther ? !!card.productName.trim() : !!good;
  const locked = card.priceIncluded;
  const tx = (az, en, ru) => uiText(lang, az, en, ru);
  const box = `${inputClass} tabular-nums disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground`;

  const clearProduct = () => {
    onChange({
      productMode: oneOff ? "other" : "preset",
      goodId: null,
      productName: "",
      productAmount: "",
      productDiscount: "",
      productFinalOverride: "",
      qty: "1",
    });
  };

  const pickBrand = (v) => {
    if (v === "__other__") {
      if (isOther) return;
      onChange({
        productMode: "other",
        goodId: null,
        productName: "",
        productAmount: "",
        productDiscount: "",
        productFinalOverride: "",
        qty: "1",
      });
      return;
    }
    if (!v) {
      clearProduct();
      return;
    }
    const id = Number(v);
    if (card.goodId === id) return;
    const brand = goodsById.get(id);
    const qty = card.qty === "" ? 1 : num(card.qty);
    const unit = brand?.price == null ? "" : String(roundMoney(num(brand.price) * qty));
    onChange({
      productMode: "preset",
      goodId: id,
      productName: brand?.name || "",
      productAmount: unit,
      productDiscount: "",
      productFinalOverride: "",
    });
  };

  const onQty = (v) => {
    const patch = { qty: v };
    if (!isOther && good?.price != null) {
      const q = v === "" ? 1 : num(v);
      patch.productAmount = String(roundMoney(num(good.price) * q));
      patch.productFinalOverride = "";
    }
    onChange(patch);
  };

  const onProductFinal = (v) => {
    const gross = productGross({ ...card, productFinalOverride: "" }, goodsById);
    let productDiscount = card.productDiscount;
    if (v === "") productDiscount = "";
    else if (gross > 0) {
      const f = parseFloat(v);
      if (!Number.isNaN(f)) {
        productDiscount = String(Math.round(Math.min(Math.max(((gross - f) / gross) * 100, 0), 100) * 100) / 100);
      }
    }
    onChange({ productFinalOverride: v, productDiscount });
  };

  /** Select stays empty once a preset product is attached; Digər only while name is still blank. */
  const selectValue = isOther && !hasProduct ? "__other__" : "";

  return (
    <div className="space-y-3">
      <div className="text-[12.5px] font-medium">
        {tx("İstifadə olunan məhsul", "Product used", "Использованный товар")}{" "}
        <span className="text-muted-foreground font-normal">
          {tx("(istəyə bağlı)", "(optional)", "(необязательно)")}
        </span>
      </div>

      {!oneOff && (
        <select value={selectValue} onChange={(e) => pickBrand(e.target.value)} className={inputClass}>
          <option value="">{tx("Məhsul seçin…", "Select product…", "Выберите товар…")}</option>
          {goods.map((group) =>
            (group.brands ?? []).length === 0 ? null : (
              <optgroup key={group.id} label={group.title}>
                {group.brands.map((b) => (
                  <option key={b.id} value={b.id} disabled={card.goodId === b.id}>
                    {b.name}
                    {b.price != null ? ` — ${num(b.price).toFixed(2)} ₼` : ""}
                  </option>
                ))}
              </optgroup>
            ),
          )}
          <option value="__other__">
            {tx("Digər (əl ilə daxil et)", "Other (enter manually)", "Другое (вручную)")}
          </option>
        </select>
      )}

      {good && (
        <AttachedRow
          name={card.productName || good.name || ""}
          onRemove={clearProduct}
          removeLabel={tx("Məhsulu sil", "Remove product", "Удалить товар")}
        />
      )}

      {isOther && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={card.productName}
            onChange={(e) => onChange({ productName: e.target.value })}
            placeholder={tx("Məhsulun adı…", "Product name…", "Название товара…")}
            className={`${inputClass} flex-1`}
          />
          {!!card.productName.trim() && (
            <RemoveBtn
              onClick={clearProduct}
              label={tx("Məhsulu sil", "Remove product", "Удалить товар")}
            />
          )}
        </div>
      )}

      {hasProduct && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-muted-foreground">
              {tx("Miqdar", "Quantity", "Количество")}
            </span>
            <input
              type="number"
              min={0}
              step="0.5"
              value={card.qty}
              onChange={(e) => onQty(e.target.value)}
              className="h-9 w-24 rounded-xl bg-background border border-border px-3 text-[13px] outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
            />
            {locked && (
              <span className="text-[12px] text-muted-foreground">
                {tx("· paket qiymətinə daxildir", "· included in the package", "· входит в пакет")}
              </span>
            )}
          </div>

          {!locked && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field
                label={tx("Məhsulun qiyməti (₼)", "Product price (₼)", "Цена товара (₼)")}
                required
              >
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  placeholder="0.00"
                  value={card.productAmount}
                  onChange={(e) =>
                    onChange({ productAmount: e.target.value, productFinalOverride: "" })
                  }
                  className={`${box} ${errors.includes("productAmount") ? errorRing : ""}`}
                />
                {errors.includes("productAmount") && (
                  <div className="mt-1 text-[12px] font-medium text-destructive">
                    {tx("Qiymət mütləqdir.", "Price is required.", "Цена обязательна.")}
                  </div>
                )}
              </Field>
              <Field label={tx("Endirim (%)", "Discount (%)", "Скидка (%)")}>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  placeholder="0"
                  value={card.productDiscount}
                  onChange={(e) =>
                    onChange({ productDiscount: e.target.value, productFinalOverride: "" })
                  }
                  className={`${box} ${errors.includes("productDiscount") ? errorRing : ""}`}
                />
              </Field>
              <Field label={tx("Yekun məbləğ (₼)", "Final amount (₼)", "Итоговая сумма (₼)")}>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  placeholder="0.00"
                  value={
                    card.productFinalOverride !== ""
                      ? card.productFinalOverride
                      : productFinal(card, goodsById).toFixed(2)
                  }
                  onChange={(e) => onProductFinal(e.target.value)}
                  className={`${box} font-semibold ${errors.includes("productFinalOverride") ? errorRing : ""}`}
                />
              </Field>
            </div>
          )}
          {!locked && productGross(card, goodsById) > 0 && (
            <div className="text-[11.5px] text-muted-foreground tabular-nums">
              {tx("Məhsul yekunu", "Product total", "Итого по товару")}:{" "}
              {money(productFinal(card, goodsById))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AttachedRow({ name, onRemove, removeLabel }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5">
      <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-card-foreground">{name}</span>
      <RemoveBtn onClick={onRemove} label={removeLabel} />
    </div>
  );
}

function RemoveBtn({ onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 transition-colors"
    >
      <X className="h-4 w-4" />
    </button>
  );
}

function roundMoney(n) {
  return Math.round(n * 100) / 100;
}
