import { uiText } from "@/lib/service-categories";
import { inputClass } from "./fields";
import { money, num, productAmount } from "./service-catalog";

/**
 * Product used on the line: a brand from Settings → "Xidmətlərə uyğun marka və model" (with its unit price)
 * or a free-text product. Package lines: the product is recorded but its price is included in the package.
 */
export function ProductPicker({ card, goods, goodsById, lang, onChange }) {
  const isOther = card.productMode === "other";
  const good = card.goodId ? goodsById.get(card.goodId) : null;
  const tx = (az, en, ru) => uiText(lang, az, en, ru);
  return (
    <div className="space-y-2">
      <div className="text-[12.5px] font-medium">
        {tx("İstifadə olunan məhsul", "Product used", "Использованный товар")}{" "}
        <span className="text-muted-foreground font-normal">
          {tx("(istəyə bağlı)", "(optional)", "(необязательно)")}
        </span>
      </div>
      <select
        value={isOther ? "__other__" : (card.goodId ?? "")}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "__other__")
            onChange({ productMode: "other", goodId: null, productAmount: "" });
          else
            onChange({
              productMode: "preset",
              goodId: v ? Number(v) : null,
              productName: "",
              productAmount: "",
            });
        }}
        className={inputClass}
      >
        <option value="">{tx("Məhsul seçin…", "Select product…", "Выберите товар…")}</option>
        {goods.map((group) =>
          (group.brands ?? []).length === 0 ? null : (
            <optgroup key={group.id} label={group.title}>
              {group.brands.map((b) => (
                <option key={b.id} value={b.id}>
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

      {isOther && (
        <input
          type="text"
          value={card.productName}
          onChange={(e) => onChange({ productName: e.target.value })}
          placeholder={tx("Məhsulun adı…", "Product name…", "Название товара…")}
          className={inputClass}
        />
      )}

      {(good || (isOther && card.productName.trim())) && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-muted-foreground">
            {tx("Miqdar", "Quantity", "Количество")}
          </span>
          <input
            type="number"
            min={0}
            step="0.5"
            value={card.qty}
            onChange={(e) => onChange({ qty: e.target.value })}
            className="h-9 w-24 rounded-xl bg-background border border-border px-3 text-[13px] outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
          />
          {isOther && !card.priceIncluded && (
            <>
              <span className="text-[12px] text-muted-foreground">
                {tx("Məbləğ (₼)", "Amount (₼)", "Сумма (₼)")}
              </span>
              <input
                type="number"
                min={0}
                inputMode="decimal"
                placeholder="0.00"
                value={card.productAmount}
                onChange={(e) => onChange({ productAmount: e.target.value })}
                className="h-9 w-28 rounded-xl bg-background border border-border px-3 text-[13px] tabular-nums outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
              />
            </>
          )}
          {!isOther && (
            <span className="text-[12px] text-muted-foreground tabular-nums">
              {card.priceIncluded
                ? tx("· paket qiymətinə daxildir", "· included in the package", "· входит в пакет")
                : good?.price == null
                  ? tx(
                      "· qiymət sazlamalarda yoxdur",
                      "· no price in Settings",
                      "· нет цены в настройках",
                    )
                  : `× ${num(good.price).toFixed(2)} ₼ = ${money(productAmount(card, goodsById))}`}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
