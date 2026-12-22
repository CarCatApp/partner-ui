import { apiBaseUrl, appHref } from "@/config";
import {
  isCooperationSuspended,
  redirectIfAccessExpired,
  redirectToLogin,
  readSession,
} from "@/lib/auth";
import type {
  ChatAttachment,
  ChatBooking,
  ChatConversation,
  ChatInbox,
  ChatLivePayload,
  ChatMessageRow,
  ChatProposal,
  ChatRole,
  ChatThread,
  Delivery,
  TimeOptions,
} from "@/types/api";
import type { Booking, BookingTab } from "@/lib/bookings/booking";

/** Booking id, or "d:<conversation id>" for a chat without a booking. */
export type ChatRef = string | number;

export interface ChatReply {
  id: string;
  fromRole: ChatRole | "";
  kind: string;
  text: string;
  fileName: string;
}

/** Message in the shape the chat shows. */
export interface ChatMessage {
  id: string | number;
  clientMessageId: string;
  sender: "admin" | "customer";
  fromRole: ChatRole;
  kind: string;
  body: string;
  created_at?: string;
  delivery: Delivery;
  attachment: ChatAttachment | null;
  replyTo: ChatReply | null;
  proposal: ChatProposal | null;
}

/** Asks the bookings page to show a booking. */
export interface OpenBookingRequest {
  ref: string;
  tab: BookingTab;
}

export type ChatEvent =
  | { type: "new_message" | "time_proposal"; message: ChatMessage }
  | { type: "message_delivery"; clientMessageId?: string; delivery?: Delivery }
  | { type: "message_read"; clientMessageIds: string[]; delivery: "seen" }
  | { type: "typing"; isTyping: boolean; fromRole?: ChatRole; authorId?: number }
  | { type: "presence"; role?: ChatRole; online: boolean };

type ChatLabels = Partial<Record<"image" | "audio" | "file" | "time" | "empty", string>>;

function readLang() {
  if (typeof window === "undefined") return "az";
  try {
    return localStorage.getItem("lang") || "az";
  } catch {
    return "az";
  }
}

function authHeaders() {
  const token = readSession().token;
  const headers: Record<string, string> = { "Accept-Language": readLang() };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function apiMessage(res: Response): Promise<string> {
  const text = await res.text();
  if (!text) return `${res.status}`;
  try {
    const data = JSON.parse(text);
    return data?.message || data?.error || text.slice(0, 180);
  } catch {
    return text.slice(0, 180);
  }
}

async function staffFetch(url: string, options?: RequestInit): Promise<Response> {
  if (redirectIfAccessExpired()) return new Promise<never>(() => {});
  const res = await fetch(url, options);
  if (res.status === 401) {
    redirectToLogin();
    return new Promise<never>(() => {});
  }
  if (res.status === 403) {
    const message = await apiMessage(res.clone());
    if (message === "Staff token required" || isCooperationSuspended(message)) {
      redirectToLogin();
      return new Promise<never>(() => {});
    }
  }
  return res;
}

function threadOf(ref: ChatRef) {
  if (typeof ref === "string" && ref.startsWith("d:")) {
    return { direct: true, id: ref.slice(2) };
  }
  return { direct: false, id: ref };
}

function staffBase(ref: ChatRef) {
  const thread = threadOf(ref);
  if (thread.direct) return `${apiBaseUrl}/api/v1/booking/staff/direct/${thread.id}`;
  return `${apiBaseUrl}/api/v1/booking/staff/bookings/${thread.id}`;
}

function messagesUrl(bookingId: ChatRef) {
  return `${staffBase(bookingId)}/messages`;
}

function liveUrl(bookingId: ChatRef) {
  return `${staffBase(bookingId)}/messages/live`;
}

function readUrl(bookingId: ChatRef) {
  return `${staffBase(bookingId)}/read`;
}

function typingUrl(bookingId: ChatRef) {
  return `${staffBase(bookingId)}/typing`;
}

function uploadsUrl(bookingId: ChatRef) {
  return `${staffBase(bookingId)}/uploads`;
}

function audioUrl(bookingId: ChatRef) {
  return `${staffBase(bookingId)}/audio`;
}

export function staffFileUrl(bookingId: ChatRef, uploadId: string) {
  return `${staffBase(bookingId)}/uploads/${uploadId}/file`;
}

/** Auth-gated file bytes as object URL (revoke when done). */
export async function fetchChatFileObjectUrl(bookingId: ChatRef, uploadId: string) {
  const res = await staffFetch(staffFileUrl(bookingId, uploadId), { headers: authHeaders() });
  if (!res.ok) throw new Error(await apiMessage(res));
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

/** Map API message → dialog row (mine = branch). */
export function mapChatMessage(m: ChatMessageRow | null | undefined): ChatMessage | null {
  if (!m) return null;
  const mine = m.fromRole === "branch";
  const att = m.attachment || null;
  return {
    id: m.serverId || m.clientMessageId,
    clientMessageId: m.clientMessageId,
    sender: mine ? "admin" : "customer",
    fromRole: m.fromRole,
    kind: m.kind || "text",
    body: m.text || "",
    created_at: m.createdAt,
    delivery: m.delivery || "sent",
    attachment: att
      ? {
          uploadId: att.uploadId,
          kind: att.kind,
          fileName: att.fileName,
          sizeBytes: att.sizeBytes,
          durationMs: att.durationMs,
          mime: att.mime || att.contentType,
          width: att.width,
          height: att.height,
          unavailable: Boolean(att.unavailable),
        }
      : null,
    replyTo: mapReply(m.replyTo),
    proposal: m.proposal
      ? {
          id: m.proposal.id,
          status: m.proposal.status,
          fromTime: m.proposal.fromTime,
          toTime: m.proposal.toTime,
          day: m.proposal.day,
        }
      : null,
  };
}

export function deliveryLabel(delivery: Delivery) {
  if (delivery === "seen") return "görüldü";
  if (delivery === "delivered") return "iletildi";
  return "gönderildi";
}

export function formatFileSize(bytes: number | null | undefined) {
  if (bytes == null || Number.isNaN(Number(bytes))) return "";
  const n = Number(bytes);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Chat stays writable for every booking status, including rejected and cancelled. */
export function isChatOpenStatus() {
  return true;
}

export async function fetchMessages(
  bookingId: ChatRef,
): Promise<{ messages: ChatMessage[]; conversation: ChatConversation | null }> {
  const res = await staffFetch(`${messagesUrl(bookingId)}?limit=40`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  const data = await res.json();
  const rows = Array.isArray(data?.messages)
    ? data.messages.map(mapChatMessage).filter(Boolean)
    : [];
  return { messages: rows, conversation: data?.conversation || null };
}

export function newClientMessageId() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function withReply<T extends object>(
  payload: T,
  repliedMessageId: number | undefined,
): T & { repliedMessageId?: number } {
  const id = Number(repliedMessageId);
  if (Number.isFinite(id) && id > 0) return { ...payload, repliedMessageId: id };
  return payload;
}

function mapReply(reply: ChatMessageRow["replyTo"]): ChatReply | null {
  if (!reply?.serverId) return null;
  return {
    id: String(reply.serverId),
    fromRole: reply.fromRole || "",
    kind: reply.kind || "",
    text: reply.text || "",
    fileName: reply.fileName || "",
  };
}

export async function sendMessage(bookingId: ChatRef, body: string, repliedMessageId?: number) {
  const text = String(body || "").trim();
  if (!text) return null;
  const res = await staffFetch(messagesUrl(bookingId), {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(
      withReply(
        {
          clientMessageId: newClientMessageId(),
          kind: "text",
          text,
          createdAt: new Date().toISOString(),
        },
        repliedMessageId,
      ),
    ),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return mapChatMessage(await res.json());
}

function detectKind(file: File) {
  const name = (file?.name || "").toLowerCase();
  const type = (file?.type || "").toLowerCase();
  if (type.startsWith("image/") || /\.(jpe?g|png|webp)$/.test(name)) return "image";
  return "file";
}

/** Upload then send image/file message. */
export async function sendMediaMessage(
  bookingId: ChatRef,
  file: File,
  {
    width,
    height,
    repliedMessageId,
  }: { width?: number; height?: number; repliedMessageId?: number } = {},
) {
  if (!file) return null;
  const kind = detectKind(file);
  const clientMessageId = newClientMessageId();
  const form = new FormData();
  form.append("file", file);
  form.append("kind", kind);
  form.append("clientMessageId", clientMessageId);
  form.append("fileName", file.name || "file");
  if (width != null) form.append("width", String(width));
  if (height != null) form.append("height", String(height));

  const up = await staffFetch(uploadsUrl(bookingId), {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });
  if (!up.ok) throw new Error(await apiMessage(up));
  const attachment = await up.json();

  const res = await staffFetch(messagesUrl(bookingId), {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(
      withReply(
        {
          clientMessageId,
          kind,
          uploadId: attachment.uploadId,
          fileName: attachment.fileName,
          sizeBytes: attachment.sizeBytes,
          width: width ?? attachment.width,
          height: height ?? attachment.height,
          createdAt: new Date().toISOString(),
        },
        repliedMessageId,
      ),
    ),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return mapChatMessage(await res.json());
}

/** Upload a voice recording, then send it as an audio message. The server names the file. */
export async function sendAudioMessage(
  bookingId: ChatRef,
  file: File,
  durationMs: number,
  repliedMessageId?: number,
) {
  if (!file) return null;
  const clientMessageId = newClientMessageId();
  const form = new FormData();
  form.append("file", file);
  const up = await staffFetch(audioUrl(bookingId), {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });
  if (!up.ok) throw new Error(await apiMessage(up));
  const attachment = await up.json();
  const res = await staffFetch(messagesUrl(bookingId), {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(
      withReply(
        {
          clientMessageId,
          kind: "audio",
          uploadId: attachment.uploadId,
          durationMs: durationMs ?? attachment.durationMs,
          sizeBytes: attachment.sizeBytes,
          createdAt: new Date().toISOString(),
        },
        repliedMessageId,
      ),
    ),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return mapChatMessage(await res.json());
}

export async function fetchTimeOptions(bookingId: ChatRef): Promise<TimeOptions> {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/bookings/${bookingId}/time-options`,
    {
      headers: authHeaders(),
    },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function proposeTime(bookingId: ChatRef, rangeId: number) {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/bookings/${bookingId}/time-proposals`,
    {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ rangeId }),
    },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return mapChatMessage(await res.json());
}

export async function markMessagesSeen(bookingId: ChatRef, clientMessageIds: string[]) {
  const ids = (clientMessageIds || []).filter(Boolean);
  if (!ids.length) return;
  const res = await staffFetch(readUrl(bookingId), {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ clientMessageIds: ids }),
  });
  if (!res.ok && res.status !== 204) throw new Error(await apiMessage(res));
}

export async function sendTyping(bookingId: ChatRef, isTyping: boolean) {
  const res = await staffFetch(typingUrl(bookingId), {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ isTyping: Boolean(isTyping) }),
  });
  if (!res.ok && res.status !== 204) {
    /* typing best-effort */
  }
}

/** Staff chat dock list for one branch. Head may omit branchId to only load branch options. */
export async function fetchChatInbox(branchId: number | null): Promise<ChatInbox> {
  const query = new URLSearchParams();
  if (branchId != null) query.set("branchId", String(branchId));
  const qs = query.toString();
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/chat/inbox${qs ? `?${qs}` : ""}`,
    { headers: authHeaders() },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  const data = await res.json();
  return {
    threads: Array.isArray(data?.threads) ? data.threads : [],
    directThreads: Array.isArray(data?.directThreads) ? data.directThreads : [],
    branches: Array.isArray(data?.branches) ? data.branches : [],
  };
}

/** Head admin: all-branch live (chat events include branchId). */
export function openHeadChatLive(signal: AbortSignal) {
  return staffFetch(`${apiBaseUrl}/api/v1/booking/staff/live/head`, {
    headers: { ...authHeaders(), Accept: "text/event-stream" },
    signal,
  });
}

export function previewChatLine(thread: ChatThread, youLabel = "Siz", labels?: ChatLabels) {
  if (!thread) return "";
  const kind = thread.lastMessageKind || "text";
  const media: ChatLabels = labels || {};
  let body = "";
  if (kind === "image") body = media.image || "Şəkil";
  else if (kind === "audio") body = media.audio || "Səs mesajı";
  else if (kind === "file") body = media.file || "Fayl";
  else if (kind === "time_proposal") body = media.time || "Vaxt təklifi";
  else body = String(thread.lastMessageText || "").trim();
  if (!body) body = media.empty || "Mesaj";
  if (thread.lastMessageFromRole === "branch") {
    return `${youLabel}: ${body}`;
  }
  return body;
}

export function formatChatListDate(iso: string | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString("az-AZ", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  }
  return d.toLocaleDateString("az-AZ", { day: "numeric", month: "short" });
}

export function formatChatSlot(iso: string | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const hour = String(d.getHours()).padStart(2, "0");
  const minute = String(d.getMinutes()).padStart(2, "0");
  return `${day}.${month}.${d.getFullYear()} ${hour}:${minute}`;
}

export function bookingContextLine(row: ChatThread, emptyLabel: string) {
  const booking = row?.booking;
  if (!booking) return emptyLabel;
  const when = formatChatSlot(booking.slotStart);
  const base = [booking.bookingNumber, when].filter(Boolean).join(" · ");
  const extra = Number(row.otherActiveBookings) > 0 ? ` +${row.otherActiveBookings}` : "";
  return `${base}${extra}`;
}

const OPEN_BOOKING_KEY = "carcat-open-booking";

export function requestOpenBooking(booking: ChatBooking) {
  const ref = booking?.bookingNumber || booking?.ref || "";
  if (!ref) return;
  const status = String(booking.status || "").toLowerCase();
  const tab: BookingTab =
    status === "pending"
      ? "pending"
      : status === "completed"
        ? "completed"
        : status === "rejected" ||
            status === "cancelled" ||
            status === "canceled" ||
            status === "no_show"
          ? "rejected"
          : "confirmed";
  const detail = { ref, tab };
  const path = String(window.location.pathname || "").replace(/\/$/, "") || "/";
  const onDashboard = path === "/" || path.endsWith("/dashboard");
  if (!onDashboard) {
    sessionStorage.setItem(OPEN_BOOKING_KEY, JSON.stringify(detail));
    window.location.href = appHref("/dashboard");
    return;
  }
  window.dispatchEvent(new CustomEvent("carcat-open-booking", { detail }));
}

export function takeOpenBookingRequest(): OpenBookingRequest | null {
  try {
    const raw = sessionStorage.getItem(OPEN_BOOKING_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(OPEN_BOOKING_KEY);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function subscribeMessages(bookingId: ChatRef, onEvent: (event: ChatEvent) => void) {
  const controller = new AbortController();
  let stopped = false;
  const run = async () => {
    let buf = "";
    while (!stopped) {
      try {
        const res = await staffFetch(liveUrl(bookingId), {
          headers: { ...authHeaders(), Accept: "text/event-stream" },
          signal: controller.signal,
        });
        if (!res.ok || !res.body) throw new Error("live");
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        while (!stopped) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const parsed = takeChatLive(buf);
          buf = parsed.rest;
          for (const payload of parsed.events) {
            const type = payload?.event;
            if (type === "new_message" && payload.message) {
              const row = mapChatMessage(payload.message);
              if (row) onEvent({ type: "new_message", message: row });
            } else if (type === "message_delivery") {
              onEvent({
                type: "message_delivery",
                clientMessageId: payload.clientMessageId,
                delivery: payload.delivery,
              });
            } else if (type === "message_read") {
              onEvent({
                type: "message_read",
                clientMessageIds: payload.clientMessageIds || [],
                delivery: "seen",
              });
            } else if (type === "typing") {
              onEvent({
                type: "typing",
                isTyping: Boolean(payload.isTyping),
                fromRole: payload.fromRole,
                authorId: payload.authorId,
              });
            } else if (type === "time_proposal" && payload.message) {
              const row = mapChatMessage(payload.message);
              if (row) onEvent({ type: "time_proposal", message: row });
            } else if (type === "presence") {
              onEvent({
                type: "presence",
                role: payload.role,
                online: Boolean(payload.online),
              });
            }
          }
        }
      } catch (err) {
        if (stopped || (err instanceof Error && err.name === "AbortError")) return;
      }
      if (stopped) return;
      await new Promise((r) => setTimeout(r, 1500));
    }
  };
  void run();
  return () => {
    stopped = true;
    controller.abort();
  };
}

function takeChatLive(buffer: string) {
  const events: ChatLivePayload[] = [];
  let rest = buffer.replace(/\r\n/g, "\n");
  while (true) {
    const cut = rest.indexOf("\n\n");
    if (cut < 0) break;
    const block = rest.slice(0, cut);
    rest = rest.slice(cut + 2);
    let name = "message";
    const data = [];
    for (const line of block.split("\n")) {
      if (line.startsWith(":")) continue;
      if (line.startsWith("event:")) name = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).trim());
    }
    if (data.length === 0) continue;
    if (
      name !== "new_message" &&
      name !== "message_delivery" &&
      name !== "message_read" &&
      name !== "typing" &&
      name !== "presence" &&
      name !== "time_proposal"
    ) {
      continue;
    }
    try {
      const payload = JSON.parse(data.join("\n"));
      if (!payload.event) payload.event = name;
      events.push(payload);
    } catch {
      /* skip */
    }
  }
  return { events, rest };
}

export function formatChatTime(iso: string | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString("az-AZ", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

export const CHAT_ACCEPT =
  "image/jpeg,image/png,image/webp,.pdf,.doc,.docx,.xls,.xlsx,.txt,application/pdf";
