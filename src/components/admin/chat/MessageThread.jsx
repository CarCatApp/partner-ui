import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BellOff,
  Calendar,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Mic,
  MoreHorizontal,
  Paperclip,
  Send,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { CHAT_ACCEPT, requestOpenBooking } from "@/lib/booking-chat";
import { formatPhone } from "@/lib/phone";
import { customerLabel } from "@/lib/customer-label";
import { cn } from "@/lib/utils";
import { useLang } from "@/components/admin/LanguageProvider";
import { ChatAvatar } from "@/components/admin/chat/ChatAvatar";
import {
  DeliveryTicks,
  MessageBody,
  ReplyQuote,
  formatAudioClock,
  replyDraft,
  serverMessageId,
} from "@/components/admin/chat/chat-parts";
import {
  dayKey,
  formatChatDayLabel,
  formatClock,
  formatUpcomingWhen,
  isConfirmedUpcoming,
  useChatCalendar,
} from "@/components/admin/chat/chat-time";
import { useBookingConversation } from "@/components/admin/chat/useBookingConversation";

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
const DOC_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.txt,application/pdf";

function useNotificationGate() {
  const [permission, setPermission] = useState(null);
  useEffect(() => {
    function sync() {
      if (typeof Notification === "undefined") {
        setPermission("unsupported");
        return;
      }
      setPermission(Notification.permission);
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  async function request() {
    if (typeof Notification === "undefined" || !Notification.requestPermission) return;
    try {
      const next = await Notification.requestPermission();
      setPermission(next);
    } catch {
      setPermission("denied");
    }
  }
  return {
    visible: permission != null && permission !== "granted" && permission !== "unsupported",
    request,
  };
}

export function MessageThread({ thread, onBack, onRead, onActivity }) {
  const { t } = useLang();
  const calendar = useChatCalendar();
  const notify = useNotificationGate();
  const [attachOpen, setAttachOpen] = useState(false);
  const bookingId = thread?.conversationId ? `d:${thread.conversationId}` : thread?.bookingId;
  const chat = useBookingConversation({
    bookingRef: bookingId,
    bookingStatus: thread?.booking?.status,
    onActivity,
    onSeen: onRead,
  });

  const label = customerLabel(thread?.customerName, thread?.phone);
  const vehicle = thread?.booking?.vehicle || "";
  const phone = formatPhone(thread?.phone) || "";
  const meta = [vehicle, phone].filter(Boolean).join(" · ");
  const booking = thread?.booking;
  const upcoming = isConfirmedUpcoming(booking) ? booking : null;
  const services = Array.isArray(booking?.services)
    ? booking.services.filter(Boolean).join(", ")
    : "";
  const when = upcoming ? formatUpcomingWhen(upcoming.slotStart, calendar.months) : "";
  const bookingNo = booking?.bookingNumber || thread?.ref || "";
  const canOpen = Boolean(bookingNo);
  const canChange = Boolean(chat.timeChangeAllowed && !chat.closed);

  function openBooking() {
    requestOpenBooking({
      ...(booking || {}),
      bookingNumber: bookingNo,
      ref: thread?.ref,
      status: booking?.status,
    });
  }

  function openPicker(accept) {
    const input = chat.fileRef.current;
    if (!input) return;
    input.accept = accept || CHAT_ACCEPT;
    input.click();
  }

  const items = [];
  let lastDay = "";
  chat.messages.forEach((message, index) => {
    const key = dayKey(message.created_at);
    if (key && key !== lastDay) {
      items.push({ type: "day", id: `day-${key}`, iso: message.created_at });
      lastDay = key;
    }
    const prev = chat.messages[index - 1];
    const grouped = Boolean(
      prev && prev.sender === message.sender && dayKey(prev.created_at) === key,
    );
    items.push({ type: "msg", message, grouped });
  });

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background text-foreground">
      <header className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
        <button
          type="button"
          onClick={onBack}
          aria-label={t("chat.back")}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-foreground hover:bg-accent lg:hidden"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <ChatAvatar
          userId={thread?.customerUserId}
          name={label}
          size={40}
          online={chat.customerOnline === true}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-foreground">{label}</p>
          {meta ? <p className="truncate text-[12.5px] text-muted-foreground">{meta}</p> : null}
        </div>
        {canOpen || canChange ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t("chat.more")}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border text-foreground hover:bg-accent"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-2xl p-1.5">
              {canOpen ? (
                <DropdownMenuItem className="rounded-xl text-[13px]" onClick={openBooking}>
                  {t("chat.openBooking")}
                </DropdownMenuItem>
              ) : null}
              {canChange ? (
                <DropdownMenuItem
                  className="rounded-xl text-[13px]"
                  onClick={() => void chat.openOffers()}
                >
                  {t("chat.changeTime")}
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </header>

      {notify.visible || upcoming ? (
        <div className="flex shrink-0 flex-col gap-2 border-b border-border px-4 py-3">
          {notify.visible ? (
            <button
              type="button"
              onClick={() => void notify.request()}
              className="flex w-full items-start gap-3 rounded-2xl border border-border bg-muted/70 px-4 py-3 text-left"
            >
              <BellOff className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold text-foreground">
                  {t("chat.notifyTitle")}
                </span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-muted-foreground">
                  {t("chat.notifyBody")}
                </span>
              </span>
            </button>
          ) : null}
          {upcoming ? (
            <button
              type="button"
              onClick={openBooking}
              className="flex w-full items-center gap-3 rounded-2xl border border-border bg-muted/70 px-4 py-3 text-left hover:bg-muted"
            >
              <Calendar className="h-5 w-5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] text-muted-foreground">
                  {t("chat.upcoming")}
                  {bookingNo ? ` · #${bookingNo}` : ""}
                </span>
                <span className="mt-0.5 block truncate text-[14px] font-semibold text-foreground">
                  {when}
                  {services ? ` / ${services}` : ""}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-emerald-700 dark:text-emerald-300">
                {t("chat.bookingConfirmed")}
                <ChevronRight className="h-4 w-4" />
              </span>
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
        {chat.loading ? (
          <p className="py-16 text-center text-[13px] text-muted-foreground">{t("chat.loading")}</p>
        ) : chat.messages.length === 0 && !chat.peerTyping ? (
          <p className="mx-auto max-w-sm py-16 text-center text-[13px] leading-relaxed text-muted-foreground">
            {t("chat.threadEmpty")}
          </p>
        ) : (
          items.map((item) => {
            if (item.type === "day") {
              return (
                <p key={item.id} className="py-3 text-center text-[12px] text-muted-foreground">
                  {formatChatDayLabel(item.iso, calendar)}
                </p>
              );
            }
            const message = item.message;
            const mine = message.sender === "admin";
            const bare = message.kind === "image" && !message.body && !message.replyTo;
            return (
              <div
                key={message.id || message.clientMessageId}
                className={cn(
                  "flex",
                  mine ? "justify-end" : "justify-start",
                  item.grouped ? "mt-1" : "mt-3",
                )}
              >
                <div
                  className={cn("flex max-w-[70%] flex-col", mine ? "items-end" : "items-start")}
                >
                  {bare ? (
                    <MessageBody bookingId={bookingId} message={message} mine={mine} frame="page" />
                  ) : (
                    <div
                      className={cn(
                        "max-w-full text-[14px] leading-relaxed",
                        message.kind === "file" ? "p-1.5" : "px-3.5 py-2",
                        mine
                          ? "rounded-2xl rounded-tr-md bg-primary text-primary-foreground"
                          : "rounded-2xl rounded-tl-md bg-muted text-foreground",
                      )}
                    >
                      {message.replyTo ? (
                        <ReplyQuote reply={message.replyTo} mine={mine} t={t} />
                      ) : null}
                      <MessageBody
                        bookingId={bookingId}
                        message={message}
                        mine={mine}
                        frame="page"
                      />
                    </div>
                  )}
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="tabular-nums">{formatClock(message.created_at)}</span>
                    {mine ? <DeliveryTicks delivery={message.delivery} /> : null}
                    {!chat.closed && serverMessageId(message) ? (
                      <button
                        type="button"
                        className="font-semibold hover:text-foreground"
                        onClick={() => chat.setReplyTarget(replyDraft(message, t))}
                      >
                        {t("chat.reply")}
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })
        )}
        {chat.peerTyping ? (
          <p className="mt-3 text-[12px] italic text-muted-foreground">{t("chat.typing")}</p>
        ) : null}
        <div ref={chat.endRef} />
      </div>

      {chat.offerOpen ? (
        <div className="shrink-0 border-t border-border bg-card px-4 py-3 text-foreground">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold">{chat.offerName || t("chat.openSlots")}</p>
            <button
              type="button"
              className="text-[12px] font-semibold text-muted-foreground"
              onClick={() => chat.setOfferOpen(false)}
            >
              {t("chat.close")}
            </button>
          </div>
          {chat.offerLoading ? (
            <p className="text-[12px] text-muted-foreground">{t("chat.loading")}</p>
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
                      "shrink-0 rounded-full border px-3 py-1 text-[12px]",
                      chat.offerDay === day.day
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground",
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
                      className="rounded-full border border-border bg-background px-3 py-1 text-[13px] tabular-nums text-foreground hover:bg-accent disabled:opacity-50"
                    >
                      {slot.start}
                    </button>
                  ),
                )}
              </div>
            </>
          )}
        </div>
      ) : null}

      <div className="shrink-0 border-t border-border bg-background px-4 py-3">
        {chat.closed ? (
          <p className="py-2 text-[13px] text-muted-foreground">{t("chat.closed")}</p>
        ) : (
          <div className="flex flex-col gap-2">
            {chat.replyTarget ? (
              <div className="flex items-start gap-2 rounded-2xl border border-border bg-muted/60 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] text-muted-foreground">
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
            <input
              ref={chat.fileRef}
              type="file"
              accept={CHAT_ACCEPT}
              className="hidden"
              onChange={(event) => void chat.onPickFile(event)}
            />
            {chat.recording ? (
              <div className="flex h-11 items-center gap-2 rounded-2xl border border-border bg-muted/50 px-3">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-500" />
                <span className="tabular-nums text-[13px] text-foreground">
                  {formatAudioClock(chat.recordMs)}
                </span>
                <span className="truncate text-[13px] text-muted-foreground">
                  {t("chat.recording")}
                </span>
              </div>
            ) : (
              <Textarea
                value={chat.text}
                onChange={(event) => chat.onTextChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void chat.submit();
                  }
                }}
                placeholder={t("chat.compose")}
                rows={1}
                className="max-h-32 min-h-[44px] resize-none rounded-2xl border-border bg-background text-[14px] text-foreground shadow-none md:text-[14px]"
              />
            )}
            <div className="flex items-center justify-between gap-3">
              {chat.recording ? (
                <button
                  type="button"
                  onClick={chat.discardRecording}
                  className="text-[12.5px] font-semibold text-foreground"
                >
                  {t("chat.cancelRecording")}
                </button>
              ) : (
                <Popover open={attachOpen} onOpenChange={setAttachOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      disabled={chat.sending}
                      className="inline-flex min-w-0 items-center gap-1.5 text-left text-[12.5px] text-muted-foreground hover:text-foreground disabled:opacity-50"
                    >
                      <Paperclip className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{t("chat.attachHint")}</span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-56 rounded-2xl p-1.5">
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] text-foreground hover:bg-accent"
                      onClick={() => {
                        setAttachOpen(false);
                        openPicker(IMAGE_ACCEPT);
                      }}
                    >
                      <ImageIcon className="h-4 w-4 text-muted-foreground" />
                      {t("chat.attachPhoto")}
                    </button>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] text-foreground hover:bg-accent"
                      onClick={() => {
                        setAttachOpen(false);
                        void chat.startRecording();
                      }}
                    >
                      <Mic className="h-4 w-4 text-muted-foreground" />
                      {t("chat.attachAudio")}
                    </button>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] text-foreground hover:bg-accent"
                      onClick={() => {
                        setAttachOpen(false);
                        openPicker(DOC_ACCEPT);
                      }}
                    >
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      {t("chat.attachFile")}
                    </button>
                  </PopoverContent>
                </Popover>
              )}
              <button
                type="button"
                disabled={chat.sending || (!chat.recording && !chat.text.trim())}
                onClick={() => void (chat.recording ? chat.sendRecording() : chat.submit())}
                aria-label={chat.recording ? t("chat.sendVoice") : t("chat.sendMessage")}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t("chat.send")}
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
