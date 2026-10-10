import { Lock, LockOpen, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

function capacityLock(slot) {
  if (slot.dayHidden) return "day";
  if (slot.state === "closed") return "hour";
  return null;
}

const LOCK_HINT = {
  day: "Gün bağlıdır",
  hour: "Saat bağlıdır",
};

/** Fixed-width action cluster so button sizes never shift with status changes. */
export function SlotRowActions({ slot: s, onIncrease, onDecrease, onToggle }) {
  const taken = Number.isInteger(s.bookedCount) ? s.bookedCount : s.bookings.length;
  const floor = Math.max(1, taken);
  const lock = capacityLock(s);
  const hint = lock ? LOCK_HINT[lock] : null;
  const stop = (fn) => (e) => {
    e.stopPropagation();
    fn();
  };
  return (
    <div className="flex flex-nowrap items-center justify-end gap-1.5">
      {hint ? (
        <span className="shrink-0 whitespace-nowrap text-[11px] font-medium leading-none text-muted-foreground">
          {hint}
        </span>
      ) : null}

      <div className={cn("relative w-16 shrink-0", lock && "cursor-not-allowed")}>
        <div className="flex w-full items-center overflow-hidden rounded-lg border border-border bg-background shadow-sm">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 w-8 flex-1 rounded-none border-r border-border px-0 hover:bg-muted"
                disabled={lock != null || s.capacity >= 50}
                onClick={lock ? undefined : stop(onIncrease)}
                aria-label="Tutumu artır"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            {lock ? null : (
              <TooltipContent side="top">
                <p>
                  Slot tutumunu artır ({s.capacity} → {Math.min(s.capacity + 1, 50)})
                </p>
              </TooltipContent>
            )}
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 w-8 flex-1 rounded-none px-0 hover:bg-muted"
                disabled={lock != null || s.capacity <= floor}
                onClick={lock ? undefined : stop(onDecrease)}
                aria-label="Tutumu azalt"
              >
                <Minus className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            {lock ? null : (
              <TooltipContent side="top">
                <p>
                  Slot tutumunu azalt ({s.capacity} → {Math.max(s.capacity - 1, floor)})
                </p>
              </TooltipContent>
            )}
          </Tooltip>
        </div>
        {lock ? (
          <div
            className="absolute inset-0 z-10 cursor-not-allowed"
            aria-hidden="true"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          />
        ) : null}
      </div>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            size="sm"
            variant={s.state === "open" ? "outline" : "default"}
            className={cn(
              "h-8 w-14 shrink-0 justify-center gap-1 rounded-lg px-0 text-[11px] shadow-sm",
              s.state === "open" ? "border-border hover:bg-muted" : "hover:opacity-90",
            )}
            onClick={stop(onToggle)}
          >
            {s.state === "open" ? (
              <Lock className="h-3.5 w-3.5" />
            ) : (
              <LockOpen className="h-3.5 w-3.5" />
            )}
            {s.state === "open" ? "Bağla" : "Aç"}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top">
          <p>{s.state === "open" ? "Saatı bağla" : "Saatı aktivləşdir"}</p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
