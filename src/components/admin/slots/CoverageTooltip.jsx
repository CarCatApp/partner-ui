import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { coverageInsight, slotCoverage } from "./coverage";
const TONE_BG_CLS = {
  ok: "bg-emerald-50 text-emerald-600 border-emerald-200",
  warn: "bg-amber-50 text-amber-600 border-amber-200",
  bad: "bg-destructive/10 text-destructive border-destructive/20",
};
const TONE_TEXT_CLS = {
  ok: "text-emerald-600",
  warn: "text-amber-600",
  bad: "text-destructive",
};
/** Wraps a service tab/chip and shows how many days of slots remain for it. */
export function CoverageTooltip({ slots, serviceKey, children }) {
  const insight = coverageInsight(slotCoverage(slots, serviceKey));
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side="bottom"
        className="max-w-[270px] rounded-xl border border-border bg-background px-3.5 py-2.5 text-foreground shadow-xl"
      >
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border",
              TONE_BG_CLS[insight.tone],
            )}
          >
            <span className="text-lg font-bold leading-none">{insight.days}</span>
            <span className="text-[9px] font-medium uppercase tracking-wide">gün</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className={cn("text-[12px] font-semibold", TONE_TEXT_CLS[insight.tone])}>
              {insight.title}
            </p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
              {insight.detail}
            </p>
          </div>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
