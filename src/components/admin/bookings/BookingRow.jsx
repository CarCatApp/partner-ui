import { useState } from "react";
import { History, Info, MessageSquare, Phone } from "lucide-react";
import { BookingChatDialog } from "@/components/admin/chat/BookingChatDialog";
import { BookingFeedbackDialog } from "./BookingFeedbackDialog";
import { BookingHistorySheet } from "./BookingHistorySheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { HoverPopover } from "./HoverPopover";
import { cn } from "@/lib/utils";
import { BookingActions } from "../BookingActions";
import { ConfirmedActions } from "../ConfirmedActions";
import { ProcessingActions } from "../ProcessingActions";
import { BrandBadge, CopyBtn, PlateBadge, ResCode, VinBadge } from "./badges";
import { CustomerPopover } from "./CustomerPopover";
import { CustomerPhoto } from "./CustomerPhoto";
import { CustomerStatusBadge } from "./CustomerStatusBadge";
import { ServiceKindBadge, ServicePopover } from "./ServicePopover";
import { VehiclePopover } from "./VehiclePopover";
import { customerLabel } from "@/lib/customer-label";
import { formatPhone, phoneLink } from "@/lib/phone";
import { isHeadAdmin } from "@/lib/auth";
import { useHeadScope } from "../HeadBranchScope";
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
      <ConfirmedActions booking={booking} notes={noShowNotes} onStatusChange={onStatusChange} />
    );
  }
  if (booking.status === "processing") {
    return <ProcessingActions booking={booking} onStatusChange={onStatusChange} />;
  }
  const closed =
    booking.status === "canceled" ||
    booking.status === "cancelled" ||
    booking.status === "rejected" ||
    booking.status === "no_show";
  const reason =
    closed && booking.cancelReason ? (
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
function PromoMark({ booking, className }) {
  const code = (booking.promoCode || "").trim();
  if (!code) return null;
  const rawType = (booking.discountType || "").trim().toLowerCase();
  const amount = booking.discountValue == null ? "" : String(booking.discountValue);
  const offer =
    rawType === "percentage"
      ? `${amount}%`
      : rawType === "amount"
        ? `${amount}₼`
        : [amount, rawType].filter(Boolean).join(" ");
  return (
    <HoverPopover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={code}
          className={cn(
            "promo-mark absolute z-20 inline-flex h-[42px] w-[42px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[20px] font-bold leading-none",
            className,
          )}
        >
          %
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" align="center" sideOffset={8} className="w-56 p-3">
        <div className="text-[14px] font-semibold text-popover-foreground">{code}</div>
        {offer ? <div className="mt-1 text-[13px] text-muted-foreground">{offer}</div> : null}
      </PopoverContent>
    </HoverPopover>
  );
}

function moneyText(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `${amount.toFixed(2)} AZN` : "";
}

function PaidList({ booking }) {
  if (
    booking.status !== "completed" ||
    !Array.isArray(booking.paidAmounts) ||
    booking.paidAmounts.length === 0
  ) {
    return null;
  }
  return (
    <div className="flex flex-col items-end gap-0.5 text-[13px] font-semibold tabular-nums text-foreground">
      {booking.paidAmounts.map((amount, index) => (
        <span key={`${amount}-${index}`}>{moneyText(amount)}</span>
      ))}
    </div>
  );
}

export function BookingRow(props) {
  const { booking: b, t, cancelNotes, noShowNotes, onVinClick } = props;
  const { branchIds } = useHeadScope();
  const branchMark =
    isHeadAdmin() && (branchIds?.length || 0) !== 1 && b.branchName ? (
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
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const ccRef = /^cc-/i.test(String(b.ref || "").trim());
  const reservationCode = (showKind) =>
    ccRef ? (
      <ResCode booking={b} onClick={() => setFeedbackOpen(true)} />
    ) : (
      <ServicePopover booking={b} showKind={showKind}>
        <ResCode booking={b} />
      </ServicePopover>
    );
  const status = <StatusCell {...props} cancelNotes={cancelNotes} noShowNotes={noShowNotes} />;
  const chatBtn = (
    <button
      type="button"
      onClick={() => setChatOpen(true)}
      aria-label="Müştəri ilə yazışma"
      className="shrink-0 h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
    >
      <MessageSquare className="h-4 w-4" />
    </button>
  );
  const historyBtn = (
    <button
      type="button"
      onClick={() => setHistoryOpen(true)}
      aria-label={t("history.open")}
      title={t("history.open")}
      className="shrink-0 h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
    >
      <History className="h-4 w-4" />
    </button>
  );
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
            <div className="relative flex flex-col gap-1">
              {reservationCode(true)}
              {b.status === "pending" && <ModeBadge mode="approval" t={t} />}
              {(b.status === "confirmed" || b.status === "processing") && (
                <ModeBadge mode={b.bookingMode} t={t} />
              )}
              <PromoMark booking={b} className="left-[calc(100%+14px)] top-1/2" />
            </div>
            <div className="inline-flex flex-col items-start gap-1">
              {branchMark}
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20">
                <span className="text-[12.5px] font-bold tabular-nums text-primary">{b.time}</span>
              </div>
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            {historyBtn}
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

        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/40 p-2.5">
          <div className="min-w-0 flex-1 space-y-2">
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
          <PaidList booking={b} />
        </div>
      </div>

      {/* DESKTOP ROW. Shares the card width. A long label truncates inside its column. */}
      <div
        className="hidden w-full min-w-0 items-center gap-x-3 px-5 py-4 hover:bg-accent/20 sm:grid"
        style={{
          gridTemplateColumns:
            "minmax(0,33fr) minmax(0,30fr) minmax(0,44fr) minmax(0,37fr) minmax(0,42fr) minmax(0,37fr) minmax(0,49fr) minmax(0,44fr)",
        }}
      >
        <div className="relative flex min-w-0 flex-col items-center gap-1 overflow-visible">
          {reservationCode(true)}
          {b.status === "pending" && <ModeBadge mode="approval" t={t} />}
          {(b.status === "confirmed" || b.status === "processing") && (
            <ModeBadge mode={b.bookingMode} t={t} />
          )}
          <PromoMark booking={b} className="left-[calc(100%+18px)] top-1/2" />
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
        <div className="flex min-w-0 items-center justify-between gap-2 overflow-hidden">
          <PaidList booking={b} />
          <div className="flex items-center gap-2">
            {historyBtn}
            {chatBtn}
            {status}
          </div>
        </div>
      </div>

      <BookingChatDialog
        bookingRef={chatOpen ? b.id : null}
        bookingStatus={b.status}
        customerName={label}
        subtitle={`${b.date} · ${b.time}`}
        onOpenChange={(open) => !open && setChatOpen(false)}
      />
      <BookingFeedbackDialog
        booking={feedbackOpen ? b : null}
        onOpenChange={(open) => !open && setFeedbackOpen(false)}
      />
      <BookingHistorySheet
        booking={historyOpen ? b : null}
        open={historyOpen}
        onOpenChange={setHistoryOpen}
      />
    </div>
  );
}
