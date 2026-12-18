import { useState } from "react";
import { Check, ChevronDown, UserX } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { bookingDayHasArrived, bookingDayLabel } from "@/lib/booking-day";
import { useLang } from "./LanguageProvider";
import { useStaffProfile } from "./StaffProfileProvider";
import { CompleteDialog } from "./confirmed/CompleteDialog";
import { NoShowDialog } from "./confirmed/NoShowDialog";
import { MenuItem } from "./confirmed/fields";
export function ConfirmedActions({ booking, notes = [], onStatusChange }) {
  const { t } = useLang();
  const { profile } = useStaffProfile();
  const detailed = (booking.completionMode || profile?.completionMode) === "detailed";
  const dayOpen = bookingDayHasArrived(booking);
  const [mode, setMode] = useState(null);
  const [open, setOpen] = useState(false);
  const close = () => setMode(null);
  const pick = (m) => {
    setOpen(false);
    setMode(m);
  };
  const lockedHint = t("cact.completeLocked").replace("{date}", bookingDayLabel(booking.date));
  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            aria-label={t("act.actions")}
            className="shrink-0 h-9 inline-flex items-center gap-1.5 pl-3 pr-2.5 rounded-full border border-foreground/25 bg-background text-foreground text-[12.5px] font-semibold hover:bg-foreground hover:text-background transition-colors shadow-sm"
          >
            <span className="whitespace-nowrap">{t("act.actions")}</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-56 p-1.5">
          {dayOpen ? (
            <MenuItem
              onClick={() => pick("complete")}
              icon={<Check className="h-4 w-4" />}
              label={t("cact.complete")}
            />
          ) : (
            <LockedComplete label={t("cact.complete")} hint={lockedHint} />
          )}
          <MenuItem
            onClick={() => pick("noshow")}
            icon={<UserX className="h-4 w-4" />}
            label={t("cact.noshow")}
          />
        </PopoverContent>
      </Popover>

      {mode === "complete" && detailed && (
        <CompleteDialog
          booking={booking}
          onClose={close}
          onDone={(body) => onStatusChange?.("completed", body)}
        />
      )}
      {mode === "complete" && !detailed && (
        <CompleteConfirm
          onClose={close}
          onDone={() => {
            toast.success(t("cact.complete"));
            onStatusChange?.("completed");
          }}
        />
      )}
      {mode === "noshow" && (
        <NoShowDialog notes={notes} onClose={close} onDone={(payload) => onStatusChange?.("no_show", payload)} />
      )}
    </>
  );
}
function LockedComplete({ label, hint }) {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            role="button"
            aria-disabled="true"
            tabIndex={0}
            aria-label={`${label}. ${hint}`}
            onClick={(event) => event.preventDefault()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") event.preventDefault();
            }}
            className="flex w-full cursor-not-allowed select-none items-center gap-2.5 rounded-md bg-muted px-2.5 py-2 text-[13px] font-medium text-muted-foreground"
          >
            <Check className="h-4 w-4 shrink-0" />
            {label}
          </span>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-[80] max-w-[min(272px,calc(100vw-24px))] border border-border bg-popover px-3 py-2 text-left text-[12.5px] font-medium leading-snug text-popover-foreground shadow-lg"
        >
          {hint}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
function CompleteConfirm({ onClose, onDone }) {
  const { t } = useLang();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("cact.complete")}</DialogTitle>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <button
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-border text-[13px] font-medium hover:bg-accent transition-colors"
          >
            {t("act.cancel")}
          </button>
          <button
            onClick={() => {
              onDone();
              onClose();
            }}
            className="h-10 px-4 rounded-lg bg-success text-success-foreground text-[13px] font-semibold hover:opacity-90 transition-opacity"
          >
            {t("cact.complete")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
