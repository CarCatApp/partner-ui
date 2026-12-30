import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { armChime, startRing, stopRing } from "@/lib/booking-chime";
import { cn } from "@/lib/utils";
import {
  acceptStaffBooking,
  fetchHeadBookings,
  fetchStaffBookings,
  fetchStaffNotes,
  openBookingLive,
  openHeadBookingLive,
  openPartnerBookingLive,
  rejectStaffBooking,
} from "@/lib/staff-catalog";
import { minutesBetween } from "@/lib/bookings/booking";
import { notifyBookingsChanged } from "@/lib/bookings/refresh";
import { notifySlotsChanged } from "@/lib/slots/refresh";
import { ConfirmDialog } from "./bookings/ConfirmDialog";
import { ReasonDialog } from "./bookings/ReasonDialog";
import { useLang } from "./LanguageProvider";
import { useStaffProfile } from "./StaffProfileProvider";

const STORE = "partnerBookingAlerts";
const MUTE = "partnerBookingRingMuted";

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

function readMuted() {
  try {
    return sessionStorage.getItem(MUTE) === "1";
  } catch {
    return false;
  }
}

function writeMuted(muted) {
  try {
    if (muted) sessionStorage.setItem(MUTE, "1");
    else sessionStorage.removeItem(MUTE);
  } catch {
    /* ignore */
  }
}

function takeLive(buffer) {
  const cards = [];
  const gone = [];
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
      if (data.length) {
        try {
          const payload = JSON.parse(data.join("\n"));
          if (payload?.bookingId != null) gone.push(Number(payload.bookingId));
        } catch {
          /* keep the connection; skip a broken line */
        }
      }
      continue;
    }
    if (name !== "arrival" || data.length === 0) continue;
    try {
      cards.push(JSON.parse(data.join("\n")));
    } catch {
      /* keep the connection; skip a broken line */
    }
  }
  return { cards, rest, refresh, gone };
}

const OPEN_ARRIVAL = new Set(["pending", "auto_accepted"]);

async function closedArrivalIds(head, partnerWide, branchId) {
  const board = head
    ? await fetchHeadBookings({ status: "all", page: 1 })
    : await fetchStaffBookings(partnerWide ? undefined : branchId);
  const ids = new Set();
  for (const row of board?.items || []) {
    if (row?.bookingId != null && !OPEN_ARRIVAL.has(row.status)) ids.add(Number(row.bookingId));
  }
  return ids;
}

function cardFromView(row) {
  const services = Array.isArray(row?.individualServices)
    ? row.individualServices.map((line) => line?.name).filter(Boolean)
    : [];
  return {
    bookingId: row.bookingId,
    branchId: row.branchId,
    partnerName: row.partnerName,
    branchName: row.branchName,
    ref: row.ref,
    bookingMode: row.bookingMode,
    status: row.status,
    day: row.day,
    start: row.start,
    end: row.end,
    brand: row.carBrand,
    model: row.carModel,
    vin: row.vin,
    plateNumber: row.plateNumber,
    customerName: row.customerName,
    phone: row.phone,
    packageName: row.packageName,
    packagePrice: row.packagePrice,
    serviceNames: services.length ? services : row.serviceLabel ? [row.serviceLabel] : [],
    createdAt: row.createdAt,
  };
}

function inScope(card, { head, partnerWide, branchId, branchIds }) {
  if (!card) return false;
  if (partnerWide) return true;
  if (!head) return Number(card.branchId) === Number(branchId);
  const picked = Array.isArray(branchIds) ? branchIds.map(Number) : [];
  if (!picked.length) return true;
  return picked.includes(Number(card.branchId));
}

function asBooking(card) {
  const parts = String(card.day || "").split(".");
  const date = parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : String(card.day || "");
  return {
    customerName: card.customerName,
    phone: card.phone,
    brand: card.brand,
    model: card.model,
    date,
    time: String(card.start || ""),
    minutes: minutesBetween(card.start, card.end),
  };
}

export function BookingArrivals({
  branchId: branchIdProp,
  branchIds,
  head = false,
  partnerWide = false,
} = {}) {
  const { profile } = useStaffProfile();
  const branchId = partnerWide ? null : (branchIdProp ?? profile?.branchId);
  const { t } = useLang();
  const [cards, setCards] = useState(readStored);
  const [exiting, setExiting] = useState(() => new Set());
  const [muted, setMuted] = useState(readMuted);
  const [notes, setNotes] = useState([]);
  const [confirmCard, setConfirmCard] = useState(null);
  const [rejectCard, setRejectCard] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const seen = useRef(new Set(readStored().map((row) => row.bookingId)));
  const closeTimers = useRef(new Set());
  const scopeRef = useRef({ head, partnerWide, branchId, branchIds });
  scopeRef.current = { head, partnerWide, branchId, branchIds };
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const branchKey = (branchIds || []).join(",");
  const visible = cards.filter((card) => inScope(card, { head, branchId, branchIds }));

  const syncRing = (rows, silence) => {
    const ringing = !silence && rows.some((card) => inScope(card, scopeRef.current));
    if (ringing) startRing();
    else stopRing();
  };

  const dismiss = (bookingId) => {
    setCards((prev) => {
      const next = prev.filter((row) => Number(row.bookingId) !== Number(bookingId));
      writeStored(next);
      return next;
    });
  };

  const dropGone = (ids) => {
    const gone = new Set((ids || []).map(Number).filter((id) => Number.isFinite(id)));
    if (!gone.size) return;
    setCards((prev) => {
      const next = prev.filter((row) => !gone.has(Number(row.bookingId)));
      writeStored(next);
      return next;
    });
  };

  const pruneClosed = async () => {
    if (!head && !partnerWide && branchId == null) return;
    try {
      const closed = await closedArrivalIds(head, partnerWide, branchId);
      setCards((prev) => {
        const next = prev.filter((row) => !closed.has(Number(row.bookingId)));
        writeStored(next);
        return next;
      });
    } catch {
      /* keep the cards if the list cannot be read */
    }
  };

  const takeArrival = (card) => {
    if (!card?.bookingId || seen.current.has(card.bookingId)) return;
    seen.current.add(card.bookingId);
    setCards((prev) => {
      const next = [card, ...prev];
      writeStored(next);
      return next;
    });
    if (inScope(card, scopeRef.current)) {
      writeMuted(false);
      setMuted(false);
      startRing();
    }
    notifyBookingsChanged();
    notifySlotsChanged();
  };

  const dropGoneRef = useRef(dropGone);
  dropGoneRef.current = dropGone;
  const pruneClosedRef = useRef(pruneClosed);
  pruneClosedRef.current = pruneClosed;
  const takeArrivalRef = useRef(takeArrival);
  takeArrivalRef.current = takeArrival;

  useEffect(() => {
    const arm = () => {
      armChime();
      syncRing(cardsRef.current, mutedRef.current);
    };
    window.addEventListener("pointerdown", arm, { once: true });
    const timers = closeTimers.current;
    return () => {
      window.removeEventListener("pointerdown", arm);
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
      stopRing();
    };
  }, []);

  useEffect(() => {
    fetchStaffNotes("reject")
      .then((body) => setNotes(body?.items ?? []))
      .catch(() => setNotes([]));
  }, []);

  useEffect(() => {
    void pruneClosedRef.current();
  }, [head, partnerWide, branchId]);

  useEffect(() => {
    syncRing(cards, muted);
  }, [cards, muted, head, partnerWide, branchId, branchKey]);

  useEffect(() => {
    const onArrival = (event) => takeArrivalRef.current(event.detail);
    const onGone = (event) => {
      const bookingId = event.detail?.bookingId;
      if (bookingId != null) dropGoneRef.current([bookingId]);
      else void pruneClosedRef.current();
    };
    window.addEventListener("carcat-booking-arrival", onArrival);
    window.addEventListener("carcat-booking-gone", onGone);
    return () => {
      window.removeEventListener("carcat-booking-arrival", onArrival);
      window.removeEventListener("carcat-booking-gone", onGone);
    };
  }, []);

  useEffect(() => {
    if (!head && !partnerWide) return undefined;
    let stopped = false;
    let primed = false;
    const known = new Set();
    const tick = async () => {
      try {
        const board = head
          ? await fetchHeadBookings({ status: "all", page: 1 })
          : await fetchStaffBookings();
        if (stopped) return;
        const rows = Array.isArray(board?.items) ? board.items : [];
        const openRows = rows.filter((row) => OPEN_ARRIVAL.has(row?.status));
        if (!primed) {
          for (const row of openRows) known.add(Number(row.bookingId));
          primed = true;
          return;
        }
        for (const row of openRows) {
          const id = Number(row.bookingId);
          if (!Number.isFinite(id) || known.has(id)) continue;
          known.add(id);
          takeArrivalRef.current(cardFromView(row));
        }
        const closed = [];
        for (const row of rows) {
          if (row?.bookingId != null && !OPEN_ARRIVAL.has(row.status))
            closed.push(Number(row.bookingId));
        }
        if (closed.length) dropGoneRef.current(closed);
      } catch {
        /* keep the last live state */
      }
    };
    void tick();
    const timer = window.setInterval(() => void tick(), 3000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [head, partnerWide]);

  useEffect(() => {
    if (!head && !partnerWide && !branchId) return undefined;
    let stopped = false;
    let controller;
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const run = async () => {
      let buf = "";
      while (!stopped) {
        controller = new AbortController();
        try {
          const res = head
            ? await openHeadBookingLive(controller.signal)
            : partnerWide
              ? await openPartnerBookingLive(controller.signal)
              : await openBookingLive(branchId, controller.signal);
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
              if (parsed.gone.length) dropGoneRef.current(parsed.gone);
              else void pruneClosedRef.current();
              notifyBookingsChanged();
              notifySlotsChanged();
            }
            for (const card of parsed.cards) takeArrivalRef.current(card);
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
  }, [head, partnerWide, branchId]);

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

  const mute = () => {
    writeMuted(true);
    setMuted(true);
    stopRing();
  };

  const decide = async (card, action, payload) => {
    if (!card?.bookingId || busyId != null) return;
    setBusyId(card.bookingId);
    try {
      if (action === "accept") await acceptStaffBooking(card.bookingId);
      else await rejectStaffBooking(card.bookingId, payload || {});
      requestClose(card.bookingId);
      notifyBookingsChanged();
      notifySlotsChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "");
    } finally {
      setBusyId(null);
    }
  };

  if (visible.length === 0 && !confirmCard && !rejectCard) return null;
  return (
    <>
      {visible.length > 0 ? (
        <div className="fixed bottom-32 right-3 lg:bottom-[4.5rem] z-50 flex max-h-[calc(100vh-6rem)] w-[min(30rem,calc(100vw-1rem))] flex-col-reverse gap-3 overflow-y-auto p-5">
          {visible.map((card) => (
            <ArrivalCard
              key={card.bookingId}
              card={card}
              t={t}
              exiting={exiting.has(card.bookingId)}
              busy={busyId === card.bookingId}
              muted={muted}
              onClose={() => requestClose(card.bookingId)}
              onMute={mute}
              showBranch={head || partnerWide}
              onAccept={card.status === "pending" ? () => setConfirmCard(card) : undefined}
              onReject={card.status === "pending" ? () => setRejectCard(card) : undefined}
            />
          ))}
        </div>
      ) : null}
      {confirmCard ? (
        <ConfirmDialog
          booking={asBooking(confirmCard)}
          onClose={() => setConfirmCard(null)}
          onDone={() => decide(confirmCard, "accept")}
        />
      ) : null}
      {rejectCard ? (
        <ReasonDialog
          title={t("reject.title")}
          description={t("reject.desc")}
          submitLabel={t("reject.cta")}
          notes={notes}
          onClose={() => setRejectCard(null)}
          onSubmit={(payload) => decide(rejectCard, "reject", payload)}
        />
      ) : null}
    </>
  );
}

export function ArrivalCard({
  card,
  t,
  exiting,
  onClose,
  onAccept,
  onReject,
  onMute,
  muted = false,
  busy = false,
  showBranch = false,
}) {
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
  const pending = card.status === "pending";
  return (
    <article
      className={cn(
        "relative rounded-2xl border border-border bg-card text-card-foreground shadow-[var(--shadow-elegant)]",
        exiting ? "animate-fade-out" : "animate-fade-in",
      )}
    >
      <span className="arrival-glow" aria-hidden="true" />
      <div className="px-5 pb-4 pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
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
            {showBranch && card.branchName ? (
              <div className="mt-1 text-[13px] text-muted-foreground">{card.branchName}</div>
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
        {onMute || (pending && (onAccept || onReject)) ? (
          <div className="mt-5 flex flex-wrap gap-2">
            {pending && onAccept ? (
              <button
                type="button"
                disabled={busy}
                onClick={onAccept}
                className="h-10 rounded-full bg-success px-4 text-[13px] font-semibold text-success-foreground hover:opacity-90 disabled:opacity-50"
              >
                {t("arrival.accept")}
              </button>
            ) : null}
            {pending && onReject ? (
              <button
                type="button"
                disabled={busy}
                onClick={onReject}
                className="h-10 rounded-full border border-destructive/40 bg-destructive/10 px-4 text-[13px] font-semibold text-destructive hover:bg-destructive/15 disabled:opacity-50"
              >
                {t("arrival.reject")}
              </button>
            ) : null}
            {onMute ? (
              <button
                type="button"
                disabled={muted}
                onClick={onMute}
                className="h-10 rounded-full border border-border bg-background px-4 text-[13px] font-semibold text-foreground hover:bg-accent disabled:opacity-50"
              >
                {t("arrival.mute")}
              </button>
            ) : null}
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
