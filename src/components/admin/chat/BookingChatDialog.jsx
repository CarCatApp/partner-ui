import { useEffect, useRef, useState } from "react";
import { MessageSquare, Send, User } from "lucide-react";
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
import { fetchMessages, formatChatTime, sendMessage, subscribeMessages } from "@/lib/booking-chat";

/** Two-way conversation between the service and the customer for one booking. */
export function BookingChatDialog({ bookingRef, customerName, subtitle, onOpenChange }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [closed, setClosed] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (!bookingRef) return;
    let alive = true;
    setLoading(true);
    setMessages([]);
    setClosed(false);
    fetchMessages(bookingRef)
      .then((page) => {
        if (!alive) return;
        setMessages(page.messages);
        setClosed(page.conversation?.state && page.conversation.state !== "open");
      })
      .catch((err) => alive && toast.error(err?.message || "Yazışma yüklənmədi"))
      .finally(() => alive && setLoading(false));
    const off = subscribeMessages(bookingRef, (m) =>
      setMessages((prev) => (prev.some((x) => x.id === m.id || x.clientMessageId === m.clientMessageId) ? prev : [...prev, m])),
    );
    return () => {
      alive = false;
      off();
    };
  }, [bookingRef]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function submit() {
    if (!bookingRef || !text.trim() || sending || closed) return;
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
          ) : messages.length === 0 ? (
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
                        "mt-1 block text-[10px] tabular-nums",
                        mine ? "text-primary-foreground/70" : "text-muted-foreground",
                      )}
                    >
                      {formatChatTime(m.created_at)}
                    </span>
                  </div>
                </div>
              );
            })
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
                onChange={(e) => setText(e.target.value)}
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
