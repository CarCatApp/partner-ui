import { useState } from "react";
import { Info, MessageSquare, Phone, Trash2, Undo2 } from "lucide-react";
import { BookingChatDialog } from "@/components/admin/chat/BookingChatDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { BookingActions } from "../BookingActions";
import { ConfirmedActions } from "../ConfirmedActions";
import { BrandBadge, CopyBtn, PlateBadge, ResCode, VinBadge } from "./badges";
import { CustomerPopover } from "./CustomerPopover";
import { CustomerPhoto } from "./CustomerPhoto";
import { CustomerStatusBadge } from "./CustomerStatusBadge";
import { ServiceKindBadge, ServicePopover } from "./ServicePopover";
import { VehiclePopover } from "./VehiclePopover";
import { customerLabel } from "@/lib/customer-label";
import { formatPhone, phoneLink } from "@/lib/phone";
import { isHeadAdmin } from "@/lib/auth";
function ModeBadge({ mode, t }) {
  if (!mode) return null;
  const instant = mode === "instant";
  const label = instant ? t("mode.instant") : t("mode.approval");
  return (
    <span
      title={label}
      className={cn(
        "inline-flex max-w-full min-w-0 items-center justify-center gap-1.5 text-[10px] font-semibold",
        instant ? "text-blue-600" : "text-pink-600",
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", instant ? "bg-blue-500" : "bg-pink-500")}
      />
      <span className="truncate">{label}</span>
    </span>
  );
}
function NoShowBadge({ t }) {
  return (
    <span className="text-[10px] font-semibold inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-destructive">
      <span className="w-1.5 h-1.5 rounded-full bg-destructive" />
      {t("status.noShow")}
    </span>
  );
}
/** Status cell: pending/confirmed action menus, cancel reason, or a spacer. */
function StatusCell({ booking, t, onStatusChange, cancelNotes, noShowNotes }) {
  if (booking.status === "pending") {
    return <BookingActions booking={booking} notes={cancelNotes} onStatusChange={onStatusChange} />;
  }
  if (booking.status === "confirmed") {
    return (
      <ConfirmedActions
        booking={booking}
        notes={noShowNotes}
        onStatusChange={onStatusChange}
      />
    );
  }
  const closed =
    booking.status === "canceled" ||
    booking.status === "cancelled" ||
    booking.status === "rejected" ||
    booking.status === "no_show";
  const reason = closed && booking.cancelReason ? (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t("cancel.reason")}
          className="shrink-0 h-9 w-9 inline-flex items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15 transition-colors"
        >
          <Info className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-destructive mb-1">
          {t("cancel.reason")}
        </div>
        <div className="text-[13px] text-foreground leading-snug">{booking.cancelReason}</div>
      </PopoverContent>
    </Popover>
  ) : null;
  if (booking.status === "no_show" || reason) {
    return (
      <div className="flex items-center justify-end gap-2">
        {booking.status === "no_show" && <NoShowBadge t={t} />}
        {reason}
      </div>
    );
  }
  return <div className="shrink-0 h-9 w-9" aria-hidden />;
}
function HideButton({ t, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={t("hide.cta")}
      className="shrink-0 h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-[12px] font-semibold hover:bg-destructive/15 disabled:opacity-50"
    >
      <Trash2 className="h-3.5 w-3.5" />
      {t("hide.cta")}
    </button>
  );
}
function RestoreButton({ t, disabled, onClick }) {
  const hint = t("restore.hint");
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-label={hint}
            className="shrink-0 h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-accent disabled:opacity-50"
          >
            <Undo2 className="h-4 w-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top">{hint}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
export function BookingRow(props) {
  const { booking: b, t, cancelNotes, noShowNotes, onVinClick, onHide, onRestore } = props;
  const branchMark = isHeadAdmin() && b.branchName ? (
    <span
      title={b.branchName}
      className="block w-full truncate rounded-full border border-border bg-muted px-2 py-0.5 text-center text-[11px] font-semibold text-foreground"
    >
      {b.branchName}
    </span>
  ) : null;
  const openVin = b.vin?.trim() && onVinClick ? () => onVinClick(b) : undefined;
  const label = customerLabel(b.customerName, b.phone);
  const [chatOpen, setChatOpen] = useState(false);
  const [hideOpen, setHideOpen] = useState(false);
  const [hiding, setHiding] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const confirmHide = async (event) => {
    event.preventDefault();
    if (hiding || !onHide) return;
    setHiding(true);
    const ok = await onHide();
    setHiding(false);
    if (ok) setHideOpen(false);
  };
  const restore = async () => {
    if (restoring || !onRestore) return;
    setRestoring(true);
    await onRestore();
    setRestoring(false);
  };
  const lead = b.staffHidden ? (
    <RestoreButton t={t} disabled={restoring} onClick={restore} />
  ) : (
    <HideButton t={t} disabled={hiding} onClick={() => setHideOpen(true)} />
  );
  const status = (
    <StatusCell {...props} cancelNotes={cancelNotes} noShowNotes={noShowNotes} />
  );
  const isApproval =
    b.status === "pending" || (b.status === "confirmed" && b.bookingMode === "approval");
  const chatBtn = isApproval ? (
    <button
      type="button"
      onClick={() => setChatOpen(true)}
      aria-label="Müştəri ilə yazışma"
      className="shrink-0 h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
    >
      <MessageSquare className="h-4 w-4" />
    </button>
  ) : null;
  const avatar = (size) => (
    <CustomerPopover booking={b} t={t}>
      <button
        aria-label={label}
        className="shrink-0 rounded-full ring-offset-2 ring-offset-background hover:ring-2 hover:ring-primary/40 transition-all"
      >
        <CustomerPhoto
          userId={b.customerUserId}
          name={label}
          size={size}
          className="rounded-full object-cover border border-border bg-muted"
        />
      </button>
    </CustomerPopover>
  );
  const vehicle = (className) => (
    <VehiclePopover booking={b}>
      <button
        className={cn(
          "flex min-w-0 items-center gap-2 rounded-lg px-1 py-0.5 hover:bg-accent/40 transition-colors",
          className,
        )}
      >
        <BrandBadge brand={b.brand} brandId={b.car?.brandId} />
        <div className="min-w-0 flex-1 text-left">
          <div className="truncate text-[13px] font-semibold leading-tight">{b.brand}</div>
          <div className="truncate text-[11px] leading-tight text-muted-foreground">{b.model}</div>
        </div>
      </button>
    </VehiclePopover>
  );
  return (
    <div>
      {/* MOBILE CARD */}
      <div className="sm:hidden px-4 py-4 hover:bg-accent/20 transition-colors space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {lead}
            <div className="flex flex-col gap-1">
              <ServicePopover booking={b} showKind>
                <ResCode booking={b} />
              </ServicePopover>
              {b.status === "pending" && <ModeBadge mode="approval" t={t} />}
              {b.status === "confirmed" && <ModeBadge mode={b.bookingMode} t={t} />}
            </div>
            <div className="inline-flex flex-col items-start gap-1">
              {branchMark}
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20">
                <span className="text-[12.5px] font-bold tabular-nums text-primary">{b.time}</span>
              </div>
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            {chatBtn}
            {status}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ServiceKindBadge booking={b} />
          <CustomerStatusBadge status={b.customerStatus} />
        </div>

        <div className="flex items-center gap-3">
          {avatar(38)}
          <div className="min-w-0 flex-1">
            <CustomerPopover booking={b} t={t}>
              <button className="block max-w-full text-left text-[14px] font-semibold truncate hover:text-primary transition-colors">
                {label}
              </button>
            </CustomerPopover>
            <a
              href={`tel:${phoneLink(b.phone)}`}
              className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-primary transition-colors tabular-nums"
            >
              <Phone className="h-3 w-3" /> {formatPhone(b.phone)}
            </a>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-background/40 p-2.5 space-y-2">
          <div className="flex items-center gap-2.5">
            {vehicle("flex-1 text-left")}
            <PlateBadge value={b.plate} />
            <CopyBtn value={b.plate} />
          </div>
          <div className="flex items-center gap-1.5">
            <div className="text-[9.5px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0">
              VIN
            </div>
            <VinBadge
              value={b.vin}
              className="min-w-0 flex-1 py-1"
              onClick={openVin}
              aria-label={t("vin.history.open")}
            />
            <CopyBtn value={b.vin} />
          </div>
        </div>
      </div>

      {/* DESKTOP ROW. Shares the card width. A long label truncates inside its column. */}
      <div
        className="hidden w-full min-w-0 items-center gap-x-3 px-5 py-4 hover:bg-accent/20 sm:grid"
        style={{
          gridTemplateColumns:
            "minmax(0,18fr) minmax(0,33fr) minmax(0,30fr) minmax(0,44fr) minmax(0,37fr) minmax(0,42fr) minmax(0,37fr) minmax(0,49fr) minmax(0,44fr)",
        }}
      >
        <div className="flex min-w-0 items-center justify-center overflow-hidden">{lead}</div>
        <div className="flex min-w-0 flex-col items-center gap-1 overflow-hidden">
          <ServicePopover booking={b} showKind>
            <ResCode booking={b} />
          </ServicePopover>
          {b.status === "pending" && <ModeBadge mode="approval" t={t} />}
          {b.status === "confirmed" && <ModeBadge mode={b.bookingMode} t={t} />}
        </div>
        <div className="flex min-w-0 flex-col items-center gap-1 overflow-hidden">
          {branchMark}
          <span className="text-center text-[13.5px] font-semibold tabular-nums">{b.time}</span>
        </div>
        <div className="min-w-0 overflow-hidden">
          <ServiceKindBadge booking={b} truncate />
        </div>
        <div className="min-w-0 overflow-hidden">
          <CustomerStatusBadge status={b.customerStatus} className="w-full" />
        </div>
        <div className="flex min-w-0 items-center gap-2 overflow-hidden">
          {avatar(40)}
          <CustomerPopover booking={b} t={t}>
            <button
              title={label}
              className="min-w-0 flex-1 truncate text-center text-[13.5px] font-medium hover:text-primary"
            >
              {label}
            </button>
          </CustomerPopover>
        </div>
        <div className="min-w-0 overflow-hidden">
          {vehicle("w-full justify-start pl-1.5 text-left")}
        </div>
        <div className="flex min-w-0 flex-col items-center gap-1.5 overflow-hidden">
          <div className="flex w-full min-w-0 items-center justify-center gap-1.5">
            <VinBadge
              value={b.vin}
              title={b.vin}
              className="max-w-[calc(100%-1.75rem)]"
              onClick={openVin}
              aria-label={t("vin.history.open")}
            />
            <CopyBtn value={b.vin} />
          </div>
          <div className="flex w-full min-w-0 items-center justify-center gap-1.5">
            <PlateBadge value={b.plate} className="max-w-[calc(100%-1.75rem)]" />
            <CopyBtn value={b.plate} />
          </div>
        </div>
        <div className="flex min-w-0 items-center justify-center gap-2 overflow-hidden">
          {chatBtn}
          {status}
        </div>
      </div>

      <AlertDialog open={hideOpen} onOpenChange={(open) => !hiding && setHideOpen(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("hide.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("hide.desc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={hiding}>{t("act.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={hiding}
              onClick={confirmHide}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("hide.cta")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <BookingChatDialog
        bookingRef={chatOpen ? b.id : null}
        customerName={label}
        subtitle={`${b.date} · ${b.time}`}
        onOpenChange={(open) => !open && setChatOpen(false)}
      />
    </div>
  );
}
