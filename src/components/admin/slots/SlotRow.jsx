import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useLang } from "@/components/admin/LanguageProvider";

const MAX_PLACES = 50;
const MAX_BARS = 8;

/** One bar per place, dark when booked. */
function PlaceBars({ booked, capacity }) {
  return (
    <span aria-hidden className="hidden gap-1 sm:flex">
      {Array.from({ length: Math.min(capacity, MAX_BARS) }, (_, i) => (
        <span
          key={i}
          className={cn("h-1.5 w-5 rounded-full", i < booked ? "bg-primary" : "bg-input")}
        />
      ))}
    </span>
  );
}

function PlaceStepper({ slot, onChange }) {
  const { t } = useLang();
  const locked = slot.dayHidden || !slot.open;
  const fewest = Math.max(1, slot.booked);
  return (
    <div
      role="group"
      aria-label={`${t("slots.places")}, ${slot.start}`}
      className="flex w-36 items-center justify-between rounded-full bg-background"
    >
      <Button
        size="icon"
        variant="ghost"
        aria-label={t("slots.fewer")}
        disabled={locked || slot.capacity <= fewest}
        onClick={() => onChange(-1)}
      >
        <Minus />
      </Button>
      <span className="text-[15px] font-semibold tabular-nums">{slot.capacity}</span>
      <Button
        size="icon"
        variant="ghost"
        aria-label={t("slots.more")}
        disabled={locked || slot.capacity >= MAX_PLACES}
        onClick={() => onChange(1)}
      >
        <Plus />
      </Button>
    </div>
  );
}

export function SlotRow({ slot, onCapacity, onToggle }) {
  const { t } = useLang();
  const { booked, capacity, open } = slot;
  const state = !open
    ? t(slot.dayHidden ? "slots.dayClosed" : "slots.closed")
    : booked >= capacity
      ? t("slots.full")
      : t("slots.booked").replace("{n}", booked).replace("{total}", capacity);
  return (
    <li
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 border-t border-border px-3 py-3 md:grid-cols-[120px_minmax(0,1fr)_140px_auto_auto] md:py-2",
        !open && "text-muted-foreground",
      )}
    >
      <span className="text-base font-semibold tabular-nums">
        {slot.start}–{slot.end}
      </span>
      <span className="col-start-1 row-start-2 flex items-center gap-3.5 text-sm md:col-start-auto md:row-start-auto">
        {open && <PlaceBars booked={booked} capacity={capacity} />}
        {state}
      </span>
      <span className="col-start-1 row-start-3 text-sm text-muted-foreground md:col-start-auto md:row-start-auto">
        {t(slot.mode === "instant" ? "mode.instant" : "mode.approval")}
      </span>
      <div className="col-start-2 row-span-2 row-start-2 md:col-start-auto md:row-span-1 md:row-start-auto">
        <PlaceStepper slot={slot} onChange={onCapacity} />
      </div>
      <Switch
        checked={open}
        onCheckedChange={onToggle}
        aria-label={`${t("slots.open")}, ${slot.start}`}
        className="col-start-2 row-start-1 justify-self-end md:col-start-auto md:row-start-auto"
      />
    </li>
  );
}
