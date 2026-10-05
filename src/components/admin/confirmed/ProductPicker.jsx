import {
  findProduct,
  getProductsFor,
  PRODUCT_UNITS,
  resolveCategory,
} from "@/lib/maintenance-catalog";
import { inputClass } from "./fields";
/** Brand/model select (from the settings catalog) + quantity of the chosen product. */
export function ProductPicker({ svc, lang, onChange }) {
  const category = resolveCategory(svc.name);
  const options = getProductsFor(category).map((p) => p.name);
  const isOther = svc.productBrandMode === "other";
  const az = lang === "az";
  return (
    <div className="space-y-2">
      <div className="text-[12.5px] font-medium">{az ? "Marka / model" : "Brand / model"}</div>

      {options.length === 0 && !isOther ? (
        <input
          type="text"
          value={svc.productBrand}
          onChange={(e) => onChange({ productBrand: e.target.value })}
          placeholder={
            az
              ? "Sazlamalarda bu xidmət üçün marka əlavə edin"
              : "Add brands for this service in Settings"
          }
          className={inputClass}
        />
      ) : (
        <>
          <select
            value={isOther ? "__other__" : svc.productBrand}
            onChange={(e) => {
              const v = e.target.value;
              onChange(
                v === "__other__"
                  ? { productBrandMode: "other", productBrand: "" }
                  : { productBrandMode: "preset", productBrand: v },
              );
            }}
            className={inputClass}
          >
            <option value="">{az ? "Marka seçin…" : "Select brand…"}</option>
            {options.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
            <option value="__other__">
              {az ? "Digər (əl ilə daxil et)" : "Other (enter manually)"}
            </option>
          </select>

          {svc.productBrand && (
            <QtyRow svc={svc} lang={lang} category={category} onChange={onChange} />
          )}

          {isOther && (
            <input
              type="text"
              autoFocus
              value={svc.productBrand}
              onChange={(e) => onChange({ productBrand: e.target.value })}
              placeholder={az ? "Marka adını yaz…" : "Type brand name…"}
              className={inputClass}
            />
          )}
        </>
      )}
    </div>
  );
}
function QtyRow({ svc, lang, category, onChange }) {
  const prod = findProduct(category, svc.productBrand);
  const unit = PRODUCT_UNITS.find((u) => u.value === (prod?.unit ?? "eded"));
  const unitText = unit ? (lang === "az" ? unit.az : unit.en) : "";
  return (
    <div className="flex items-center gap-2">
      <span className="text-[12px] text-muted-foreground">
        {lang === "az" ? "Miqdar" : "Quantity"}
      </span>
      <input
        type="number"
        min={0}
        step="0.5"
        value={svc.qty}
        onChange={(e) => onChange({ qty: e.target.value })}
        className="h-9 w-24 rounded-xl bg-background border border-border px-3 text-[13px] outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
      />
      <span className="text-[12px] text-muted-foreground">{unitText}</span>
    </div>
  );
}
