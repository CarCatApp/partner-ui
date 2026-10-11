import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { customerLabel } from "@/lib/customer-label";
import { bookingMode, slotStatus } from "@/lib/slots/store";
import { STATUS_META } from "./slot-meta";
import { SlotRowActions } from "./SlotRowActions";
export function SlotRow({ slot: s, onOpenDetails, onIncrease, onDecrease, onToggle }) {
  const meta = STATUS_META[slotStatus(s)];
  const taken = Number.isInteger(s.bookedCount) ? s.bookedCount : s.bookings.length;
  const free = Math.max(s.capacity - taken, 0);
  const first = s.bookings[0];
  const extra = s.bookings.length - 1;
  const dim = s.state === "closed" && "opacity-60";
  return (
    <TableRow
      className="align-middle transition-colors data-[clickable=true]:cursor-pointer"
      data-clickable={s.bookings.length > 0}
      onClick={() => s.bookings.length > 0 && onOpenDetails()}
    >
      <TableCell className={cn("px-3 py-2.5", dim)}>
        <span className="block text-[13.5px] font-bold leading-tight tabular-nums">
          {s.start_time} - {s.end_time}
        </span>
      </TableCell>

      <TableCell className={cn("px-3 py-2.5", dim)}>
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1",
              meta.cls,
            )}
          >
            {meta.label}
          </span>
          <span className="whitespace-nowrap text-[12px] font-medium tabular-nums text-muted-foreground">
            {taken} / {s.capacity} tutulub
          </span>
        </div>
      </TableCell>

      <TableCell className={cn("px-3 py-2.5", dim)}>
        <span
          className={cn(
            "whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-semibold ring-1",
            bookingMode(s) === "instant"
              ? "bg-blue-500/10 text-blue-600 ring-blue-500/25 dark:text-blue-400"
              : "bg-pink-500/10 text-pink-600 ring-pink-500/25 dark:text-pink-400",
          )}
        >
          {bookingMode(s) === "instant" ? "Ani" : "Təsdiqli"}
        </span>
      </TableCell>

      <TableCell className={cn("px-2 py-2.5", dim)}>
        {s.bookings.length === 0 ? (
          <span className="text-[12.5px] text-muted-foreground">
            {s.state === "closed" ? "Slot bağlıdır" : `${free} boş yer`}
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 text-[13px] font-semibold">
              {customerLabel(first?.customer_name, first?.phone)}
            </span>
            {first?.vehicle && (
              <span className="rounded-md border border-border px-1.5 py-0.5 text-[11.5px] text-muted-foreground">
                {first.vehicle}
              </span>
            )}
            {extra > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-[12px]"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDetails();
                }}
              >
                <Users className="mr-1 h-3.5 w-3.5" />+{extra} rezervasiya (Bax)
              </Button>
            )}
          </div>
        )}
      </TableCell>

      <TableCell className="px-2 py-2.5 text-right">
        <SlotRowActions
          slot={s}
          onIncrease={onIncrease}
          onDecrease={onDecrease}
          onToggle={onToggle}
        />
      </TableCell>
    </TableRow>
  );
}
