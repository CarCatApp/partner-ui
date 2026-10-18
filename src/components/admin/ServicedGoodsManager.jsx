import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang } from "./LanguageProvider";
import {
  addServicedGood,
  deleteServicedGood,
  fetchServicedGoods,
  updateServicedGood,
} from "@/lib/staff-catalog";
import { uiText } from "@/lib/service-categories";

const priceText = (price) => (price == null ? "" : String(price));

/** "" → null (no price); otherwise a non-negative number in AZN. */
const parsePrice = (text) => {
  if (text.trim() === "") return null;
  const n = parseFloat(text);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

function PriceInput({ value, onChange, lang }) {
  return (
    <div className="relative w-32 shrink-0">
      <Input
        type="number"
        min={0}
        step="0.01"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={uiText(lang, "Qiymət", "Price", "Цена")}
        className="h-9 pr-7 text-[13px] tabular-nums"
      />
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] text-muted-foreground">₼</span>
    </div>
  );
}

function NameRow({ brand, lang, onSave, onRemove }) {
  const [name, setName] = useState(brand.name || "");
  const [price, setPrice] = useState(priceText(brand.price));
  useEffect(() => {
    setName(brand.name || "");
    setPrice(priceText(brand.price));
  }, [brand.id, brand.name, brand.price]);
  const parsed = parsePrice(price);
  const dirty = name.trim() !== (brand.name || "") || price !== priceText(brand.price);
  return (
    <div className="flex items-center gap-2">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="h-9 text-[13px]"
      />
      <PriceInput value={price} onChange={setPrice} lang={lang} />
      {dirty ? (
        <Button
          type="button"
          size="sm"
          className="h-9"
          disabled={!name.trim() || Number.isNaN(parsed)}
          onClick={() => onSave(name.trim(), parsed).catch((err) => toast.error(err.message || ""))}
        >
          Saxla
        </Button>
      ) : null}
      <button
        type="button"
        onClick={() => onRemove().catch((err) => toast.error(err.message || ""))}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground"
        aria-label={name}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function ServicedGoodsManager() {
  const { lang, t } = useLang();
  const [groups, setGroups] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [priceDrafts, setPriceDrafts] = useState({});
  const [error, setError] = useState("");

  const load = () =>
    fetchServicedGoods()
      .then((body) => {
        setGroups(body?.groups ?? []);
        setError("");
      })
      .catch((err) => setError(err.message || ""));

  useEffect(() => {
    load();
  }, []);

  function apply(body) {
    setGroups(body?.groups ?? []);
  }

  return (
    <section className="glass space-y-4 rounded-2xl border border-border bg-card p-6 text-card-foreground">
      <div>
        <h2 className="text-[14.5px] font-semibold tracking-tight">{t("settings.goods.title")}</h2>
        <p className="mt-0.5 text-[12px] text-muted-foreground">{t("settings.goods.desc")}</p>
      </div>
      {error ? <p className="text-[13px] font-medium text-destructive">{error}</p> : null}
      <div className="space-y-3">
        {groups.map((group) => (
          <article key={group.id} className="rounded-xl border border-border bg-background p-4">
            <h3 className="text-[13px] font-semibold">{group.title}</h3>
            <div className="mt-3 space-y-2">
              {(group.brands ?? []).map((brand) => (
                <NameRow
                  key={brand.id}
                  brand={brand}
                  lang={lang}
                  onSave={(name, price) => updateServicedGood(group.id, brand.id, name, price).then(apply)}
                  onRemove={() => deleteServicedGood(group.id, brand.id).then(apply)}
                />
              ))}
              <div className="flex items-center gap-2">
                <Input
                  value={drafts[group.id] || ""}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [group.id]: e.target.value }))}
                  placeholder={uiText(lang, "Marka adı…", "Brand name…", "Название марки…")}
                  className="h-9 text-[13px]"
                />
                <PriceInput
                  value={priceDrafts[group.id] || ""}
                  onChange={(v) => setPriceDrafts((prev) => ({ ...prev, [group.id]: v }))}
                  lang={lang}
                />
                <button
                  type="button"
                  aria-label={t("settings.goods.add")}
                  onClick={() => {
                    const name = (drafts[group.id] || "").trim();
                    const price = parsePrice(priceDrafts[group.id] || "");
                    if (!name || Number.isNaN(price)) return;
                    addServicedGood(group.id, name, price)
                      .then((body) => {
                        apply(body);
                        setDrafts((prev) => ({ ...prev, [group.id]: "" }));
                        setPriceDrafts((prev) => ({ ...prev, [group.id]: "" }));
                      })
                      .catch((err) => toast.error(err.message || ""));
                  }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
