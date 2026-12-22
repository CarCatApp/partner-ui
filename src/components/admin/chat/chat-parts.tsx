import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, CheckCheck, FileText, Pause, Play, X } from "lucide-react";
import { toast } from "sonner";
import { fetchChatFileObjectUrl, formatFileSize } from "@/lib/booking-chat";
import { useLang } from "@/components/admin/LanguageProvider";
import { cn } from "@/lib/utils";
import type { ChatMessage, ChatRef, ChatReply } from "@/lib/booking-chat";
import type { Translate } from "@/types/common";
import type { Delivery } from "@/types/api";

/** Message being answered, with the line that shows it. */
export type ReplyTarget = NonNullable<ReturnType<typeof replyDraft>>;

type Quoted = Pick<ChatReply, "kind" | "text" | "fileName"> & { fromRole: string };

export function serverMessageId(message: ChatMessage) {
  const raw = message?.id;
  if (raw == null || String(raw).includes("_")) return null;
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? id : null;
}

export function replyWho(reply: Quoted, t: Translate) {
  if (reply?.fromRole === "branch") return t("chat.you");
  if (reply?.fromRole === "system") return t("chat.replySystem");
  return t("chat.customer");
}

export function replyLine(reply: Quoted, t: Translate) {
  if (reply?.text) return reply.text;
  if (reply?.kind === "image") return t("chat.replyImage");
  if (reply?.kind === "audio") return t("chat.replyAudio");
  if (reply?.kind === "file") return reply.fileName || t("chat.replyFile");
  if (reply?.kind === "time_proposal") return t("chat.replyTime");
  return reply?.fileName || "";
}

export function replyDraft(message: ChatMessage, t: Translate) {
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

interface ReplyQuoteProps {
  reply: Quoted;
  mine: boolean;
  t: Translate;
}

export function ReplyQuote({ reply, mine, t }: ReplyQuoteProps) {
  return (
    <div
      className={cn(
        "mb-1.5 rounded-md border-l-2 px-2 py-1",
        mine
          ? "border-primary-foreground/70 bg-primary-foreground/15 text-primary-foreground"
          : "border-foreground bg-background text-foreground",
      )}
    >
      <p className="text-[10.5px] font-semibold">{replyWho(reply, t)}</p>
      <p
        className={cn(
          "truncate text-[11.5px]",
          mine ? "text-primary-foreground/80" : "text-muted-foreground",
        )}
      >
        {replyLine(reply, t)}
      </p>
    </div>
  );
}

export function DeliveryTicks({ delivery }: { delivery: Delivery }) {
  const { t } = useLang();
  const seen = delivery === "seen";
  const delivered = delivery === "delivered" || seen;
  const Icon = delivered ? CheckCheck : Check;
  const title = seen
    ? t("chat.deliverySeen")
    : delivered
      ? t("chat.deliveryDelivered")
      : t("chat.deliverySent");
  return (
    <span className={cn("inline-flex items-center", seen && "text-sky-500")} title={title}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
    </span>
  );
}

function proposalStatus(status: string | undefined, t: Translate) {
  if (status === "accepted") return t("chat.proposalAccepted");
  if (status === "declined") return t("chat.proposalDeclined");
  if (status === "superseded") return t("chat.proposalSuperseded");
  return t("chat.proposalPending");
}

interface MessageBodyProps {
  bookingId: ChatRef;
  message: ChatMessage;
  mine: boolean;
  frame?: "inline" | "page";
}

export function MessageBody({ bookingId, message, mine, frame = "inline" }: MessageBodyProps) {
  const { t } = useLang();
  if (message.kind === "image" && message.attachment?.uploadId) {
    return (
      <div className="space-y-1">
        <ChatImage
          bookingId={bookingId}
          uploadId={message.attachment.uploadId}
          wide={frame === "page"}
        />
        {message.body ? <p className="whitespace-pre-wrap break-words">{message.body}</p> : null}
      </div>
    );
  }
  if (message.kind === "time_proposal" && message.proposal) {
    const status = message.proposal.status;
    return (
      <div className="space-y-1">
        {message.body ? <p className="whitespace-pre-wrap break-words">{message.body}</p> : null}
        <div
          className={cn(
            "rounded-lg px-2.5 py-2",
            mine ? "bg-primary-foreground/15" : "bg-background",
          )}
        >
          <p
            className={cn(
              "text-[11px] font-medium",
              mine ? "text-primary-foreground" : "text-foreground",
            )}
          >
            {t("chat.newTime")}
          </p>
          <p
            className={cn(
              "mt-1 text-[13px] tabular-nums",
              mine ? "text-primary-foreground" : "text-foreground",
            )}
          >
            <span className={mine ? "text-primary-foreground/70" : "text-muted-foreground"}>
              {message.proposal.fromTime}
            </span>
            {" → "}
            <span className="font-semibold">
              {message.proposal.day} {message.proposal.toTime}
            </span>
          </p>
          <p
            className={cn(
              "mt-1 text-[11px]",
              status === "accepted"
                ? "text-emerald-600"
                : mine
                  ? "text-primary-foreground/75"
                  : "text-muted-foreground",
            )}
          >
            {proposalStatus(status, t)}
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
      />
    );
  }
  return <p className="whitespace-pre-wrap break-words">{message.body}</p>;
}

interface ChatImageProps {
  bookingId: ChatRef;
  uploadId: string;
  wide: boolean;
}

function ChatImage({ bookingId, uploadId, wide }: ChatImageProps) {
  const { t } = useLang();
  const [src, setSrc] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let url: string | undefined;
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

  useEffect(() => {
    if (!open) return undefined;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!src) {
    return <p className="text-[11px] text-muted-foreground">{t("chat.imageLoading")}</p>;
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block overflow-hidden rounded-2xl"
      >
        <img
          src={src}
          alt=""
          className={cn(
            "object-contain",
            wide ? "max-h-[320px] max-w-[300px]" : "max-h-56 max-w-full",
          )}
        />
      </button>
      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[80] flex items-center justify-center bg-neutral-950/80 p-4"
              onClick={() => setOpen(false)}
            >
              <button
                type="button"
                aria-label={t("chat.closeImage")}
                onClick={() => setOpen(false)}
                className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white text-neutral-950"
              >
                <X className="h-5 w-5" />
              </button>
              <img
                src={src}
                alt=""
                onClick={(event) => event.stopPropagation()}
                className="max-h-[90vh] max-w-[90vw] rounded-2xl object-contain"
              />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

export function formatAudioClock(ms: number) {
  const total = Math.max(0, Math.round((Number(ms) || 0) / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function waveformBars(seed: string) {
  let n = Number(String(seed).replace(/\D/g, "").slice(-9)) || 17;
  const bars: number[] = [];
  for (let i = 0; i < 28; i += 1) {
    n = (n * 1103515245 + 12345 + i) % 2147483647;
    bars.push(28 + (n % 72));
  }
  return bars;
}

interface ChatAudioPlayerProps {
  bookingId: ChatRef;
  uploadId: string;
  durationMs?: number;
  mine: boolean;
}

function ChatAudioPlayer({ bookingId, uploadId, durationMs, mine }: ChatAudioPlayerProps) {
  const { t } = useLang();
  const audioEl = useRef<HTMLAudioElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentMs, setCurrentMs] = useState(0);
  const [totalMs, setTotalMs] = useState(durationMs || 0);
  const bars = useRef(waveformBars(uploadId)).current;

  useEffect(() => {
    let url: string | undefined;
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
    function stopOthers(event: CustomEvent<string>) {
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
  const filled = mine ? "bg-primary-foreground" : "bg-foreground";
  const idle = mine ? "bg-primary-foreground/35" : "bg-foreground/25";

  return (
    <div
      className={cn(
        "flex min-w-[220px] items-center gap-2.5",
        mine ? "text-primary-foreground" : "text-foreground",
      )}
    >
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
          if (Number.isFinite(e.currentTarget.duration))
            setTotalMs(e.currentTarget.duration * 1000);
        }}
      />
      <button
        type="button"
        onClick={toggle}
        disabled={!src}
        aria-label={playing ? t("chat.pause") : t("chat.play")}
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-full disabled:opacity-50",
          mine ? "bg-primary-foreground text-primary" : "bg-foreground text-background",
        )}
      >
        {playing ? (
          <Pause className="h-4 w-4 fill-current" />
        ) : (
          <Play className="h-4 w-4 fill-current" />
        )}
      </button>
      <div className="min-w-0 flex-1">
        <div className="relative h-8">
          <div className="flex h-8 items-center gap-[2px]">
            {bars.map((height, index) => {
              const on = (index / bars.length) * 100 < progress;
              return (
                <span
                  key={index}
                  className={cn("w-[3px] rounded-full", on ? filled : idle)}
                  style={{ height: `${height}%` }}
                />
              );
            })}
          </div>
          <span
            className={cn(
              "pointer-events-none absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full",
              filled,
            )}
            style={{ left: `${progress}%` }}
          />
          <input
            type="range"
            min={0}
            max={Math.max(total, 1)}
            step={1}
            value={Math.min(currentMs, total || 0)}
            disabled={!src}
            aria-label={t("chat.seek")}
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

interface ChatFileLinkProps {
  bookingId: ChatRef;
  uploadId: string;
  fileName?: string;
  sizeBytes?: number;
}

function ChatFileLink({ bookingId, uploadId, fileName, sizeBytes }: ChatFileLinkProps) {
  const { t } = useLang();
  async function openFile() {
    try {
      const url: string | undefined = await fetchChatFileObjectUrl(bookingId, uploadId);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName || "file";
      a.target = "_blank";
      a.rel = "noreferrer";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch {
      toast.error(t("chat.fileOpenFail"));
    }
  }
  return (
    <button
      type="button"
      onClick={() => void openFile()}
      className="flex min-w-[200px] max-w-full items-center gap-2.5 rounded-xl border border-border bg-background px-2.5 py-2 text-left text-foreground"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-muted text-foreground">
        <FileText className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-semibold text-foreground">
          {fileName || t("chat.fileFallback")}
        </span>
        {sizeBytes != null ? (
          <span className="text-[11px] text-muted-foreground">{formatFileSize(sizeBytes)}</span>
        ) : null}
      </span>
    </button>
  );
}
