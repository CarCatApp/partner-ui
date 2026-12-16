import { useEffect, useRef, useState } from "react";
import { Check, CheckCheck, FileText, MessageSquare, Mic, Paperclip, Pause, Play, Send, Trash2, User, X } from "lucide-react";
import { toast } from "sonner";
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
  deliveryLabel,
  fetchChatFileObjectUrl,
  fetchMessages,
  fetchTimeOptions,
  formatChatTime,
  formatFileSize,
  isChatOpenStatus,
  markMessagesSeen,
  proposeTime,
  sendAudioMessage,
  sendMediaMessage,
  sendMessage,
  sendTyping,
  subscribeMessages,
  formatChatSlot,
  requestOpenBooking,
} from "@/lib/booking-chat";
import { setOpenChatBookingId } from "@/lib/open-chat-booking";
import { useLang } from "@/components/admin/LanguageProvider";

/** Two-way conversation between the service and the customer for one booking. */
function statusLabel(status, t) {
  const value = String(status || "").toLowerCase();
  if (value === "pending") return t("filter.pending");
  if (value === "completed") return t("filter.completed");
  if (value === "rejected" || value === "cancelled" || value === "canceled" || value === "no_show") {
    return t("filter.rejected");
  }
  if (value === "confirmed" || value === "auto_accepted" || value === "accepted") return t("filter.confirmed");
  return status || "";
}

function ChatBookingFacts({ booking, otherActiveBookings = 0, subtitle, t, onOpenChange }) {
  if (!booking) {
    return (
      <p className="text-[12.5px] text-muted-foreground">{subtitle || t("chat.noBooking")}</p>
    );
  }
  const when = formatChatSlot(booking.slotStart);
  const services = Array.isArray(booking.services) ? booking.services.filter(Boolean).join(", ") : "";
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
        {when ? <span className="text-muted-foreground">{` · ${when}${extra}`}</span> : extra ? (
          <span className="text-muted-foreground">{extra}</span>
        ) : null}
      </p>
      {services ? <p className="truncate text-muted-foreground">{services}</p> : null}
      {booking.vehicle ? <p className="truncate text-muted-foreground">{booking.vehicle}</p> : null}
      {booking.status ? <p className="truncate text-muted-foreground">{statusLabel(booking.status, t)}</p> : null}
    </div>
  );
}

export function BookingChatDialog({
  bookingRef,
  bookingStatus,
  customerName,
  booking,
  otherActiveBookings = 0,
  subtitle,
  onOpenChange,
}) {
  const { t } = useLang();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [replyTarget, setReplyTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [closed, setClosed] = useState(false);
  const [timeChangeAllowed, setTimeChangeAllowed] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);
  const [customerOnline, setCustomerOnline] = useState(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerDays, setOfferDays] = useState([]);
  const [offerDay, setOfferDay] = useState("");
  const [offerName, setOfferName] = useState("");
  const [offerLoading, setOfferLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordMs, setRecordMs] = useState(0);
  const endRef = useRef(null);
  const fileRef = useRef(null);
  const recorderRef = useRef(null);
  const recordStreamRef = useRef(null);
  const recordChunksRef = useRef([]);
  const recordStartedRef = useRef(0);
  const recordTickRef = useRef(null);
  const recordLockRef = useRef(false);
  const typingTimer = useRef(null);
  const typingIdle = useRef(null);
  const lastTypingSent = useRef(false);

  useEffect(() => {
    setOpenChatBookingId(bookingRef || null);
    return () => setOpenChatBookingId(null);
  }, [bookingRef]);

  useEffect(() => {
    if (!bookingRef) return;
    let alive = true;
    setLoading(true);
    setMessages([]);
    setReplyTarget(null);
    setClosed(false);
    setTimeChangeAllowed(false);
    setPeerTyping(false);
    setCustomerOnline(null);
    setOfferOpen(false);
    fetchMessages(bookingRef)
      .then((page) => {
        if (!alive) return;
        setMessages(page.messages);
        const apiOpen = page.conversation?.state === "open";
        // Status wins for pending / xidmətə hazır so the footer never contradicts the product rule.
        setClosed(!(apiOpen || isChatOpenStatus(bookingStatus)));
        setTimeChangeAllowed(Boolean(page.conversation?.timeChangeAllowed));
        const unread = (page.messages || [])
          .filter((m) => m.sender === "customer" && m.delivery !== "seen")
          .map((m) => m.clientMessageId)
          .filter(Boolean);
        if (unread.length) {
          void markMessagesSeen(bookingRef, unread).catch(() => {});
        }
      })
      .catch((err) => alive && toast.error(err?.message || "Yazışma yüklənmədi"))
      .finally(() => alive && setLoading(false));

    const off = subscribeMessages(bookingRef, (ev) => {
      if (!alive) return;
      if (ev.type === "new_message" && ev.message) {
        setMessages((prev) => {
          if (prev.some((x) => x.id === ev.message.id || x.clientMessageId === ev.message.clientMessageId)) {
            return prev;
          }
          return [...prev, ev.message];
        });
        if (ev.message.sender === "customer" && ev.message.clientMessageId) {
          void markMessagesSeen(bookingRef, [ev.message.clientMessageId]).catch(() => {});
        }
      } else if (ev.type === "message_delivery" && ev.clientMessageId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.clientMessageId === ev.clientMessageId
              ? { ...m, delivery: rankDelivery(m.delivery, ev.delivery) }
              : m,
          ),
        );
      } else if (ev.type === "message_read") {
        const ids = new Set(ev.clientMessageIds || []);
        setMessages((prev) =>
          prev.map((m) => (ids.has(m.clientMessageId) ? { ...m, delivery: "seen" } : m)),
        );
      } else if (ev.type === "time_proposal" && ev.message) {
        setMessages((prev) => {
          const index = prev.findIndex((m) => m.clientMessageId === ev.message.clientMessageId);
          if (index < 0) return [...prev, ev.message];
          const next = prev.slice();
          next[index] = { ...next[index], proposal: ev.message.proposal };
          return next;
        });
      } else if (ev.type === "presence" && ev.role === "customer") {
        setCustomerOnline(Boolean(ev.online));
      } else if (ev.type === "typing" && ev.fromRole === "customer") {
        setPeerTyping(Boolean(ev.isTyping));
        if (ev.isTyping) {
          window.clearTimeout(typingIdle.current);
          typingIdle.current = window.setTimeout(() => setPeerTyping(false), 5000);
        }
      }
    });

    return () => {
      alive = false;
      off();
      discardRecording();
      window.clearTimeout(typingTimer.current);
      window.clearTimeout(typingIdle.current);
      if (lastTypingSent.current) {
        void sendTyping(bookingRef, false);
        lastTypingSent.current = false;
      }
    };
  }, [bookingRef, bookingStatus]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, peerTyping]);

  function onTextChange(value) {
    setText(value);
    if (!bookingRef || closed) return;
    window.clearTimeout(typingTimer.current);
    if (value.trim()) {
      if (!lastTypingSent.current) {
        lastTypingSent.current = true;
        void sendTyping(bookingRef, true);
      }
      typingTimer.current = window.setTimeout(() => {
        lastTypingSent.current = false;
        void sendTyping(bookingRef, false);
      }, 1200);
    } else if (lastTypingSent.current) {
      lastTypingSent.current = false;
      void sendTyping(bookingRef, false);
    }
  }

  async function submit() {
    if (!bookingRef || !text.trim() || sending || closed) return;
    if (lastTypingSent.current) {
      lastTypingSent.current = false;
      void sendTyping(bookingRef, false);
    }
    setSending(true);
    try {
      const row = await sendMessage(bookingRef, text, replyTarget?.id);
      if (row) {
        setMessages((prev) =>
          prev.some((x) => x.id === row.id || x.clientMessageId === row.clientMessageId) ? prev : [...prev, row],
        );
      }
      setText("");
      setReplyTarget(null);
    } catch (err) {
      toast.error(err?.message || "Mesaj göndərilmədi");
    } finally {
      setSending(false);
    }
  }

  async function onPickFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !bookingRef || closed || sending) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Fayl 10 MB-dan böyük ola bilməz");
      return;
    }
    setSending(true);
    try {
      let width;
      let height;
      if (file.type.startsWith("image/")) {
        const dims = await readImageSize(file);
        width = dims.width;
        height = dims.height;
      }
      const row = await sendMediaMessage(bookingRef, file, {
        width,
        height,
        repliedMessageId: replyTarget?.id,
      });
      if (row) {
        setMessages((prev) =>
          prev.some((x) => x.id === row.id || x.clientMessageId === row.clientMessageId) ? prev : [...prev, row],
        );
      }
      setReplyTarget(null);
    } catch (err) {
      toast.error(err?.message || "Fayl göndərilmədi");
    } finally {
      setSending(false);
    }
  }

  function stopRecorder() {
    window.clearInterval(recordTickRef.current);
    recordTickRef.current = null;
    recordStreamRef.current?.getTracks().forEach((track) => track.stop());
    recordStreamRef.current = null;
  }

  function discardRecording() {
    const rec = recorderRef.current;
    recorderRef.current = null;
    recordChunksRef.current = [];
    if (rec && rec.state !== "inactive") {
      rec.onstop = null;
      rec.stop();
    }
    stopRecorder();
    setRecording(false);
    setRecordMs(0);
  }

  async function openOffers() {
    if (!bookingRef || closed || !timeChangeAllowed) return;
    setOfferOpen(true);
    setOfferLoading(true);
    try {
      const data = await fetchTimeOptions(bookingRef);
      const days = Array.isArray(data?.days) ? data.days : [];
      setOfferName(data?.serviceName || "");
      setOfferDays(days);
      setOfferDay(days[0]?.day || "");
    } catch (err) {
      toast.error(err?.message || "Saatlar yüklənmədi");
      setOfferOpen(false);
    } finally {
      setOfferLoading(false);
    }
  }

  async function chooseSlot(rangeId) {
    if (!bookingRef || sending) return;
    setSending(true);
    try {
      const row = await proposeTime(bookingRef, rangeId);
      if (row) {
        setMessages((prev) =>
          prev.some((x) => x.clientMessageId === row.clientMessageId) ? prev : [...prev, row],
        );
      }
      setOfferOpen(false);
    } catch (err) {
      toast.error(err?.message || "Təklif göndərilmədi");
    } finally {
      setSending(false);
    }
  }

  async function startRecording() {
    if (!bookingRef || closed || sending || recording) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Bu brauzer səs yaza bilmir");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordStreamRef.current = stream;
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recordChunksRef.current = [];
      rec.ondataavailable = (event) => {
        if (event.data?.size) recordChunksRef.current.push(event.data);
      };
      recorderRef.current = rec;
      recordStartedRef.current = Date.now();
      setRecordMs(0);
      setRecording(true);
      rec.start();
      recordTickRef.current = window.setInterval(() => {
        const elapsed = Date.now() - recordStartedRef.current;
        setRecordMs(elapsed);
        if (elapsed >= 5 * 60 * 1000) void sendRecording();
      }, 200);
    } catch {
      discardRecording();
      toast.error("Mikrofona icazə verilmədi");
    }
  }

  function takeRecording() {
    const rec = recorderRef.current;
    const elapsed = Date.now() - recordStartedRef.current;
    if (!rec || rec.state === "inactive") return Promise.resolve(null);
    return new Promise((resolve) => {
      rec.onstop = () => {
        const type = rec.mimeType || "audio/webm";
        resolve({ blob: new Blob(recordChunksRef.current, { type }), elapsed, type });
      };
      rec.stop();
    });
  }

  async function sendRecording() {
    if (recordLockRef.current) return;
    recordLockRef.current = true;
    setSending(true);
    try {
      const taken = await takeRecording();
      recorderRef.current = null;
      stopRecorder();
      setRecording(false);
      setRecordMs(0);
      if (!taken?.blob || taken.blob.size < 800) {
        toast.error("Səs çox qısadır");
        return;
      }
      const ext = taken.type.includes("mp4") ? "m4a" : "webm";
      const file = new File([taken.blob], `voice.${ext}`, { type: taken.type });
      const row = await sendAudioMessage(bookingRef, file, taken.elapsed, replyTarget?.id);
      if (row) {
        setMessages((prev) =>
          prev.some((x) => x.id === row.id || x.clientMessageId === row.clientMessageId) ? prev : [...prev, row],
        );
      }
      setReplyTarget(null);
    } catch (err) {
      toast.error(err?.message || "Səs göndərilmədi");
    } finally {
      recordLockRef.current = false;
      setSending(false);
    }
  }

  return (
    <Dialog open={Boolean(bookingRef)} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[520px]">
        <DialogHeader className="space-y-1 border-b border-border bg-muted/30 px-5 py-4 text-left">
          <DialogTitle className="flex items-center gap-2 text-[15px] font-bold">
            <MessageSquare className="h-4 w-4 text-primary" />
            Müştəri ilə yazışma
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
          {customerOnline != null && (
            <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  customerOnline ? "bg-emerald-500" : "bg-muted-foreground/45",
                )}
              />
              {customerOnline ? "Onlayn" : "Oflayn"}
            </p>
          )}
          {!closed && timeChangeAllowed && (
            <button
              type="button"
              onClick={() => void openOffers()}
              className="mt-1 w-fit rounded-md border border-border bg-card px-2.5 py-1 text-[12px] font-medium text-foreground hover:bg-accent"
            >
              Vaxtı dəyişdir
            </button>
          )}
        </DialogHeader>
        {offerOpen && (
          <div className="border-b border-border bg-card px-5 py-3 text-foreground">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-medium">
                {offerName ? offerName : "Boş saatlar"}
              </p>
              <button
                type="button"
                className="text-[12px] text-muted-foreground"
                onClick={() => setOfferOpen(false)}
              >
                Bağla
              </button>
            </div>
            {offerLoading ? (
              <p className="text-[12px] text-muted-foreground">Yüklənir…</p>
            ) : offerDays.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">Bu xidmət üçün boş saat yoxdur.</p>
            ) : (
              <>
                <div className="mb-2 flex gap-1.5 overflow-x-auto">
                  {offerDays.map((day) => (
                    <button
                      key={day.day}
                      type="button"
                      onClick={() => setOfferDay(day.day)}
                      className={cn(
                        "shrink-0 rounded-md border px-2 py-1 text-[12px]",
                        offerDay === day.day
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-muted text-foreground",
                      )}
                    >
                      {day.label}
                    </button>
                  ))}
                </div>
                <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                  {(offerDays.find((day) => day.day === offerDay)?.slots || []).map((slot) => (
                    <button
                      key={slot.rangeId}
                      type="button"
                      disabled={sending}
                      onClick={() => void chooseSlot(slot.rangeId)}
                      className="rounded-md border border-border bg-background px-2.5 py-1 text-[12.5px] tabular-nums text-foreground hover:bg-accent disabled:opacity-50"
                    >
                      {slot.start}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <div className="flex h-[46vh] min-h-[260px] flex-col gap-2.5 overflow-y-auto bg-background px-5 py-4">
          {loading ? (
            <p className="m-auto text-[12.5px] text-muted-foreground">Yüklənir…</p>
          ) : messages.length === 0 && !peerTyping ? (
            <div className="m-auto max-w-[280px] text-center">
              <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-2xl border border-border bg-muted/40">
                <MessageSquare className="h-5 w-5 text-muted-foreground" />
              </span>
              <p className="text-[12.5px] text-muted-foreground">
                Hələ mesaj yoxdur. Müştəriyə sual verin və ya təsdiq üçün əlavə məlumat istəyin.
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const mine = m.sender === "admin";
              return (
                <div key={m.id || m.clientMessageId} className={cn("flex", mine ? "justify-end" : "justify-start")}>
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
                    <MessageBody bookingId={bookingRef} message={m} mine={mine} />
                    <span
                      className={cn(
                        "mt-1 flex items-center gap-2 text-[10px] tabular-nums",
                        mine ? "justify-end text-primary-foreground/70" : "text-muted-foreground",
                      )}
                    >
                      {formatChatTime(m.created_at)}
                      {mine && <DeliveryTicks delivery={m.delivery} />}
                      {!closed && serverMessageId(m) ? (
                        <button
                          type="button"
                          className={cn(
                            "font-semibold underline-offset-2 hover:underline",
                            mine ? "text-primary-foreground" : "text-foreground",
                          )}
                          onClick={() => setReplyTarget(replyDraft(m, t))}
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
          {peerTyping && (
            <p className="text-[11px] italic text-muted-foreground">Müştəri yazır…</p>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-border bg-muted/25 px-4 py-3">
          {closed ? (
            <p className="py-2 text-[12.5px] text-muted-foreground">
              Bu yazışma bağlıdır. Chat yalnız təsdiq gözləyən və xidmətə hazır rezervasiyalarda açıqdır.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {replyTarget ? (
                <div className="flex items-start gap-2 rounded-md border border-border bg-card px-3 py-2 text-foreground">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-foreground">{replyWho(replyTarget, t)}</p>
                    <p className="truncate text-[12px] text-muted-foreground">{replyTarget.preview}</p>
                  </div>
                  <button
                    type="button"
                    className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-foreground"
                    onClick={() => setReplyTarget(null)}
                  >
                    <X className="h-3.5 w-3.5" />
                    {t("chat.cancelReply")}
                  </button>
                </div>
              ) : null}
              <div className="flex items-end gap-2">
              <input
                ref={fileRef}
                type="file"
                accept={CHAT_ACCEPT}
                className="hidden"
                onChange={(e) => void onPickFile(e)}
              />
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-[42px] w-[42px] shrink-0 bg-card text-foreground"
                disabled={sending || recording}
                onClick={() => fileRef.current?.click()}
                aria-label="Fayl göndər"
              >
                <Paperclip className="h-4 w-4" />
              </Button>
              {recording ? (
                <div className="flex h-[42px] min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-card px-3 text-foreground">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-500" />
                  <span className="tabular-nums text-[13px]">{formatAudioClock(recordMs)}</span>
                  <span className="truncate text-[12.5px] text-muted-foreground">Qeyd edilir…</span>
                </div>
              ) : (
                <Textarea
                  value={text}
                  onChange={(e) => onTextChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void submit();
                    }
                  }}
                  placeholder="Mesaj yazın… (Enter — göndər)"
                  className="max-h-28 min-h-[42px] flex-1 resize-none bg-card text-[12.5px]"
                />
              )}
              {recording ? (
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-[42px] w-[42px] shrink-0 bg-card text-foreground"
                  disabled={sending}
                  onClick={discardRecording}
                  aria-label="Səs yazısını ləğv et"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-[42px] w-[42px] shrink-0 bg-card text-foreground"
                  disabled={sending}
                  onClick={() => void startRecording()}
                  aria-label="Səs yaz"
                >
                  <Mic className="h-4 w-4" />
                </Button>
              )}
              <Button
                size="icon"
                className="h-[42px] w-[42px] shrink-0"
                disabled={sending || (recording ? false : !text.trim())}
                onClick={() => void (recording ? sendRecording() : submit())}
                aria-label={recording ? "Səsi göndər" : "Mesajı göndər"}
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

function serverMessageId(message) {
  const raw = message?.id;
  if (raw == null || String(raw).includes("_")) return null;
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? id : null;
}

function replyWho(reply, t) {
  if (reply?.fromRole === "branch") return t("chat.you");
  if (reply?.fromRole === "system") return t("chat.replySystem");
  return t("chat.customer");
}

function replyLine(reply, t) {
  if (reply?.text) return reply.text;
  if (reply?.kind === "image") return t("chat.replyImage");
  if (reply?.kind === "audio") return t("chat.replyAudio");
  if (reply?.kind === "file") return reply.fileName || t("chat.replyFile");
  if (reply?.kind === "time_proposal") return t("chat.replyTime");
  return reply?.fileName || "";
}

function replyDraft(message, t) {
  const id = serverMessageId(message);
  if (!id) return null;
  const reply = {
    fromRole: message.fromRole,
    kind: message.kind,
    text: message.body || "",
    fileName: message.attachment?.fileName || "",
  };
  return { id, ...reply, preview: replyLine(reply, t) };
}

function ReplyQuote({ reply, mine, t }) {
  return (
    <div
      className={cn(
        "mb-1.5 rounded-md border-l-2 px-2 py-1",
        mine
          ? "border-primary-foreground/70 bg-primary-foreground/15 text-primary-foreground"
          : "border-primary bg-background text-foreground",
      )}
    >
      <p className={cn("text-[10.5px] font-semibold", mine ? "text-primary-foreground" : "text-foreground")}>
        {replyWho(reply, t)}
      </p>
      <p className={cn("truncate text-[11.5px]", mine ? "text-primary-foreground" : "text-muted-foreground")}>
        {replyLine(reply, t)}
      </p>
    </div>
  );
}

function MessageBody({ bookingId, message, mine }) {
  if (message.kind === "image" && message.attachment?.uploadId) {
    return (
      <div className="space-y-1">
        <ChatImage bookingId={bookingId} uploadId={message.attachment.uploadId} mine={mine} />
        {message.body ? <p className="whitespace-pre-wrap break-words">{message.body}</p> : null}
      </div>
    );
  }
  if (message.kind === "time_proposal" && message.proposal) {
    const status = message.proposal.status;
    const statusLabel =
      status === "accepted" ? "Qəbul olundu" : status === "declined" ? "İmtina edildi" : status === "superseded" ? "Əvəz olundu" : "Gözlənilir";
    return (
      <div className="space-y-1">
        {message.body ? <p className="whitespace-pre-wrap break-words">{message.body}</p> : null}
        <div className={cn("rounded-lg px-2.5 py-2", mine ? "bg-primary-foreground/15" : "bg-background")}>
          <p className={cn("text-[11px] font-medium", mine ? "text-primary-foreground" : "text-foreground")}>
            Yeni vaxt
          </p>
          <p className={cn("mt-1 text-[13px] tabular-nums", mine ? "text-primary-foreground" : "text-foreground")}>
            <span className={mine ? "text-primary-foreground/70" : "text-muted-foreground"}>{message.proposal.fromTime}</span>
            {" → "}
            <span className="font-semibold">
              {message.proposal.day} {message.proposal.toTime}
            </span>
          </p>
          <p className={cn("mt-1 text-[11px]", status === "accepted" ? "text-emerald-600 dark:text-emerald-400" : mine ? "text-primary-foreground/75" : "text-muted-foreground")}>
            {statusLabel}
          </p>
        </div>
      </div>
    );
  }
  if (message.kind === "audio" && message.attachment?.uploadId) {
    return (
      <div className="space-y-1">
        <ChatAudioPlayer
          bookingId={bookingId}
          uploadId={message.attachment.uploadId}
          durationMs={message.attachment.durationMs}
          mine={mine}
        />
        {message.body ? <p className="whitespace-pre-wrap break-words">{message.body}</p> : null}
      </div>
    );
  }
  if (message.kind === "file" && message.attachment?.uploadId) {
    return (
      <ChatFileLink
        bookingId={bookingId}
        uploadId={message.attachment.uploadId}
        fileName={message.attachment.fileName}
        sizeBytes={message.attachment.sizeBytes}
        mine={mine}
      />
    );
  }
  return <p className="whitespace-pre-wrap break-words">{message.body}</p>;
}

function ChatImage({ bookingId, uploadId, mine }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let url;
    let alive = true;
    fetchChatFileObjectUrl(bookingId, uploadId)
      .then((u) => {
        if (!alive) {
          URL.revokeObjectURL(u);
          return;
        }
        url = u;
        setSrc(u);
      })
      .catch(() => alive && setSrc(null));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [bookingId, uploadId]);
  if (!src) {
    return <p className={cn("text-[11px]", mine ? "text-primary-foreground/70" : "text-muted-foreground")}>Şəkil…</p>;
  }
  return (
    <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg">
      <img src={src} alt="" className="max-h-56 max-w-full object-contain" />
    </a>
  );
}

function ChatAudioPlayer({ bookingId, uploadId, durationMs, mine }) {
  const audioEl = useRef(null);
  const [src, setSrc] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [currentMs, setCurrentMs] = useState(0);
  const [totalMs, setTotalMs] = useState(durationMs || 0);

  useEffect(() => {
    let url;
    let alive = true;
    fetchChatFileObjectUrl(bookingId, uploadId)
      .then((objectUrl) => {
        if (!alive) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        url = objectUrl;
        setSrc(objectUrl);
      })
      .catch(() => alive && setSrc(null));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [bookingId, uploadId]);

  useEffect(() => {
    function stopOthers(event) {
      if (event.detail !== uploadId) audioEl.current?.pause();
    }
    window.addEventListener("chat-audio-play", stopOthers);
    return () => window.removeEventListener("chat-audio-play", stopOthers);
  }, [uploadId]);

  function toggle() {
    const audio = audioEl.current;
    if (!audio || !src) return;
    if (audio.paused) {
      window.dispatchEvent(new CustomEvent("chat-audio-play", { detail: uploadId }));
      void audio.play();
    } else {
      audio.pause();
    }
  }

  const total = totalMs > 0 ? totalMs : 0;
  const progress = total > 0 ? Math.min(100, (currentMs / total) * 100) : 0;

  return (
    <div className={cn("flex min-w-[200px] items-center gap-2.5", mine ? "text-primary-foreground" : "text-foreground")}>
      <audio
        ref={audioEl}
        src={src || undefined}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrentMs(0);
        }}
        onTimeUpdate={(e) => setCurrentMs(e.currentTarget.currentTime * 1000)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) setTotalMs(e.currentTarget.duration * 1000);
        }}
      />
      <button
        type="button"
        onClick={toggle}
        disabled={!src}
        aria-label={playing ? "Dayandır" : "Səsi oxut"}
        className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-full shadow-sm disabled:opacity-50",
          mine
            ? "bg-primary-foreground text-primary hover:bg-primary-foreground/90"
            : "bg-primary text-primary-foreground hover:bg-primary/90",
        )}
      >
        {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
      </button>
      <div className="min-w-0 flex-1">
        <div className={cn("relative h-1.5 rounded-full", mine ? "bg-primary-foreground/25" : "bg-foreground/15")}>
          <div
            className={cn("absolute inset-y-0 left-0 rounded-full", mine ? "bg-primary-foreground" : "bg-primary")}
            style={{ width: `${progress}%` }}
          />
          <input
            type="range"
            min={0}
            max={Math.max(total, 1)}
            step={1}
            value={Math.min(currentMs, total || 0)}
            disabled={!src}
            aria-label="Səs irəliləyişi"
            onChange={(e) => {
              const next = Number(e.target.value);
              if (audioEl.current) audioEl.current.currentTime = next / 1000;
              setCurrentMs(next);
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
          />
        </div>
        <div
          className={cn(
            "mt-1 flex justify-between text-[10px] tabular-nums",
            mine ? "text-primary-foreground/75" : "text-muted-foreground",
          )}
        >
          <span>{formatAudioClock(currentMs)}</span>
          <span>{formatAudioClock(total)}</span>
        </div>
      </div>
    </div>
  );
}

function formatAudioClock(ms) {
  const total = Math.max(0, Math.round((Number(ms) || 0) / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function ChatFileLink({ bookingId, uploadId, fileName, sizeBytes, mine }) {
  async function openFile() {
    try {
      const url = await fetchChatFileObjectUrl(bookingId, uploadId);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName || "file";
      a.target = "_blank";
      a.rel = "noreferrer";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch {
      toast.error("Fayl açıla bilmədi");
    }
  }
  return (
    <button
      type="button"
      onClick={() => void openFile()}
      className={cn(
        "flex max-w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px]",
        mine ? "bg-primary-foreground/10 hover:bg-primary-foreground/15" : "bg-background/80 hover:bg-background",
      )}
    >
      <FileText className="h-4 w-4 shrink-0" />
      <span className="min-w-0">
        <span className="block truncate font-medium">{fileName || "fayl"}</span>
        {sizeBytes != null && (
          <span className={cn("text-[10px]", mine ? "text-primary-foreground/70" : "text-muted-foreground")}>
            {formatFileSize(sizeBytes)}
          </span>
        )}
      </span>
    </button>
  );
}

function DeliveryTicks({ delivery }) {
  const seen = delivery === "seen";
  const delivered = delivery === "delivered" || seen;
  const Icon = delivered ? CheckCheck : Check;
  return (
    <span className="inline-flex items-center gap-0.5" title={deliveryLabel(delivery)}>
      <Icon className="h-3 w-3" aria-hidden />
    </span>
  );
}

function rankDelivery(current, next) {
  const order = { sent: 0, delivered: 1, seen: 2 };
  const a = order[current] ?? 0;
  const b = order[next] ?? 0;
  return b >= a ? next : current;
}

function readImageSize(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({});
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}
