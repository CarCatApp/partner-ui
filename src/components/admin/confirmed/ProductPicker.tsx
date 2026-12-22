import { uiText } from "@/lib/service-categories";
import { Field, emptyTone, inputClass } from "./fields";
import { PRODUCT_UNITS, money, num, productFinal } from "./service-catalog";
import type { CompletionCard } from "@/components/admin/confirmed/service-catalog";
import type { Lang } from "@/types/common";

const errorRing = "border-destructive focus:border-destructive focus:ring-destructive/15";

interface ProductPickerProps {
  card: CompletionCard;
  lang: Lang;
  errors?: string[];
  onChange: (patch: Partial<CompletionCard>) => void;
}

/** Every line, including a package line, types the product by hand. */
export function ProductPicker(props: ProductPickerProps) {
  return <ManualProduct {...props} />;
}

function ManualProduct({ card, lang, errors = [], onChange }: ProductPickerProps) {
  const tx = (az: string, en: string, ru: string) => uiText(lang, az, en, ru);
  const included = card.kind === "package" || card.priceIncluded;
  const nameEmpty = !card.productName.trim();
  const unitEmpty = !card.productUnit;
  const qtyEmpty = card.qty === "" || num(card.qty) <= 0;
  const amountEmpty = card.productAmount === "";
  const box = `${inputClass} tabular-nums`;

  const onProductFinal = (v: string) => {
    const gross = num(card.productAmount);
    let productDiscount = card.productDiscount;
    if (v === "") productDiscount = "";
    else if (gross > 0) {
      const f = parseFloat(v);
      if (!Number.isNaN(f)) {
        productDiscount = String(
          Math.round(Math.min(Math.max(((gross - f) / gross) * 100, 0), 100) * 100) / 100,
        );
      }
    }
    onChange({ productFinalOverride: v, productDiscount });
  };

  return (
    <div className="space-y-3">
      <Field
        label={tx("İstifadə olunan məhsul", "Product used", "Использованный товар")}
        required
        invalid={errors.includes("productName")}
      >
        <input
          type="text"
          value={card.productName}
          onChange={(e) => onChange({ productName: e.target.value })}
          placeholder={tx("Məhsulun adı…", "Product name…", "Название товара…")}
          className={`${inputClass} ${emptyTone(nameEmpty, errors.includes("productName"))} ${
            errors.includes("productName") ? errorRing : ""
          }`}
        />
        {errors.includes("productName") && (
          <div className="mt-1 text-[12px] font-medium text-destructive">
            {tx(
              "Məhsul adı mütləqdir.",
              "Product name is required.",
              "Название товара обязательно.",
            )}
          </div>
        )}
      </Field>

      <div className="flex flex-wrap items-start gap-3">
        <Field
          label={tx("Miqdar", "Quantity", "Количество")}
          required
          invalid={errors.includes("qty")}
        >
          <input
            type="number"
            min={0}
            step="0.5"
            value={card.qty}
            onChange={(e) => onChange({ qty: e.target.value })}
            className={`h-11 w-28 rounded-xl border border-border px-3 text-[13px] outline-none tabular-nums focus:ring-2 focus:ring-primary/15 ${emptyTone(
              qtyEmpty,
              errors.includes("qty"),
            )} ${qtyEmpty ? "" : "bg-background text-foreground"} ${errors.includes("qty") ? errorRing : ""}`}
          />
          {errors.includes("qty") && (
            <div className="mt-1 text-[12px] font-medium text-destructive">
              {tx("Miqdar daxil edin.", "Enter the quantity.", "Укажите количество.")}
            </div>
          )}
        </Field>
        <Field label={tx("Vahid", "Unit", "Ед.")} required invalid={errors.includes("productUnit")}>
          <select
            value={card.productUnit}
            onChange={(e) => onChange({ productUnit: e.target.value })}
            className={`h-11 w-32 rounded-xl border border-border px-3 text-[13px] outline-none focus:ring-2 focus:ring-primary/15 ${emptyTone(
              unitEmpty,
              errors.includes("productUnit"),
            )} ${unitEmpty ? "" : "bg-background text-foreground"} ${
              errors.includes("productUnit") ? errorRing : ""
            }`}
          >
            <option value="">{tx("Seçin", "Select", "Выбор")}</option>
            {PRODUCT_UNITS.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {uiText(lang, unit.az, unit.en, unit.ru)}
              </option>
            ))}
          </select>
          {errors.includes("productUnit") && (
            <div className="mt-1 text-[12px] font-medium text-destructive">
              {tx("Vahid seçin.", "Select a unit.", "Выберите единицу.")}
            </div>
          )}
        </Field>
      </div>

      {!included && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field
              label={tx(
                "Cəmi məhsul qiyməti (₼)",
                "Total product price (₼)",
                "Общая цена товара (₼)",
              )}
              required
              invalid={errors.includes("productAmount")}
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
                className={`${box} ${emptyTone(amountEmpty, errors.includes("productAmount"))} ${
                  errors.includes("productAmount") ? errorRing : ""
                }`}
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
                    : productFinal(card, new Map()).toFixed(2)
                }
                onChange={(e) => onProductFinal(e.target.value)}
                className={`${box} font-semibold ${errors.includes("productFinalOverride") ? errorRing : ""}`}
              />
            </Field>
          </div>
          {num(card.productAmount) > 0 && (
            <div className="text-[11.5px] text-muted-foreground tabular-nums">
              {tx("Məhsul yekunu", "Product total", "Итого по товару")}:{" "}
              {money(productFinal(card, new Map()))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
