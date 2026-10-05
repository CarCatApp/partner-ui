import { useEffect, useState } from "react";
import { Crown } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  getLines,
  setLineActive,
  setLinePrice,
  subscribe,
  updateLineItem,
} from "@/lib/service-lines";
function useLinesState() {
  const [state, setState] = useState(() => getLines());
  useEffect(() => {
    setState(getLines());
    return subscribe(() => setState(getLines()));
  }, []);
  return state;
}
export function TradeServices({ az }) {
  const state = useLinesState();
  const trade = state.trade;
  const items = trade.items;
  return (
    <section className="overflow-x-auto">
      <table className="w-full min-w-[600px] table-fixed border-collapse">
        <colgroup>
          <col className="w-[60%]" />
          <col className="w-[40%]" />
        </colgroup>
        <thead className="sticky top-0 z-10 bg-background">
          <tr>
            <th className="bg-background pb-4 pr-4 align-bottom text-left">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                {az ? "Xidmətlər" : "Services"}
              </span>
            </th>
            <th className="bg-background px-1.5 pb-4 align-bottom">
              <div className="flex h-[280px] flex-col items-center gap-2.5 rounded-2xl border border-primary bg-gradient-to-b from-primary/12 to-primary/[0.03] px-3 py-4 text-center shadow-[0_8px_24px_-12px_hsl(var(--primary)/0.45)] ring-2 ring-primary/25">
                <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-primary-foreground">
                  {az ? "Paket" : "Package"}
                </span>

                <div className="flex w-full items-center justify-center gap-1.5">
                  <Crown className="size-4 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 rounded-md border border-primary/25 bg-background/60 px-1 py-0.5 text-[15px] font-semibold tracking-[-0.01em] text-primary">
                    {az ? "Alqı-Satqı" : "Trade"}
                  </span>
                </div>

                <div className="relative w-full max-w-[150px]">
                  <Input
                    type="number"
                    min={0}
                    step="1"
                    value={trade.price ?? 0}
                    onChange={(e) => setLinePrice("trade", Number(e.target.value))}
                    aria-label={az ? "Alqı-Satqı ümumi qiymət" : "Trade total price"}
                    className="h-10 rounded-xl pr-7 text-right text-[19px] font-semibold tabular-nums tracking-[-0.02em] text-primary"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    ₼
                  </span>
                </div>

                <div className="mt-auto flex flex-col items-center gap-1.5 pt-1">
                  <Switch
                    checked={trade.active}
                    onCheckedChange={(v) => setLineActive("trade", v)}
                    aria-label={az ? "Alqı-Satqı aktivləşdir" : "Trade activate"}
                  />
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {trade.active ? (az ? "Aktiv" : "Active") : az ? "Bağlı" : "Off"}
                  </span>
                </div>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className="bg-muted/50">
            <td
              colSpan={2}
              className="border-y border-border px-3 py-2 text-[12px] font-bold uppercase tracking-[0.08em]"
            >
              {az ? "Yoxlanış və diaqnoz" : "Inspection & diagnostics"}
            </td>
          </tr>
          {items.map((it) => (
            <tr key={it.id} className="border-b border-border/60 last:border-b-0 hover:bg-muted/25">
              <td
                className={cn(
                  "py-2.5 pr-4 pl-3 text-[13px] leading-snug",
                  !it.active && "text-muted-foreground line-through",
                )}
              >
                {it.name}
              </td>
              <td className="bg-primary/[0.04] px-1.5 py-2.5 text-center">
                <Switch
                  checked={it.active}
                  onCheckedChange={(v) => updateLineItem("trade", it.id, { active: v })}
                  aria-label={it.name}
                  className="mx-auto"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
