import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { addMinutes, formatDateLabel } from "@/lib/bookings/format";
import { customerLabel } from "@/lib/customer-label";
import { useLang } from "../LanguageProvider";
import type { Booking } from "@/lib/bookings/booking";

/** Also filled from a new-booking card, which can miss some of it. */
type ConfirmedBooking = Pick<Booking, "date" | "time" | "minutes"> &
  Partial<Pick<Booking, "customerName" | "phone" | "brand" | "model">>;

const CHECKS = ["confirm.check1", "confirm.check2"];

interface ConfirmDialogProps {
  booking: ConfirmedBooking;
  onClose: () => void;
  onDone: () => void;
}

/** Staff tick both checks before a booking is accepted. */
export function ConfirmDialog({ booking, onClose, onDone }: ConfirmDialogProps) {
  const { t, lang } = useLang();
  const [checked, setChecked] = useState<string[]>([]);
  const rows = [
    [t("resch.customer"), customerLabel(booking.customerName, booking.phone)],
    [t("resch.vehicle"), `${booking.brand} ${booking.model}`],
    [t("resch.curDate"), formatDateLabel(booking.date, lang)],
    [
      t("resch.curTime"),
      booking.time && `${booking.time}–${addMinutes(booking.time, booking.minutes)}`,
    ],
  ];

  const toggle = (key: string) =>
    setChecked((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("confirm.title")}</DialogTitle>
          <DialogDescription>{t("confirm.desc")}</DialogDescription>
        </DialogHeader>
        <dl className="space-y-1.5 rounded-lg bg-background p-4 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="truncate font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div>
          {CHECKS.map((key) => (
            <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
              <Checkbox checked={checked.includes(key)} onCheckedChange={() => toggle(key)} />
              {t(key)}
            </label>
          ))}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="soft" onClick={onClose}>
            {t("common.back")}
          </Button>
          <Button
            disabled={checked.length < CHECKS.length}
            onClick={() => {
              onDone();
              onClose();
            }}
          >
            {t("confirm.cta")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
