import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import meowUrl from "@/assets/booking-meow.wav";
import { openBookingLive } from "@/lib/staff-catalog";
import { notifyBookingsChanged } from "@/lib/bookings/refresh";
import { notifySlotsChanged } from "@/lib/slots/refresh";
import { useStaffProfile } from "./StaffProfileProvider";

const STORE = "partnerBookingAlerts";

function readStored() {
  try {
    const rows = JSON.parse(localStorage.getItem(STORE) || "[]");
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function writeStored(rows) {
  localStorage.setItem(STORE, JSON.stringify(rows));
}

let meow;
function armMeow() {
  meow = new Audio(meowUrl);
  meow.volume = 0;
  const started = meow.play();
  if (started) {
    started
      .then(() => {
        meow.pause();
        meow.currentTime = 0;
        meow.volume = 1;
      })
      .catch(() => {});
  }
}
function playMeow() {
  if (!meow) meow = new Audio(meowUrl);
  meow.volume = 1;
  meow.currentTime = 0;
  meow.play().catch(() => {});
}

function takeLive(buffer) {
  const cards = [];
  let refresh = false;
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
    if (name === "refresh") {
      refresh = true;
      continue;
    }
    if (name !== "arrival" || data.length === 0) continue;
    try {
      cards.push(JSON.parse(data.join("\n")));
    } catch {
      /* keep the connection; skip a broken line */
    }
  }
  return { cards, rest, refresh };
}

export function BookingArrivals() {
  const { profile } = useStaffProfile();
  const [cards, setCards] = useState(readStored);
  const seen = useRef(new Set(readStored().map((row) => row.bookingId)));

  useEffect(() => {
    window.addEventListener("pointerdown", armMeow, { once: true });
    return () => window.removeEventListener("pointerdown", armMeow);
  }, []);

  useEffect(() => {
    const branchId = profile?.branchId;
    if (!branchId) return undefined;
    let stopped = false;
    let controller;
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const run = async () => {
      let buf = "";
      while (!stopped) {
        controller = new AbortController();
        try {
          const res = await openBookingLive(branchId, controller.signal);
          if (!res.ok || !res.body) throw new Error("live");
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          while (!stopped) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += decoder.decode(value, { stream: true });
            const parsed = takeLive(buf);
            buf = parsed.rest;
            if (parsed.refresh) {
              notifyBookingsChanged();
              notifySlotsChanged();
            }
            for (const card of parsed.cards) {
              if (!card?.bookingId || seen.current.has(card.bookingId)) continue;
              seen.current.add(card.bookingId);
              setCards((prev) => {
                const next = [card, ...prev];
                writeStored(next);
                return next;
              });
              playMeow();
              notifyBookingsChanged();
              notifySlotsChanged();
            }
          }
        } catch {
          /* drop and open again */
        }
        if (!stopped) await wait(2000);
      }
    };
    run();
    return () => {
      stopped = true;
      controller?.abort();
    };
  }, [profile?.branchId]);

  const dismiss = (bookingId) => {
    setCards((prev) => {
      const next = prev.filter((row) => row.bookingId !== bookingId);
      writeStored(next);
      return next;
    });
  };

  const visible = cards.filter((card) => card.branchId === profile?.branchId);
  if (visible.length === 0) return null;
  return (
    <div className="fixed top-3 left-1/2 z-50 flex max-h-[calc(100vh-1.5rem)] w-[min(440px,calc(100%-1.5rem))] -translate-x-1/2 flex-col gap-2 overflow-y-auto">
      {visible.map((card) => {
        const rows = linesOf(card);
        return (
          <article
            key={card.bookingId}
            className="rounded-xl border border-border bg-card px-4 py-3 text-card-foreground shadow-lg"
          >
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                {rows.map((row, index) => (
                  <p
                    key={`${card.bookingId}-${index}`}
                    className={index === 0 ? "text-sm font-semibold" : "mt-1 text-sm"}
                  >
                    {row}
                  </p>
                ))}
              </div>
              <button
                type="button"
                className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                onClick={() => dismiss(card.bookingId)}
                aria-label="Bağla"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function linesOf(card) {
  const rows = [];
  const push = (value) => {
    if (value == null) return;
    const text = String(value).trim();
    if (text) rows.push(text);
  };
  push(card.ref);
  push(modeLabel(card.bookingMode));
  push(statusLabel(card.status));
  push(card.pendingExpiresAt);
  push(card.day);
  push(card.start && card.end ? `${card.start}–${card.end}` : card.start || card.end);
  push(card.brand);
  push(card.model);
  push(card.plateNumber);
  push(card.vin);
  push(card.customerName);
  push(card.phone);
  push(card.packageName);
  push(azn(card.packagePrice));
  const names = Array.isArray(card.serviceNames) ? card.serviceNames : [];
  names.forEach(push);
  if (names.length === 0) push(card.services);
  push(card.issue);
  push(azn(card.priceMin));
  push(azn(card.priceMax));
  push(card.createdAt);
  return rows;
}

function modeLabel(mode) {
  if (mode === "approval") return "Təsdiqli";
  if (mode === "instant") return "Ani";
  return null;
}

function statusLabel(status) {
  if (status === "auto_accepted") return "Avtomatik qəbul";
  if (status === "pending") return "Təsdiq gözləyir";
  return null;
}

function azn(qepik) {
  if (qepik == null || qepik === "") return null;
  const n = Number(qepik);
  if (!Number.isFinite(n)) return null;
  return `${(n / 100).toFixed(2)} AZN`;
}
