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
import { errorMessage } from "@/lib/utils";
import type { ServicedGoods } from "@/types/api";
import type { Lang } from "@/types/common";

type Groups = NonNullable<ServicedGoods["groups"]>;
type Brand = NonNullable<Groups[number]["brands"]>[number];

const priceText = (price: number | null | undefined) => (price == null ? "" : String(price));

/** "" → null (no price); otherwise a non-negative number in AZN. */
const parsePrice = (text: string) => {
  if (text.trim() === "") return null;
  const n = parseFloat(text);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

interface PriceInputProps {
  value: string;
  onChange: (value: string) => void;
  lang: Lang;
}

function PriceInput({ value, onChange, lang }: PriceInputProps) {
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
        className="pr-8 tabular-nums"
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        ₼
      </span>
    </div>
  );
}

interface NameRowProps {
  brand: Brand;
  lang: Lang;
  onSave: (name: string, price: number | null) => Promise<void>;
  onRemove: () => Promise<void>;
}

function NameRow({ brand, lang, onSave, onRemove }: NameRowProps) {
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
      <Input value={name} onChange={(e) => setName(e.target.value)} />
      <PriceInput value={price} onChange={setPrice} lang={lang} />
      {dirty ? (
        <Button
          type="button"
          disabled={!name.trim() || (parsed != null && Number.isNaN(parsed))}
          onClick={() => onSave(name.trim(), parsed).catch((err) => toast.error(errorMessage(err)))}
        >
          Saxla
        </Button>
      ) : null}
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="shrink-0"
        onClick={() => onRemove().catch((err) => toast.error(errorMessage(err)))}
        aria-label={name}
      >
        <Trash2 />
      </Button>
    </div>
  );
}

export function ServicedGoodsManager() {
  const { lang, t } = useLang();
  const [groups, setGroups] = useState<Groups>([]);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [priceDrafts, setPriceDrafts] = useState<Record<number, string>>({});
  const [error, setError] = useState("");

  const load = () =>
    fetchServicedGoods()
      .then((body) => {
        setGroups(body?.groups ?? []);
        setError("");
      })
      .catch((err) => setError(errorMessage(err)));

  useEffect(() => {
    load();
  }, []);

  function apply(body: ServicedGoods) {
    setGroups(body?.groups ?? []);
  }

  return (
    <section className="glass space-y-4 rounded-2xl p-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">{t("settings.goods.title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("settings.goods.desc")}</p>
      </div>
      {error ? <p className="text-[13px] font-medium text-destructive">{error}</p> : null}
      <div className="space-y-3">
        {groups.map((group) => (
          <article key={group.id} className="rounded-lg bg-background p-5">
            <h3 className="text-base font-semibold">{group.title}</h3>
            <div className="mt-3 space-y-2">
              {(group.brands ?? []).map((brand) => (
                <NameRow
                  key={brand.id}
                  brand={brand}
                  lang={lang}
                  onSave={(name, price) =>
                    updateServicedGood(group.id, brand.id, name, price).then(apply)
                  }
                  onRemove={() => deleteServicedGood(group.id, brand.id).then(apply)}
                />
              ))}
              <div className="flex items-center gap-2">
                <Input
                  value={drafts[group.id] || ""}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [group.id]: e.target.value }))}
                  placeholder={uiText(lang, "Marka adı…", "Brand name…", "Название марки…")}
                />
                <PriceInput
                  value={priceDrafts[group.id] || ""}
                  onChange={(v) => setPriceDrafts((prev) => ({ ...prev, [group.id]: v }))}
                  lang={lang}
                />
                <Button
                  type="button"
                  size="icon"
                  className="shrink-0"
                  aria-label={t("settings.goods.add")}
                  onClick={() => {
                    const name = (drafts[group.id] || "").trim();
                    const price = parsePrice(priceDrafts[group.id] || "");
                    if (!name || (price != null && Number.isNaN(price))) return;
                    addServicedGood(group.id, name, price)
                      .then((body) => {
                        apply(body);
                        setDrafts((prev) => ({ ...prev, [group.id]: "" }));
                        setPriceDrafts((prev) => ({ ...prev, [group.id]: "" }));
                      })
                      .catch((err) => toast.error(errorMessage(err)));
                  }}
                >
                  <Plus />
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
