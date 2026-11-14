import { apiBaseUrl } from "@/config";
import {
  isCooperationSuspended,
  redirectIfAccessExpired,
  redirectToLogin,
  readSession,
} from "@/lib/auth";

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
  const headers = { "Accept-Language": readLang() };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function apiMessage(res) {
  const text = await res.text();
  if (!text) return `${res.status}`;
  try {
    const data = JSON.parse(text);
    return data?.message || data?.error || text.slice(0, 180);
  } catch {
    return text.slice(0, 180);
  }
}

async function staffFetch(url, options) {
  if (redirectIfAccessExpired()) return new Promise(() => {});
  const res = await fetch(url, options);
  if (res.status === 401) {
    redirectToLogin();
    return new Promise(() => {});
  }
  if (res.status === 403) {
    const message = await apiMessage(res.clone());
    if (message === "Staff token required" || isCooperationSuspended(message)) {
      redirectToLogin();
      return new Promise(() => {});
    }
  }
  return res;
}

function messagesUrl(bookingId) {
  return `${apiBaseUrl}/api/v1/booking/staff/bookings/${bookingId}/messages`;
}

function liveUrl(bookingId) {
  return `${apiBaseUrl}/api/v1/booking/staff/bookings/${bookingId}/messages/live`;
}

/** Map API message → dialog row (mine = branch). */
export function mapChatMessage(m) {
  if (!m) return null;
  const mine = m.fromRole === "branch";
  return {
    id: m.serverId || m.clientMessageId,
    clientMessageId: m.clientMessageId,
    sender: mine ? "admin" : "customer",
    fromRole: m.fromRole,
    body: m.text || "",
    created_at: m.createdAt,
    delivery: m.delivery,
  };
}

/** Newest page first load; rows oldest→newest for UI. */
export async function fetchMessages(bookingId) {
  const res = await staffFetch(`${messagesUrl(bookingId)}?limit=40`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  const data = await res.json();
  const rows = Array.isArray(data?.messages) ? data.messages.map(mapChatMessage).filter(Boolean) : [];
  return { messages: rows, conversation: data?.conversation || null };
}

export function newClientMessageId() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function sendMessage(bookingId, body) {
  const text = String(body || "").trim();
  if (!text) return null;
  const res = await staffFetch(messagesUrl(bookingId), {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({
      clientMessageId: newClientMessageId(),
      kind: "text",
      text,
      createdAt: new Date().toISOString(),
    }),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return mapChatMessage(await res.json());
}

/**
 * Live SSE for one booking. onMessage(mappedRow). Returns unsubscribe.
 * Same fetch+stream pattern as booking arrivals (auth header).
 */
export function subscribeMessages(bookingId, onMessage) {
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
            if (payload?.event !== "new_message" || !payload.message) continue;
            const row = mapChatMessage(payload.message);
            if (row) onMessage(row);
          }
        }
      } catch (err) {
        if (stopped || err?.name === "AbortError") return;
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

function takeChatLive(buffer) {
  const events = [];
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
    if (name !== "new_message" || data.length === 0) continue;
    try {
      events.push(JSON.parse(data.join("\n")));
    } catch {
      /* skip broken frame */
    }
  }
  return { events, rest };
}

export function formatChatTime(iso) {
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
