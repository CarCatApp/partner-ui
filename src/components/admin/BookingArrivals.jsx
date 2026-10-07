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

function takeArrivals(buffer) {
  const cards = [];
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
    if (name !== "arrival" || data.length === 0) continue;
    try {
      cards.push(JSON.parse(data.join("\n")));
    } catch {
      /* keep the connection; skip a broken line */
    }
  }
  return { cards, rest };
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
            const parsed = takeArrivals(buf);
            buf = parsed.rest;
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
    <div className="fixed top-3 left-1/2 z-50 flex w-[min(440px,calc(100%-1.5rem))] -translate-x-1/2 flex-col gap-2">
      {visible.map((card) => (
        <article
          key={card.bookingId}
          className="rounded-xl border border-border bg-card px-4 py-3 text-card-foreground shadow-lg"
        >
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {[card.brand, card.model].filter(Boolean).join(" ") || "—"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {[card.plateNumber, card.vin].filter(Boolean).join(" · ") || "—"}
              </p>
              <p className="mt-1 text-sm">{card.customerName || "—"}</p>
              <p className="mt-1 text-sm text-muted-foreground">{card.services || "—"}</p>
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
      ))}
    </div>
  );
}
