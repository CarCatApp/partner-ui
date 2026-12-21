import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatCreatedAt } from "@/lib/booking-request";
import { fetchStaffBookingHistory } from "@/lib/staff-catalog";
import { useLang } from "../LanguageProvider";

function fieldLabel(field, t) {
  const key = `history.field.${field}`;
  const label = t(key);
  return label === key ? field || "—" : label;
}

function roleLabel(role, t) {
  if (!role) return "—";
  const key = `popover.by.${role}`;
  const label = t(key);
  return label === key ? role : label;
}

export function BookingHistorySheet({ booking, open, onOpenChange }) {
  const { t, lang } = useLang();
  const [changes, setChanges] = useState([]);
  const zone = booking?.timezone || "Asia/Baku";

  useEffect(() => {
    if (!open || !booking?.id) {
      setChanges([]);
      return undefined;
    }
    let alive = true;
    fetchStaffBookingHistory(booking.id)
      .then((body) => {
        if (alive) setChanges(Array.isArray(body?.changes) ? body.changes : []);
      })
      .catch(() => {
        if (alive) setChanges([]);
      });
    return () => {
      alive = false;
    };
  }, [open, booking?.id]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t("history.title")}</SheetTitle>
          <SheetDescription>
            {booking?.ref || booking?.id || "—"}
          </SheetDescription>
        </SheetHeader>
        <div className="mt-4 space-y-3">
          {changes.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{t("history.empty")}</p>
          ) : (
            changes.map((row, index) => (
              <div
                key={`${row.field}-${row.changedAt}-${index}`}
                className="rounded-xl border border-border bg-card px-3 py-2.5 text-card-foreground"
              >
                <div className="text-[13px] font-semibold">{fieldLabel(row.field, t)}</div>
                <div className="mt-1 text-[12.5px] text-muted-foreground">
                  {(row.oldValue || "—") + " → " + (row.newValue || "—")}
                </div>
                <div className="mt-1 text-[12px] text-muted-foreground">
                  {roleLabel(row.changedByRole, t)}
                  {" · "}
                  {formatCreatedAt(row.changedAt, zone, lang) || "—"}
                </div>
              </div>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
