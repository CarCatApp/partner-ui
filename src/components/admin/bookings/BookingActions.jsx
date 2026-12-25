import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { bookingDayHasArrived, bookingDayLabel } from "@/lib/booking-day";
import { cn } from "@/lib/utils";
import { CompleteDialog } from "../confirmed/CompleteDialog";
import { useLang } from "../LanguageProvider";
import { useStaffProfile } from "../StaffProfileProvider";
import { ConfirmDialog } from "./ConfirmDialog";
import { ReasonDialog } from "./ReasonDialog";
import { useStaffNotes } from "./useBookings";

/** The step that moves a booking forward, by its current status. */
const NEXT_STEP = {
  pending: { status: "confirmed", labelKey: "act.confirm" },
  confirmed: { status: "processing", labelKey: "cact.start" },
  processing: { status: "completed", labelKey: "cact.complete" },
};

export const hasNextStep = (booking) => booking.status in NEXT_STEP;

/** A service can be completed only once the booking day has come. */
export const isTooEarly = (booking) =>
  booking.status === "processing" && !bookingDayHasArrived(booking);

/** Start stays frozen until the booking day (Asia/Baku) has arrived. */
export const isStartTooEarly = (booking) =>
  booking.status === "confirmed" && !bookingDayHasArrived(booking);

function lockedHint(booking, t) {
  const date = bookingDayLabel(booking.date);
  if (isStartTooEarly(booking)) return t("cact.startLocked").replace("{date}", date);
  if (isTooEarly(booking)) return t("cact.completeLocked").replace("{date}", date);
  return "";
}

export function NextStepButton({ booking, onStatusChange, className, ...buttonProps }) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const step = NEXT_STEP[booking.status];
  if (!step) return null;

  const hint = lockedHint(booking, t);

  async function start() {
    setBusy(true);
    const ok = await onStatusChange("processing");
    setBusy(false);
    if (ok) setAsking(false);
  }

  async function confirm() {
    if (await onStatusChange("confirmed")) toast.success(t("bookings.confirmed"));
  }

  const button = (
    <Button
      disabled={busy || Boolean(hint)}
      onClick={() => setAsking(true)}
      className={hint ? cn("w-full", className) : className}
      {...buttonProps}
    >
      {t(step.labelKey)}
    </Button>
  );

  return (
    <>
      {hint ? (
        <TooltipProvider delayDuration={120}>
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                tabIndex={0}
                aria-label={hint}
                className={cn("inline-flex max-w-full cursor-not-allowed", className)}
              >
                {button}
              </span>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs text-left leading-snug">
              {hint}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ) : (
        button
      )}
      {asking && step.status === "confirmed" && (
        <ConfirmDialog booking={booking} onClose={() => setAsking(false)} onDone={confirm} />
      )}
      {asking && step.status === "processing" && (
        <AlertDialog open onOpenChange={(open) => !open && setAsking(false)}>
          <AlertDialogContent className="max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle>{t("cact.startAsk")}</AlertDialogTitle>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.no")}</AlertDialogCancel>
              <AlertDialogAction
                disabled={busy}
                onClick={(event) => {
                  event.preventDefault();
                  start();
                }}
              >
                {t("common.yes")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {asking && step.status === "completed" && (
        <CompleteStep
          booking={booking}
          onClose={() => setAsking(false)}
          onDone={(body) => onStatusChange("completed", body)}
        />
      )}
    </>
  );
}

/** Branches on "detailed" completion fill in the service form, others just confirm. */
function CompleteStep({ booking, onClose, onDone }) {
  const { t } = useLang();
  const { profile } = useStaffProfile();
  if ((booking.completionMode || profile?.completionMode) === "detailed") {
    return <CompleteDialog booking={booking} onClose={onClose} onDone={onDone} />;
  }
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("comp.title")}?</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.back")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={async () => {
              if (await onDone()) toast.success(t("bookings.completed"));
            }}
          >
            {t("cact.complete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function RejectButton({ onStatusChange }) {
  const { t } = useLang();
  const notes = useStaffNotes("reject");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" variant="danger" onClick={() => setOpen(true)}>
        {t("act.reject")}
      </Button>
      {open && (
        <ReasonDialog
          title={t("reject.title")}
          description={t("reject.desc")}
          submitLabel={t("reject.cta")}
          notes={notes}
          onClose={() => setOpen(false)}
          onSubmit={(payload) => onStatusChange("canceled", payload)}
        />
      )}
    </>
  );
}

function NoShowButton({ onStatusChange }) {
  const { t } = useLang();
  const notes = useStaffNotes("no_show");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" variant="danger" onClick={() => setOpen(true)}>
        {t("cact.noshow")}
      </Button>
      {open && (
        <ReasonDialog
          title={t("ns.title")}
          description={t("ns.desc")}
          submitLabel={t("ns.cta")}
          notes={notes}
          onClose={() => setOpen(false)}
          onSubmit={(payload) => onStatusChange("no_show", payload)}
        />
      )}
    </>
  );
}

/** Same reason window as ready no-show: catalogue titles, manual text, reason required. */
function RefuseButton({ onStatusChange }) {
  const { t } = useLang();
  const notes = useStaffNotes("no_show");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" variant="danger" onClick={() => setOpen(true)}>
        {t("cact.refuse")}
      </Button>
      {open && (
        <ReasonDialog
          title={t("cact.refuse")}
          description={t("ns.desc")}
          submitLabel={t("cact.refuse")}
          notes={notes}
          onClose={() => setOpen(false)}
          onSubmit={(payload) => onStatusChange("refused", payload)}
        />
      )}
    </>
  );
}

const OTHER_STEP = { pending: RejectButton, confirmed: NoShowButton, processing: RefuseButton };

/**
 * Full set of actions, as the footer of the details panel. Beside the list it stays in view above
 * the chat bar while the page scrolls, and its ::after hides the part of the panel below it.
 */
export function BookingActions({ booking, onStatusChange }) {
  const { t } = useLang();
  const OtherStep = OTHER_STEP[booking.status];
  if (!OtherStep && !hasNextStep(booking)) return null;
  return (
    <footer className="space-y-3 rounded-b-2xl border-t bg-card p-4 xl:sticky xl:bottom-20 xl:after:absolute xl:after:-inset-x-px xl:after:top-full xl:after:h-20 xl:after:bg-background">
      <div className="flex gap-2">
        <NextStepButton
          booking={booking}
          onStatusChange={onStatusChange}
          size="lg"
          className="flex-1"
        />
        {OtherStep && <OtherStep onStatusChange={onStatusChange} />}
      </div>
      {isStartTooEarly(booking) && (
        <p className="text-sm text-muted-foreground">
          {t("cact.startLocked").replace("{date}", bookingDayLabel(booking.date))}
        </p>
      )}
      {isTooEarly(booking) && (
        <p className="text-sm text-muted-foreground">
          {t("cact.completeLocked").replace("{date}", bookingDayLabel(booking.date))}
        </p>
      )}
    </footer>
  );
}
