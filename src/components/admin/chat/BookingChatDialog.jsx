import { useEffect, useRef, useState } from "react";
import { Check, CheckCheck, MessageSquare, Send, User } from "lucide-react";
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
  deliveryLabel,
  fetchMessages,
  formatChatTime,
  markMessagesSeen,
  sendMessage,
  sendTyping,
  subscribeMessages,
} from "@/lib/booking-chat";

/** Two-way conversation between the service and the customer for one booking. */
export function BookingChatDialog({ bookingRef, customerName, subtitle, onOpenChange }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [closed, setClosed] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);
  const endRef = useRef(null);
  const typingTimer = useRef(null);
  const typingIdle = useRef(null);
  const lastTypingSent = useRef(false);

  useEffect(() => {
    if (!bookingRef) return;
    let alive = true;
    setLoading(true);
    setMessages([]);
    setClosed(false);
    setPeerTyping(false);
    fetchMessages(bookingRef)
      .then((page) => {
        if (!alive) return;
        setMessages(page.messages);
        setClosed(page.conversation?.state && page.conversation.state !== "open");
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
      window.clearTimeout(typingTimer.current);
      window.clearTimeout(typingIdle.current);
      if (lastTypingSent.current) {
        void sendTyping(bookingRef, false);
        lastTypingSent.current = false;
      }
    };
  }, [bookingRef]);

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
      const row = await sendMessage(bookingRef, text);
      if (row) {
        setMessages((prev) =>
          prev.some((x) => x.id === row.id || x.clientMessageId === row.clientMessageId) ? prev : [...prev, row],
        );
      }
      setText("");
    } catch (err) {
      toast.error(err?.message || "Mesaj göndərilmədi");
    } finally {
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
            {[customerName, subtitle].filter(Boolean).join(" · ") || "Rezervasiya üzrə mesajlar"}
          </DialogDescription>
        </DialogHeader>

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
                        <User className="h-3 w-3" /> Müştəri
                      </span>
                    )}
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    <span
                      className={cn(
                        "mt-1 flex items-center gap-1 text-[10px] tabular-nums",
                        mine ? "justify-end text-primary-foreground/70" : "text-muted-foreground",
                      )}
                    >
                      {formatChatTime(m.created_at)}
                      {mine && <DeliveryTicks delivery={m.delivery} />}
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

        <div className="flex items-end gap-2 border-t border-border bg-muted/25 px-4 py-3">
          {closed ? (
            <p className="flex-1 py-2 text-[12.5px] text-muted-foreground">
              Bu yazışma bağlıdır (yalnız təsdiq gözləyən rezervasiyada açıqdır).
            </p>
          ) : (
            <>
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
              <Button
                size="icon"
                className="h-[42px] w-[42px] shrink-0"
                disabled={!text.trim() || sending}
                onClick={() => void submit()}
                aria-label="Mesajı göndər"
              >
                <Send className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DeliveryTicks({ delivery }) {
  const seen = delivery === "seen";
  const delivered = delivery === "delivered" || seen;
  const Icon = delivered ? CheckCheck : Check;
  return (
    <span className="inline-flex items-center gap-0.5" title={deliveryLabel(delivery)}>
      <Icon className={cn("h-3 w-3", seen && "opacity-100")} aria-hidden />
    </span>
  );
}

function rankDelivery(current, next) {
  const order = { sent: 0, delivered: 1, seen: 2 };
  const a = order[current] ?? 0;
  const b = order[next] ?? 0;
  return b >= a ? next : current;
}
