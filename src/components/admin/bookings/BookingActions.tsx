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
import { bookingDayHasArrived, bookingDayLabel } from "@/lib/booking-day";
import { CompleteDialog } from "../confirmed/CompleteDialog";
import { useLang } from "../LanguageProvider";
import { useStaffProfile } from "../StaffProfileProvider";
import { ConfirmDialog } from "./ConfirmDialog";
import { ReasonDialog } from "./ReasonDialog";
import { useStaffNotes } from "./useBookings";
import type { Booking, BookingStatus } from "@/lib/bookings/booking";
import type { ChangeStatus } from "@/components/admin/bookings/useBookings";
import type { ComponentType } from "react";
import type { CompletionBody } from "@/types/api";
import type { ButtonProps } from "@/components/ui/button";

interface StepProps {
  onStatusChange: ChangeStatus;
}

/** The step that moves a booking forward, by its current status. */
const NEXT_STEP: Partial<Record<BookingStatus, { status: BookingStatus; labelKey: string }>> = {
  pending: { status: "confirmed", labelKey: "act.confirm" },
  confirmed: { status: "processing", labelKey: "cact.start" },
  processing: { status: "completed", labelKey: "cact.complete" },
};

export const hasNextStep = (booking: Booking) => booking.status in NEXT_STEP;

/** A service can be completed only once the booking day has come. */
export const isTooEarly = (booking: Booking) =>
  booking.status === "processing" && !bookingDayHasArrived(booking);

interface NextStepButtonProps extends Omit<ButtonProps, "disabled" | "onClick"> {
  booking: Booking;
  onStatusChange: ChangeStatus;
}

export function NextStepButton({ booking, onStatusChange, ...buttonProps }: NextStepButtonProps) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const step = NEXT_STEP[booking.status];
  if (!step) return null;

  async function start() {
    setBusy(true);
    await onStatusChange("processing");
    setBusy(false);
  }

  async function confirm() {
    if (await onStatusChange("confirmed")) toast.success(t("bookings.confirmed"));
  }

  return (
    <>
      <Button
        disabled={busy || isTooEarly(booking)}
        onClick={booking.status === "confirmed" ? start : () => setAsking(true)}
        {...buttonProps}
      >
        {t(step.labelKey)}
      </Button>
      {asking && step.status === "confirmed" && (
        <ConfirmDialog booking={booking} onClose={() => setAsking(false)} onDone={confirm} />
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

interface CompleteStepProps {
  booking: Booking;
  onClose: () => void;
  onDone: (body?: CompletionBody) => Promise<boolean>;
}

/** Branches on "detailed" completion fill in the service form, others just confirm. */
function CompleteStep({ booking, onClose, onDone }: CompleteStepProps) {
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

function RejectButton({ onStatusChange }: StepProps) {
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

function NoShowButton({ onStatusChange }: StepProps) {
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

function MoveBackButton({ onStatusChange }: StepProps) {
  const { t } = useLang();
  return (
    <Button size="lg" variant="soft" onClick={() => onStatusChange("ready")}>
      {t("cact.ready")}
    </Button>
  );
}

const OTHER_STEP: Partial<Record<BookingStatus, ComponentType<StepProps>>> = {
  pending: RejectButton,
  confirmed: NoShowButton,
  processing: MoveBackButton,
};

interface BookingActionsProps {
  booking: Booking;
  onStatusChange: ChangeStatus;
}

/**
 * Full set of actions, as the footer of the details panel. Beside the list it stays in view above
 * the chat bar while the page scrolls, and its ::after hides the part of the panel below it.
 */
export function BookingActions({ booking, onStatusChange }: BookingActionsProps) {
  const { t } = useLang();
  const OtherStep = OTHER_STEP[booking.status];
  if (!OtherStep) return null;
  return (
    <footer className="space-y-3 rounded-b-2xl border-t bg-card p-4 xl:sticky xl:bottom-20 xl:after:absolute xl:after:-inset-x-px xl:after:top-full xl:after:h-20 xl:after:bg-background">
      <div className="flex gap-2">
        <NextStepButton
          booking={booking}
          onStatusChange={onStatusChange}
          size="lg"
          className="flex-1"
        />
        <OtherStep onStatusChange={onStatusChange} />
      </div>
      {isTooEarly(booking) && (
        <p className="text-sm text-muted-foreground">
          {t("cact.completeLocked").replace("{date}", bookingDayLabel(booking.date))}
        </p>
      )}
    </footer>
  );
}
