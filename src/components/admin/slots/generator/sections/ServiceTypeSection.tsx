import { Info, LayoutGrid } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { catalogText } from "@/lib/service-categories";
import { useLang } from "@/components/admin/LanguageProvider";
import { HINTS, ICONS, LABELS, ORDER } from "../constants";
import { SectionHeading } from "../fields";
import type { SlotForm } from "@/components/admin/slots/generator/useSlotForm";
/** A. Service type selection (+ routine sub-options). */
export function ServiceTypeSection({ form }: { form: SlotForm }) {
  const { lang } = useLang();
  const { active, lines, toggleLine } = form;
  return (
    <section className="space-y-3">
      <SectionHeading
        icon={LayoutGrid}
        title="Xidmət növü"
        description="Slotların hansı xidmətlər üçün açılacağını seçin."
      />
      <div className="grid gap-2.5">
        {ORDER.map((id) => {
          const Icon = ICONS[id];
          const isActive = active[id];
          const isOn = lines.includes(id);
          const card = (
            <button
              type="button"
              disabled={!isActive}
              onClick={() => toggleLine(id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg border p-3 text-left transition",
                isActive
                  ? "border-border hover:border-primary/50 hover:bg-muted/40"
                  : "cursor-not-allowed border-dashed border-border opacity-55",
                isOn && "border-primary bg-primary/5",
              )}
            >
              <span
                className={cn(
                  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border",
                  isOn ? "bg-primary/10 text-primary" : "bg-muted/40 text-muted-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">
                  {catalogText(LABELS[id], lang)}
                </span>
                <span className="block truncate text-[13px] text-muted-foreground">
                  {isActive ? catalogText(HINTS[id], lang) : "Xidmətlər bölməsində deaktivdir"}
                </span>
              </span>
              {!isActive && <Info className="h-4 w-4 shrink-0 text-muted-foreground" />}
            </button>
          );
          if (!isActive) {
            return (
              <Tooltip key={id}>
                <TooltipTrigger asChild>
                  <span className="block">{card}</span>
                </TooltipTrigger>
                <TooltipContent>
                  Bu xidmət «Xidmətlər» bölməsində aktivləşdirilməyib.
                </TooltipContent>
              </Tooltip>
            );
          }
          return (
            <div key={id} className="space-y-2">
              {card}
              {id === "routine" && isOn && <RoutinePicker form={form} />}
            </div>
          );
        })}
      </div>
    </section>
  );
}
/** Routine sub-options (packages + individual services) shown under the routine card. */
function RoutinePicker({ form }: { form: SlotForm }) {
  const { routineOptions, routineSel, toggleRoutine } = form;
  return (
    <div className="ml-1 rounded-lg border border-border bg-background p-3">
      <p className="mb-2 text-[13px] font-semibold text-muted-foreground">
        Dövri qulluq alt seçimi (bir və ya bir neçə)
      </p>
      {routineOptions.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">
          «Xidmətlər» bölməsində aktiv paket və ya xidmət yoxdur.
        </p>
      ) : (
        <div className="space-y-3">
          {["package", "service"].map((group) => {
            const items = routineOptions.filter((o) => o.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group} className="space-y-1.5">
                <p className="text-[11px] font-semibold text-muted-foreground">
                  {group === "package" ? "Paketlər" : "Fərdi dövri qulluq xidmətləri"}
                </p>
                {items.map((o) => (
                  <label
                    key={o.key}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-1 hover:bg-background/70"
                  >
                    <Checkbox
                      checked={routineSel.includes(o.key)}
                      onCheckedChange={() => toggleRoutine(o.key)}
                    />
                    <span className="text-[13px] font-medium">{o.label}</span>
                  </label>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
