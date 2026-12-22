import { MessageSquare, Mic, Paperclip, Send, Trash2, User, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  CHAT_ACCEPT,
  formatChatSlot,
  formatChatTime,
  requestOpenBooking,
} from "@/lib/booking-chat";
import { useLang } from "@/components/admin/LanguageProvider";
import {
  DeliveryTicks,
  MessageBody,
  ReplyQuote,
  formatAudioClock,
  replyDraft,
  serverMessageId,
} from "@/components/admin/chat/chat-parts";
import { useBookingConversation } from "@/components/admin/chat/useBookingConversation";
import { MessagesSkeleton, TimesSkeleton } from "../Skeletons";
import type { ChatRef } from "@/lib/booking-chat";
import type { ChatBooking } from "@/types/api";
import type { Translate } from "@/types/common";

function statusLabel(status: string | undefined, t: Translate) {
  const value = String(status || "").toLowerCase();
  if (value === "pending") return t("filter.pending");
  if (value === "completed") return t("filter.completed");
  if (
    value === "rejected" ||
    value === "cancelled" ||
    value === "canceled" ||
    value === "no_show"
  ) {
    return t("filter.rejected");
  }
  if (value === "confirmed" || value === "auto_accepted" || value === "accepted") {
    return t("filter.confirmed");
  }
  if (value === "processing") {
    return t("filter.processing");
  }
  return status || "";
}

interface ChatBookingFactsProps {
  booking?: ChatBooking | null;
  otherActiveBookings?: number;
  subtitle?: string;
  t: Translate;
  onOpenChange: (open: boolean) => void;
}

function ChatBookingFacts({
  booking,
  otherActiveBookings = 0,
  subtitle,
  t,
  onOpenChange,
}: ChatBookingFactsProps) {
  if (!booking) {
    return <p className="text-[12.5px] text-muted-foreground">{subtitle || t("chat.noBooking")}</p>;
  }
  const when = formatChatSlot(booking.slotStart);
  const services = Array.isArray(booking.services)
    ? booking.services.filter(Boolean).join(", ")
    : "";
  const extra = Number(otherActiveBookings) > 0 ? ` +${otherActiveBookings}` : "";
  return (
    <div className="space-y-0.5 text-[12.5px] text-foreground">
      <p className="truncate">
        <button
          type="button"
          onClick={() => {
            requestOpenBooking(booking);
            onOpenChange?.(false);
          }}
          className="font-semibold text-primary underline-offset-2 hover:underline"
        >
          {booking.bookingNumber}
        </button>
        {when ? (
          <span className="text-muted-foreground">{` · ${when}${extra}`}</span>
        ) : extra ? (
          <span className="text-muted-foreground">{extra}</span>
        ) : null}
      </p>
      {services ? <p className="truncate text-muted-foreground">{services}</p> : null}
      {booking.vehicle ? <p className="truncate text-muted-foreground">{booking.vehicle}</p> : null}
      {booking.status ? (
        <p className="truncate text-muted-foreground">{statusLabel(booking.status, t)}</p>
      ) : null}
    </div>
  );
}

interface BookingChatDialogProps {
  bookingRef: ChatRef | null;
  bookingStatus?: string;
  customerName?: string;
  booking?: ChatBooking | null;
  otherActiveBookings?: number;
  subtitle?: string;
  onOpenChange: (open: boolean) => void;
}

/** Compact dialog kept for a booking row. The messages page uses the same conversation hook. */
export function BookingChatDialog({
  bookingRef,
  bookingStatus,
  customerName,
  booking,
  otherActiveBookings = 0,
  subtitle,
  onOpenChange,
}: BookingChatDialogProps) {
  const { t } = useLang();
  const chat = useBookingConversation({ bookingRef, bookingStatus });

  return (
    <Dialog open={Boolean(bookingRef)} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[520px]">
        <DialogHeader className="space-y-1 border-b border-border bg-muted/30 px-5 py-4 text-left">
          <DialogTitle className="flex items-center gap-2 text-[15px] font-bold">
            <MessageSquare className="h-4 w-4 text-primary" />
            {t("chat.dialogTitle")}
          </DialogTitle>
          <DialogDescription className="text-[12.5px]">
            {customerName || t("chat.noBooking")}
          </DialogDescription>
          <ChatBookingFacts
            booking={booking}
            otherActiveBookings={otherActiveBookings}
            subtitle={subtitle}
            t={t}
            onOpenChange={onOpenChange}
          />
          {chat.customerOnline != null && (
            <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  chat.customerOnline ? "bg-emerald-500" : "bg-muted-foreground/45",
                )}
              />
              {chat.customerOnline ? t("chat.online") : t("chat.offline")}
            </p>
          )}
          {!chat.closed && chat.timeChangeAllowed && (
            <button
              type="button"
              onClick={() => void chat.openOffers()}
              className="mt-1 w-fit rounded-md border border-border bg-card px-2.5 py-1 text-[12px] font-medium text-foreground hover:bg-accent"
            >
              {t("chat.changeTime")}
            </button>
          )}
        </DialogHeader>
        {chat.offerOpen && (
          <div className="border-b border-border bg-card px-5 py-3 text-foreground">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-medium">{chat.offerName || t("chat.openSlots")}</p>
              <button
                type="button"
                className="text-[12px] text-muted-foreground"
                onClick={() => chat.setOfferOpen(false)}
              >
                {t("chat.close")}
              </button>
            </div>
            {chat.offerLoading ? (
              <TimesSkeleton label={t("chat.loading")} />
            ) : chat.offerDays.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">{t("chat.noSlots")}</p>
            ) : (
              <>
                <div className="mb-2 flex gap-1.5 overflow-x-auto">
                  {chat.offerDays.map((day) => (
                    <button
                      key={day.day}
                      type="button"
                      onClick={() => chat.setOfferDay(day.day)}
                      className={cn(
                        "shrink-0 rounded-md border px-2 py-1 text-[12px]",
                        chat.offerDay === day.day
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-muted text-foreground",
                      )}
                    >
                      {day.label}
                    </button>
                  ))}
                </div>
                <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                  {(chat.offerDays.find((day) => day.day === chat.offerDay)?.slots || []).map(
                    (slot) => (
                      <button
                        key={slot.rangeId}
                        type="button"
                        disabled={chat.sending}
                        onClick={() => void chat.chooseSlot(slot.rangeId)}
                        className="rounded-md border border-border bg-background px-2.5 py-1 text-[12.5px] tabular-nums text-foreground hover:bg-accent disabled:opacity-50"
                      >
                        {slot.start}
                      </button>
                    ),
                  )}
                </div>
              </>
            )}
          </div>
        )}

        <div className="flex h-[46vh] min-h-[260px] flex-col gap-2.5 overflow-y-auto bg-background px-5 py-4">
          {chat.loading ? (
            <MessagesSkeleton label={t("chat.loading")} />
          ) : chat.messages.length === 0 && !chat.peerTyping ? (
            <div className="m-auto max-w-[280px] text-center">
              <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-2xl border border-border bg-muted/40">
                <MessageSquare className="h-5 w-5 text-muted-foreground" />
              </span>
              <p className="text-[12.5px] text-muted-foreground">{t("chat.threadEmpty")}</p>
            </div>
          ) : (
            chat.messages.map((m) => {
              const mine = m.sender === "admin";
              return (
                <div
                  key={m.id || m.clientMessageId}
                  className={cn("flex", mine ? "justify-end" : "justify-start")}
                >
                  <div
                    className={cn(
                      "max-w-[78%] rounded-2xl px-3.5 py-2 text-[12.5px] leading-relaxed shadow-sm",
                      mine
                        ? "rounded-br-md bg-primary text-primary-foreground"
                        : "rounded-bl-md border border-border bg-muted/50 text-foreground",
                    )}
                  >
                    {!mine && (
                      <span className="mb-0.5 flex items-center gap-1 text-[10.5px] font-semibold text-muted-foreground">
                        <User className="h-3 w-3" /> {t("chat.customer")}
                      </span>
                    )}
                    {m.replyTo ? <ReplyQuote reply={m.replyTo} mine={mine} t={t} /> : null}
                    <MessageBody bookingId={bookingRef!} message={m} mine={mine} />
                    <span
                      className={cn(
                        "mt-1 flex items-center gap-2 text-[10px] tabular-nums",
                        mine ? "justify-end text-primary-foreground/70" : "text-muted-foreground",
                      )}
                    >
                      {formatChatTime(m.created_at)}
                      {mine && <DeliveryTicks delivery={m.delivery} />}
                      {!chat.closed && serverMessageId(m) ? (
                        <button
                          type="button"
                          className={cn(
                            "font-semibold underline-offset-2 hover:underline",
                            mine ? "text-primary-foreground" : "text-foreground",
                          )}
                          onClick={() => chat.setReplyTarget(replyDraft(m, t))}
                        >
                          {t("chat.reply")}
                        </button>
                      ) : null}
                    </span>
                  </div>
                </div>
              );
            })
          )}
          {chat.peerTyping && (
            <p className="text-[11px] italic text-muted-foreground">{t("chat.typing")}</p>
          )}
          <div ref={chat.endRef} />
        </div>

        <div className="border-t border-border bg-muted/25 px-4 py-3">
          {chat.closed ? (
            <p className="py-2 text-[12.5px] text-muted-foreground">{t("chat.closed")}</p>
          ) : (
            <div className="flex flex-col gap-2">
              {chat.replyTarget ? (
                <div className="flex items-start gap-2 rounded-md border border-border bg-card px-3 py-2 text-foreground">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-foreground">
                      {chat.replyTarget.fromRole === "branch"
                        ? t("chat.you")
                        : chat.replyTarget.fromRole === "system"
                          ? t("chat.replySystem")
                          : t("chat.customer")}
                    </p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {chat.replyTarget.preview}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-foreground"
                    onClick={() => chat.setReplyTarget(null)}
                  >
                    <X className="h-3.5 w-3.5" />
                    {t("chat.cancelReply")}
                  </button>
                </div>
              ) : null}
              <div className="flex items-end gap-2">
                <input
                  ref={chat.fileRef}
                  type="file"
                  accept={CHAT_ACCEPT}
                  className="hidden"
                  onChange={(e) => void chat.onPickFile(e)}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-[42px] w-[42px] shrink-0 bg-card text-foreground"
                  disabled={chat.sending || chat.recording}
                  onClick={() => chat.fileRef.current?.click()}
                  aria-label={t("chat.attachAria")}
                >
                  <Paperclip className="h-4 w-4" />
                </Button>
                {chat.recording ? (
                  <div className="flex h-[42px] min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-card px-3 text-foreground">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-500" />
                    <span className="tabular-nums text-[13px]">
                      {formatAudioClock(chat.recordMs)}
                    </span>
                    <span className="truncate text-[12.5px] text-muted-foreground">
                      {t("chat.recording")}
                    </span>
                  </div>
                ) : (
                  <Textarea
                    value={chat.text}
                    onChange={(e) => chat.onTextChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void chat.submit();
                      }
                    }}
                    placeholder={t("chat.composeHint")}
                    className="max-h-28 min-h-[42px] flex-1 resize-none bg-card text-[12.5px] text-foreground"
                  />
                )}
                {chat.recording ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="h-[42px] w-[42px] shrink-0 bg-card text-foreground"
                    disabled={chat.sending}
                    onClick={chat.discardRecording}
                    aria-label={t("chat.cancelRecording")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="h-[42px] w-[42px] shrink-0 bg-card text-foreground"
                    disabled={chat.sending}
                    onClick={() => void chat.startRecording()}
                    aria-label={t("chat.recordAria")}
                  >
                    <Mic className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  size="icon"
                  className="h-[42px] w-[42px] shrink-0"
                  disabled={chat.sending || (chat.recording ? false : !chat.text.trim())}
                  onClick={() => void (chat.recording ? chat.sendRecording() : chat.submit())}
                  aria-label={chat.recording ? t("chat.sendVoice") : t("chat.sendMessage")}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
