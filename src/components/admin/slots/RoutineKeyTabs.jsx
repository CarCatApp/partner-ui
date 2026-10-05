import { serviceLabel } from "./labels";
import { routineKeyColor } from "./slot-meta";
import { CoverageTooltip } from "./CoverageTooltip";
import { coverageInsight, slotCoverage } from "./coverage";
function coverageTone(tone) {
  if (tone === "bad") return "bg-destructive/10 text-destructive border-destructive/20";
  if (tone === "warn") return "bg-amber-50 text-amber-600 border-amber-200";
  return "bg-emerald-50 text-emerald-600 border-emerald-200";
}
export function RoutineKeyTabs({ keys, value, slots, onChange }) {
  if (keys.length === 0) {
    return (
      <p className="text-[12.5px] text-muted-foreground">
        Dövri qulluq üzrə hələ slot yaradılmayıb.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {keys.map((k) => {
        const theme = routineKeyColor(k);
        const isActive = value === k;
        const insight = coverageInsight(slotCoverage(slots, k));
        return (
          <CoverageTooltip key={k} slots={slots} serviceKey={k}>
            <button
              type="button"
              onClick={() => onChange(k)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                isActive
                  ? (theme?.active ?? "border-primary bg-primary/10 text-primary")
                  : (theme?.inactive ?? "border-border text-muted-foreground hover:text-foreground")
              }`}
            >
              {theme && <span className={`h-2 w-2 rounded-full ${theme.dot}`} />}
              <span className="truncate max-w-[160px]">{serviceLabel(k)}</span>
              <span
                className={`ml-0.5 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 rounded-full border text-[10px] font-bold tabular-nums ${coverageTone(insight.tone)}`}
                aria-label={`${insight.days} gün üçün növbə`}
              >
                {insight.days}
              </span>
            </button>
          </CoverageTooltip>
        );
      })}
    </div>
  );
}
