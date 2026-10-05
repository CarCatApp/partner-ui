import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { TIERS, addTierEntry, removeTierEntry, updateTierEntry } from "@/lib/service-lines";
const TIER_STYLE = {
  simple: {
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  medium: {
    badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  complex: {
    badge: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500",
  },
};
function TierRow({ lineId, item, tier, az }) {
  const list = item.tiers?.[tier.id] ?? [];
  const style = TIER_STYLE[tier.id];
  const [price, setPrice] = useState("");
  const add = () => {
    const p = Number(price);
    if (!price || isNaN(p) || p < 0) return;
    addTierEntry(lineId, item.id, tier.id, { price: p });
    setPrice("");
  };
  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <div className="flex items-center gap-2">
        <span className={cn("size-1.5 rounded-full", style.dot)} />
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          {az ? tier.az : tier.en}
        </span>
        <span className="ml-auto text-xs text-muted-foreground">
          {list.length} {az ? "qiymət" : "prices"}
        </span>
      </div>

      {list.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {list.map((e) => (
            <li
              key={e.id}
              className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2 py-1"
            >
              <div className="relative w-24">
                <Input
                  type="number"
                  min={0}
                  value={e.price === 0 ? "" : String(e.price)}
                  placeholder="0"
                  onChange={(ev) =>
                    updateTierEntry(lineId, item.id, tier.id, e.id, {
                      price: Number(ev.target.value) || 0,
                    })
                  }
                  className="h-7 border-0 bg-transparent p-0 pr-5 text-right text-sm tabular-nums focus-visible:ring-0"
                />
                <span className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  ₼
                </span>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-6 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => removeTierEntry(lineId, item.id, tier.id, e.id)}
                aria-label={az ? "Sil" : "Remove"}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex items-center gap-2">
        <div className="relative w-36">
          <Input
            type="number"
            min={0}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder={az ? "Qiymət" : "Price"}
            className="h-11 rounded-xl pr-8 text-[15px] tabular-nums"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
            ₼
          </span>
        </div>
        <Button
          type="button"
          className="h-11 shrink-0 gap-1.5 rounded-xl px-4 text-sm font-semibold"
          onClick={add}
        >
          <Plus className="size-4" />
          {az ? "Əlavə et" : "Add"}
        </Button>
      </div>
    </div>
  );
}
export function ServiceLineTiers({ lineId, item, az }) {
  return (
    <div className="space-y-2">
      {TIERS.map((t) => (
        <TierRow key={t.id} lineId={lineId} item={item} tier={t} az={az} />
      ))}
    </div>
  );
}
