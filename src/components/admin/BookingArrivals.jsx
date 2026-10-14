import { useEffect, useRef, useState } from "react";
import { Calendar, Clock, FileText, IdCard, Info, MapPin, Phone, User, X } from "lucide-react";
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
    <div className="fixed bottom-6 right-6 z-50 flex max-h-[calc(100vh-3rem)] w-[min(1080px,calc(100vw-3rem))] flex-col-reverse gap-3 overflow-y-auto">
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
  const when = [
    { key: "day", icon: Calendar, label: t("arrival.date"), lines: [card.day] },
    { key: "time", icon: Clock, label: t("arrival.time"), lines: [timeRange(card)] },
    { key: "place", icon: MapPin, label: t("arrival.place"), lines: [card.brand] },
  ];
  const vehicle = [
    { key: "customer", icon: User, label: t("arrival.customer"), lines: [card.customerName] },
    { key: "car", icon: FileText, label: t("detail.vehicle"), lines: vehicleLines(card) },
    { key: "vin", icon: IdCard, label: t("arrival.vin"), lines: [card.vin] },
  ];
  const prices = priceLines(card);
  const pack = text(card.packageName);
  const contact = [
    {
      key: "contact",
      icon: Phone,
      label: t("arrival.contact"),
      lines: [card.customerName, card.phone],
    },
    {
      key: "price",
      icon: User,
      label: pack || (prices.length ? t("arrival.price") : ""),
      lines: prices.length ? prices : pack ? [pack] : [],
    },
    { key: "created", icon: Calendar, label: "", lines: [card.createdAt] },
  ];
  const notes = noteLines(card).map(text).filter(Boolean);
  return (
    <article
      className={cn(
        "relative rounded-2xl border border-neutral-300 bg-neutral-200 text-neutral-950 shadow-lg dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:shadow-[0_12px_32px_rgba(0,0,0,0.55)]",
        exiting ? "animate-fade-out" : "animate-fade-in",
      )}
    >
      <button
        type="button"
        className="absolute right-2.5 top-2.5 rounded-md p-1.5 text-neutral-500 hover:bg-neutral-300 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
        onClick={onClose}
        aria-label={t("arrival.close")}
      >
        <X className="h-4 w-4" />
      </button>
      <div className="flex flex-col pr-8 lg:flex-row lg:items-stretch">
        <div className="flex items-center gap-3 border-b border-neutral-300 dark:border-neutral-700 px-4 py-4 lg:w-[220px] lg:shrink-0 lg:border-b-0 lg:border-r">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-700 dark:bg-muted dark:text-foreground">
            <Info className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            {text(card.ref) ? (
              <div className="truncate text-[13px] font-medium leading-5 text-neutral-700 dark:text-card-foreground">
                {text(card.ref)}
              </div>
            ) : null}
            {mode ? (
              <div className="truncate text-[15px] font-semibold leading-6 text-neutral-950 dark:text-card-foreground">
                {mode}
              </div>
            ) : null}
            {status ? (
              <div className="mt-0.5 flex items-center gap-1.5 text-[13px] font-medium leading-5 text-neutral-600 dark:text-neutral-300">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <span className="truncate">{status}</span>
              </div>
            ) : null}
            {text(card.pendingExpiresAt) ? (
              <div className="mt-0.5 truncate text-[11px] leading-4 text-neutral-500 dark:text-muted-foreground">
                {text(card.pendingExpiresAt)}
              </div>
            ) : null}
          </div>
        </div>
        <ArrivalSection rows={when} />
        <ArrivalSection rows={vehicle} />
        <ArrivalSection rows={contact} />
      </div>
      {notes.length > 0 ? (
        <div className="space-y-0.5 border-t border-neutral-300 dark:border-neutral-700 px-4 py-2.5">
          {notes.map((line, index) => (
            <div
              key={`note-${index}`}
              className="break-words text-[12px] leading-5 text-neutral-600 dark:text-muted-foreground"
            >
              {line}
            </div>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function ArrivalSection({ rows }) {
  const visible = rows.filter((row) => row.lines.some((line) => text(line)));
  if (visible.length === 0) return null;
  return (
    <section className="flex min-w-0 flex-1 flex-col justify-center gap-3.5 border-b border-neutral-300 dark:border-neutral-700 px-4 py-4 last:border-b-0 lg:border-b-0 lg:border-r lg:last:border-r-0">
      {visible.map((row) => (
        <Field key={row.key} icon={row.icon} label={row.label} lines={row.lines} />
      ))}
    </section>
  );
}

function Field({ icon: Icon, label, lines }) {
  const values = lines.map(text).filter(Boolean);
  if (values.length === 0) return null;
  return (
    <div className="flex items-start gap-2.5">
      <Icon
        className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400"
        strokeWidth={1.75}
      />
      <div className="min-w-0">
        {label ? (
          <div className="text-[11px] font-medium leading-4 text-neutral-500 dark:text-neutral-400">
            {label}
          </div>
        ) : null}
        {values.map((line, index) => (
          <div
            key={`${label || "value"}-${index}`}
            className="break-words text-[13px] font-semibold leading-5 text-neutral-950 dark:text-card-foreground"
          >
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}

function text(value) {
  if (value == null) return "";
  return String(value).trim();
}

function timeRange(card) {
  if (card.start && card.end) return `${card.start} – ${card.end}`;
  return card.start || card.end || "";
}

function vehicleLines(card) {
  const brand = text(card.brand).toLowerCase();
  const model = text(card.model);
  const plate = text(card.plateNumber);
  const lines = [];
  if (model && model.toLowerCase() !== brand) lines.push(model);
  if (plate) lines.push(plate);
  return lines;
}

function priceLines(card) {
  const pack = azn(card.packagePrice);
  const min = azn(card.priceMin);
  const max = azn(card.priceMax);
  if (min || max) {
    const rows = [];
    if (pack && pack !== min && pack !== max) rows.push(pack);
    if (min) rows.push(min);
    if (max) rows.push(max);
    return rows;
  }
  return pack ? [pack] : [];
}

function noteLines(card) {
  const rows = [];
  const names = Array.isArray(card.serviceNames) ? card.serviceNames : [];
  names.forEach((name) => rows.push(name));
  if (names.length === 0) rows.push(card.services);
  rows.push(card.issue);
  return rows;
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
