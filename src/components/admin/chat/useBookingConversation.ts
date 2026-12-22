import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  fetchMessages,
  fetchTimeOptions,
  markMessagesSeen,
  proposeTime,
  sendAudioMessage,
  sendMediaMessage,
  sendMessage,
  sendTyping,
  subscribeMessages,
} from "@/lib/booking-chat";
import { setOpenChatBookingId } from "@/lib/open-chat-booking";
import { useLang } from "@/components/admin/LanguageProvider";
import { errorMessage } from "@/lib/utils";
import type { ChangeEvent } from "react";
import type { ChatRole, Delivery, OfferDay } from "@/types/api";
import type { ReplyTarget } from "@/components/admin/chat/chat-parts";
import type { ChatMessage, ChatRef } from "@/lib/booking-chat";

/** Latest message of a chat, for the list of conversations. */
export interface ChatActivity {
  at: string;
  kind: string;
  text: string;
  fromRole: ChatRole;
}

function rankDelivery(current: Delivery, next: Delivery) {
  const order = { sent: 0, delivered: 1, seen: 2 };
  const a = order[current] ?? 0;
  const b = order[next] ?? 0;
  return b >= a ? next : current;
}

function readImageSize(file: File): Promise<{ width?: number; height?: number }> {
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

interface ConversationOptions {
  bookingRef: ChatRef | null;
  bookingStatus?: string;
  onActivity?: (activity: ChatActivity) => void;
  onSeen?: () => void;
}

/**
 * Booking conversation state shared by the row dialog and the messages page.
 * Visual shells stay outside; send, read, live events and uploads stay here.
 */
export function useBookingConversation({
  bookingRef,
  bookingStatus,
  onActivity,
  onSeen,
}: ConversationOptions) {
  const { t } = useLang();
  const tRef = useRef(t);
  tRef.current = t;
  const onActivityRef = useRef(onActivity);
  onActivityRef.current = onActivity;
  const onSeenRef = useRef(onSeen);
  onSeenRef.current = onSeen;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [closed, setClosed] = useState(false);
  const [timeChangeAllowed, setTimeChangeAllowed] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);
  const [customerOnline, setCustomerOnline] = useState<boolean | null>(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerDays, setOfferDays] = useState<OfferDay[]>([]);
  const [offerDay, setOfferDay] = useState("");
  const [offerName, setOfferName] = useState("");
  const [offerLoading, setOfferLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordMs, setRecordMs] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordStartedRef = useRef(0);
  const recordTickRef = useRef<number | undefined>(undefined);
  const recordLockRef = useRef(false);
  const typingTimer = useRef<number | undefined>(undefined);
  const typingIdle = useRef<number | undefined>(undefined);
  const lastTypingSent = useRef(false);

  function bump(kind: string, body: string, fromRole: ChatRole) {
    onActivityRef.current?.({
      at: new Date().toISOString(),
      kind: kind || "text",
      text: body || "",
      fromRole: fromRole || "branch",
    });
  }

  function stopRecorder() {
    window.clearInterval(recordTickRef.current);
    recordTickRef.current = undefined;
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

  useEffect(() => {
    setOpenChatBookingId(bookingRef || null);
    return () => setOpenChatBookingId(null);
  }, [bookingRef]);

  useEffect(() => {
    if (!bookingRef) return undefined;
    let alive = true;
    setLoading(true);
    setMessages([]);
    setReplyTarget(null);
    setClosed(false);
    setTimeChangeAllowed(false);
    setPeerTyping(false);
    setCustomerOnline(null);
    setOfferOpen(false);
    setText("");
    fetchMessages(bookingRef)
      .then((page) => {
        if (!alive) return;
        setMessages(page.messages);
        setClosed(false);
        setTimeChangeAllowed(Boolean(page.conversation?.timeChangeAllowed));
        const unread = (page.messages || [])
          .filter((m) => m.sender === "customer" && m.delivery !== "seen")
          .map((m) => m.clientMessageId)
          .filter(Boolean);
        if (unread.length) {
          void markMessagesSeen(bookingRef, unread)
            .then(() => onSeenRef.current?.())
            .catch(() => {});
        } else {
          onSeenRef.current?.();
        }
      })
      .catch((err) => alive && toast.error(errorMessage(err) || tRef.current("chat.errLoad")))
      .finally(() => alive && setLoading(false));

    const off = subscribeMessages(bookingRef, (ev) => {
      if (!alive) return;
      if (ev.type === "new_message" && ev.message) {
        setMessages((prev) => {
          if (
            prev.some(
              (x) => x.id === ev.message.id || x.clientMessageId === ev.message.clientMessageId,
            )
          ) {
            return prev;
          }
          return [...prev, ev.message];
        });
        bump(
          ev.message.kind,
          ev.message.body,
          ev.message.sender === "admin" ? "branch" : "customer",
        );
        if (ev.message.sender === "customer" && ev.message.clientMessageId) {
          void markMessagesSeen(bookingRef, [ev.message.clientMessageId])
            .then(() => onSeenRef.current?.())
            .catch(() => {});
        }
      } else if (ev.type === "message_delivery" && ev.clientMessageId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.clientMessageId === ev.clientMessageId
              ? { ...m, delivery: rankDelivery(m.delivery, ev.delivery ?? m.delivery) }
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
    // Conversation lifecycle follows the booking. Status no longer closes the thread.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingRef]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, peerTyping]);

  function onTextChange(value: string) {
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
    const sent = text.trim();
    if (!bookingRef || !sent || sending || closed) return;
    if (lastTypingSent.current) {
      lastTypingSent.current = false;
      void sendTyping(bookingRef, false);
    }
    setSending(true);
    try {
      const row = await sendMessage(bookingRef, sent, replyTarget?.id);
      if (row) {
        setMessages((prev) =>
          prev.some((x) => x.id === row.id || x.clientMessageId === row.clientMessageId)
            ? prev
            : [...prev, row],
        );
      }
      bump("text", sent, "branch");
      setText("");
      setReplyTarget(null);
    } catch (err) {
      toast.error(errorMessage(err) || tRef.current("chat.errSend"));
    } finally {
      setSending(false);
    }
  }

  async function onPickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !bookingRef || closed || sending) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error(tRef.current("chat.errFileSize"));
      return;
    }
    setSending(true);
    try {
      let width: number | undefined;
      let height: number | undefined;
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
          prev.some((x) => x.id === row.id || x.clientMessageId === row.clientMessageId)
            ? prev
            : [...prev, row],
        );
      }
      bump(file.type.startsWith("image/") ? "image" : "file", "", "branch");
      setReplyTarget(null);
    } catch (err) {
      toast.error(errorMessage(err) || tRef.current("chat.errFile"));
    } finally {
      setSending(false);
    }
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
      toast.error(errorMessage(err) || tRef.current("chat.errSlots"));
      setOfferOpen(false);
    } finally {
      setOfferLoading(false);
    }
  }

  async function chooseSlot(rangeId: number) {
    if (!bookingRef || sending) return;
    setSending(true);
    try {
      const row = await proposeTime(bookingRef, rangeId);
      if (row) {
        setMessages((prev) =>
          prev.some((x) => x.clientMessageId === row.clientMessageId) ? prev : [...prev, row],
        );
      }
      bump("time_proposal", "", "branch");
      setOfferOpen(false);
    } catch (err) {
      toast.error(errorMessage(err) || tRef.current("chat.errOffer"));
    } finally {
      setSending(false);
    }
  }

  async function startRecording() {
    if (!bookingRef || closed || sending || recording) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error(tRef.current("chat.errNoRecorder"));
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
      toast.error(tRef.current("chat.errMic"));
    }
  }

  function takeRecording(): Promise<{ blob: Blob; elapsed: number; type: string } | null> {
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
    if (recordLockRef.current || !bookingRef) return;
    recordLockRef.current = true;
    setSending(true);
    try {
      const taken = await takeRecording();
      recorderRef.current = null;
      stopRecorder();
      setRecording(false);
      setRecordMs(0);
      if (!taken?.blob || taken.blob.size < 800) {
        toast.error(tRef.current("chat.errAudioShort"));
        return;
      }
      const ext = taken.type.includes("mp4") ? "m4a" : "webm";
      const file = new File([taken.blob], `voice.${ext}`, { type: taken.type });
      const row = await sendAudioMessage(bookingRef, file, taken.elapsed, replyTarget?.id);
      if (row) {
        setMessages((prev) =>
          prev.some((x) => x.id === row.id || x.clientMessageId === row.clientMessageId)
            ? prev
            : [...prev, row],
        );
      }
      bump("audio", "", "branch");
      setReplyTarget(null);
    } catch (err) {
      toast.error(errorMessage(err) || tRef.current("chat.errAudio"));
    } finally {
      recordLockRef.current = false;
      setSending(false);
    }
  }

  return {
    messages,
    text,
    replyTarget,
    setReplyTarget,
    loading,
    sending,
    closed,
    timeChangeAllowed,
    peerTyping,
    customerOnline,
    offerOpen,
    setOfferOpen,
    offerDays,
    offerDay,
    setOfferDay,
    offerName,
    offerLoading,
    recording,
    recordMs,
    endRef,
    fileRef,
    onTextChange,
    submit,
    onPickFile,
    discardRecording,
    openOffers,
    chooseSlot,
    startRecording,
    sendRecording,
  };
}
