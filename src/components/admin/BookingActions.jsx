import { useEffect, useState } from "react";
import { formatDateLabel, timeRange } from "@/lib/bookings-data";
import { customerLabel } from "@/lib/customer-label";
import { useLang } from "./LanguageProvider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Check, X, ChevronDown } from "lucide-react";
import { toast } from "sonner";
/** True once the booking's start time has passed. Rechecked every 30 seconds. */
function startedAt(date, time) {
  return Boolean(date && time) && new Date(`${date}T${time}:00`) <= new Date();
}
function useStarted(date, time) {
  const [started, setStarted] = useState(() => startedAt(date, time));
  useEffect(() => {
    const check = () => startedAt(date, time);
    setStarted(check());
    const id = setInterval(() => setStarted(check()), 30_000);
    return () => clearInterval(id);
  }, [date, time]);
  return started;
}
export function BookingActions({ booking, notes = [], onStatusChange }) {
  const { t } = useLang();
  const [mode, setMode] = useState(null);
  const [open, setOpen] = useState(false);
  const started = useStarted(booking.date, booking.time);
  if (started) {
    return (
      <button
        disabled
        title="Rezervasiya vaxtı keçib"
        className="shrink-0 h-9 inline-flex items-center gap-1.5 pl-3 pr-2.5 rounded-full border border-foreground/25 bg-background text-foreground text-[12.5px] font-semibold shadow-sm opacity-40 cursor-not-allowed"
      >
        <span className="whitespace-nowrap">{t("act.actions")}</span>
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
    );
  }
  const close = () => setMode(null);
  const pick = (m) => {
    setOpen(false);
    setMode(m);
  };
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
          <MenuItem
            onClick={() => pick("confirm")}
            tone="success"
            icon={<Check className="h-4 w-4" />}
            label={t("act.confirm")}
          />
          <MenuItem
            onClick={() => pick("reject")}
            tone="danger"
            icon={<X className="h-4 w-4" />}
            label={t("act.reject")}
          />
        </PopoverContent>
      </Popover>

      {mode === "confirm" && (
        <ConfirmDialog
          booking={booking}
          onClose={close}
          onDone={() => onStatusChange?.("confirmed")}
        />
      )}
      {mode === "reject" && (
        <RejectDialog
          notes={notes}
          onClose={close}
          onDone={(payload) => onStatusChange?.("canceled", payload)}
        />
      )}
    </>
  );
}
function MenuItem({ onClick, icon, label, tone }) {
  const cls =
    tone === "success"
      ? "text-success hover:bg-success/10"
      : "text-destructive hover:bg-destructive/10";
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors ${cls}`}
    >
      {icon}
      {label}
    </button>
  );
}
/* ---------- Confirm (with double verification) ---------- */
function ConfirmDialog({ booking, onClose, onDone }) {
  const { t } = useLang();
  const [c1, setC1] = useState(false);
  const [c2, setC2] = useState(false);
  const canSubmit = c1 && c2;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("confirm.title")}</DialogTitle>
          <DialogDescription>{t("confirm.desc")}</DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-border bg-muted/40 p-3 text-[12.5px] space-y-1.5">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
            {t("confirm.summary")}
          </div>
          <SummaryRow label={t("resch.customer")} value={customerLabel(booking.customerName, booking.phone)} />
          <SummaryRow label={t("resch.vehicle")} value={`${booking.brand} ${booking.model}`} />
          <SummaryRow label={t("resch.curDate")} value={formatDateLabel(booking.date)} />
          <SummaryRow
            label={t("resch.curTime")}
            value={timeRange(booking.time, booking.duration)}
          />
        </div>

        <div className="space-y-2">
          <CheckRow checked={c1} onChange={setC1} label={t("confirm.check1")} />
          <CheckRow checked={c2} onChange={setC2} label={t("confirm.check2")} />
        </div>

        <DialogFooter className="gap-2">
          <button
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-border text-[13px] font-medium hover:bg-accent transition-colors"
          >
            {t("act.cancel")}
          </button>
          <button
            disabled={!canSubmit}
            onClick={() => {
              toast.success(t("confirm.title"));
              onDone();
              onClose();
            }}
            className="h-10 px-4 rounded-lg bg-success text-success-foreground text-[13px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
          >
            {t("confirm.cta")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground truncate">{value}</span>
    </div>
  );
}
function CheckRow({ checked, onChange, label }) {
  return (
    <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-border hover:bg-accent/40 cursor-pointer transition-colors">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-primary"
      />
      <span className="text-[12.5px] leading-snug">{label}</span>
    </label>
  );
}
/* ---------- Reject (reason list + manual) ---------- */
function RejectDialog({ notes = [], onClose, onDone }) {
  const { t } = useLang();
  const [selected, setSelected] = useState(null);
  const [custom, setCustom] = useState("");
  const isOther = selected === "other";
  const canSubmit = selected !== null && (!isOther || custom.trim().length > 0);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("reject.title")}</DialogTitle>
          <DialogDescription>{t("reject.desc")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          {notes.map((note) => {
            const active = selected === note.id;
            return (
              <button
                key={note.id}
                onClick={() => setSelected(note.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg border text-[13px] transition-all flex items-center gap-2.5 ${
                  active
                    ? "border-destructive/50 bg-destructive/10 text-foreground"
                    : "border-border hover:bg-accent/40"
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 ${active ? "border-destructive" : "border-border"}`}
                >
                  {active && <span className="h-2 w-2 rounded-full bg-destructive" />}
                </span>
                {note.title}
              </button>
            );
          })}
          <button
            onClick={() => setSelected("other")}
            className={`w-full text-left px-3 py-2.5 rounded-lg border text-[13px] transition-all flex items-center gap-2.5 ${
              isOther
                ? "border-destructive/50 bg-destructive/10 text-foreground"
                : "border-border hover:bg-accent/40"
            }`}
          >
            <span
              className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 ${isOther ? "border-destructive" : "border-border"}`}
            >
              {isOther && <span className="h-2 w-2 rounded-full bg-destructive" />}
            </span>
            {t("reject.other")}
          </button>
        </div>

        {isOther && (
          <textarea
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder={t("reject.otherPh")}
            rows={3}
            className="w-full rounded-lg border border-border bg-background/60 p-3 text-[13px] outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 resize-none"
          />
        )}

        <DialogFooter className="gap-2">
          <button
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-border text-[13px] font-medium hover:bg-accent transition-colors"
          >
            {t("act.cancel")}
          </button>
          <button
            disabled={!canSubmit}
            onClick={() => {
              toast.error(t("reject.title"));
              onDone(isOther ? { reason: custom.trim() } : { noteId: selected });
              onClose();
            }}
            className="h-10 px-4 rounded-lg bg-destructive text-destructive-foreground text-[13px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
          >
            {t("reject.cta")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
