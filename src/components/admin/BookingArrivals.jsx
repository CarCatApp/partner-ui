import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import meowUrl from "@/assets/booking-meow.wav";
import { cn } from "@/lib/utils";
import { openBookingLive } from "@/lib/staff-catalog";
import { notifyBookingsChanged } from "@/lib/bookings/refresh";
import { notifySlotsChanged } from "@/lib/slots/refresh";
import { useLang } from "./LanguageProvider";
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
  const { t } = useLang();
  const [cards, setCards] = useState(readStored);
  const [exiting, setExiting] = useState(() => new Set());
  const seen = useRef(new Set(readStored().map((row) => row.bookingId)));
  const closeTimers = useRef(new Set());

  useEffect(() => {
    window.addEventListener("pointerdown", armMeow, { once: true });
    const timers = closeTimers.current;
    return () => {
      window.removeEventListener("pointerdown", armMeow);
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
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

  const requestClose = (bookingId) => {
    if (exiting.has(bookingId)) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      dismiss(bookingId);
      return;
    }
    setExiting((prev) => {
      const next = new Set(prev);
      next.add(bookingId);
      return next;
    });
    const timer = window.setTimeout(() => {
      closeTimers.current.delete(timer);
      dismiss(bookingId);
    }, 200);
    closeTimers.current.add(timer);
  };

  const visible = cards.filter((card) => card.branchId === profile?.branchId);
  if (visible.length === 0) return null;
  return (
    <div className="fixed bottom-3 right-3 z-50 flex max-h-[calc(100vh-1.5rem)] w-[min(30rem,calc(100vw-1rem))] flex-col-reverse gap-3 overflow-y-auto p-5">
      {visible.map((card) => (
        <ArrivalCard
          key={card.bookingId}
          card={card}
          t={t}
          exiting={exiting.has(card.bookingId)}
          onClose={() => requestClose(card.bookingId)}
        />
      ))}
    </div>
  );
}

export function ArrivalCard({ card, t, exiting, onClose }) {
  const mode = modeText(card.bookingMode, t);
  const status = statusText(card.status, t);
  const left = [
    { key: "day", label: t("arrival.date"), lines: [card.day] },
    { key: "time", label: t("arrival.time"), lines: [timeRange(card)] },
    { key: "car", label: t("detail.vehicle"), lines: [carName(card)] },
    { key: "plate", label: t("detail.plate"), lines: [card.plateNumber] },
  ];
  const right = [
    { key: "customer", label: t("arrival.customer"), lines: [card.customerName] },
    { key: "phone", label: t("arrival.phone"), lines: [card.phone] },
    { key: "vin", label: t("arrival.vin"), lines: [card.vin] },
  ];
  const services = serviceLines(card);
  const extra = [
    { key: "package", label: t("arrival.package"), lines: [packageLine(card)] },
    { key: "services", label: t("arrival.services"), lines: services },
    { key: "issue", label: t("arrival.issue"), lines: [card.issue] },
  ];
  return (
    <article
      className={cn(
        "relative rounded-2xl border border-border bg-card text-card-foreground shadow-[var(--shadow-elegant)]",
        exiting ? "animate-fade-out" : "animate-fade-in",
      )}
    >
      <span className="arrival-glow" aria-hidden="true" />
      <div className="px-5 pb-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {mode ? (
              <div className="text-[20px] font-semibold leading-7 tracking-tight text-card-foreground">
                {mode}
              </div>
            ) : null}
            {status ? (
              <div className="mt-1.5 flex items-center gap-2 text-[13.5px] font-medium leading-5 text-card-foreground">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <span>{status}</span>
              </div>
            ) : null}
          </div>
          <div className="flex shrink-0 items-start gap-1">
            {text(card.ref) ? (
              <div className="text-[20px] font-semibold leading-7 tracking-tight text-card-foreground">
                {text(card.ref)}
              </div>
            ) : null}
            <button
              type="button"
              className="-mr-1 -mt-0.5 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              onClick={onClose}
              aria-label={t("arrival.close")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-6">
          <ArrivalColumn rows={left} />
          <ArrivalColumn rows={right} />
        </div>
        {extra.some((row) => row.lines.some((line) => text(line))) ? (
          <div className="mt-5 space-y-4">
            {extra.map((row) => (
              <Field key={row.key} label={row.label} lines={row.lines} />
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

function ArrivalColumn({ rows }) {
  const visible = rows.filter((row) => row.lines.some((line) => text(line)));
  if (visible.length === 0) return null;
  return (
    <div className="flex min-w-0 flex-col gap-3.5">
      {visible.map((row) => (
        <Field key={row.key} label={row.label} lines={row.lines} />
      ))}
    </div>
  );
}

function Field({ label, lines }) {
  const values = lines.map(text).filter(Boolean);
  if (values.length === 0) return null;
  return (
    <div className="min-w-0">
      {label ? <div className="text-[13px] leading-5 text-muted-foreground">{label}</div> : null}
      {values.map((line, index) => (
        <div
          key={`${label || "value"}-${index}`}
          className="break-words text-[15px] font-semibold leading-6 text-card-foreground"
        >
          {line}
        </div>
      ))}
    </div>
  );
}

function text(value) {
  if (value == null) return "";
  return String(value).trim();
}

function timeRange(card) {
  const start = text(card.start);
  const end = text(card.end);
  if (start && end) return `${start}-${end}`;
  return start || end;
}

function carName(card) {
  const brand = text(card.brand);
  const model = text(card.model);
  if (!brand) return model;
  if (!model) return brand;
  const brandKey = brand.toLowerCase();
  const modelKey = model.toLowerCase();
  if (modelKey === brandKey || modelKey.startsWith(`${brandKey} `)) return model;
  return `${brand} ${model}`;
}

function packageLine(card) {
  const name = text(card.packageName);
  const price = azn(card.packagePrice);
  if (name && price) return `${name} ${price}`;
  return name || price || "";
}

function serviceLines(card) {
  const names = Array.isArray(card.serviceNames) ? card.serviceNames : [];
  return names.map(text).filter(Boolean);
}

function modeText(mode, t) {
  if (mode === "approval") return t("arrival.mode.approval");
  if (mode === "instant") return t("arrival.mode.instant");
  return modeLabel(mode);
}

function statusText(status, t) {
  if (status === "auto_accepted") return t("arrival.status.auto");
  if (status === "pending") return t("arrival.status.pending");
  return statusLabel(status);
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
