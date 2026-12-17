import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, MessageSquare, Search } from "lucide-react";
import { armChime, playChime } from "@/lib/booking-chime";
import {
  bookingContextLine,
  fetchChatInbox,
  formatChatListDate,
  openHeadChatLive,
  previewChatLine,
} from "@/lib/booking-chat";
import { customerLabel } from "@/lib/customer-label";
import { getOpenChatBookingId } from "@/lib/open-chat-booking";
import { isHeadAdmin } from "@/lib/auth";
import { useHeadScope } from "@/components/admin/HeadBranchScope";
import { openBookingLive } from "@/lib/staff-catalog";
import { cn } from "@/lib/utils";
import { useLang } from "@/components/admin/LanguageProvider";
import { useStaffProfile } from "@/components/admin/StaffProfileProvider";
import { CustomerPhoto } from "@/components/admin/bookings/CustomerPhoto";
import { BookingChatDialog } from "@/components/admin/chat/BookingChatDialog";

/** Tab changes remount the dock. A reload or a new login starts expanded. */
let dockOpen = true;

function takeChatLive(buffer) {
  const chats = [];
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
    if (name !== "chat" && name !== "refresh") continue;
    if (name === "refresh") {
      chats.push({ refresh: true });
      continue;
    }
    try {
      chats.push(JSON.parse(data.join("\n")));
    } catch {
      /* skip */
    }
  }
  return { chats, rest };
}

/**
 * LinkedIn-style messaging dock: bottom-right list + existing chat dialog on row click.
 */
export function BookingChatDock() {
  const { t } = useLang();
  const { profile, staffPhotoUrl } = useStaffProfile();
  const head = isHeadAdmin();
  const scope = useHeadScope();
  const lockedBranchId = head && scope.scoped ? scope.branchId : null;
  const scopedRef = useRef(false);
  scopedRef.current = Boolean(lockedBranchId);
  const [open, setOpenState] = useState(dockOpen);
  const setOpen = (next) => {
    setOpenState((current) => {
      const value = typeof next === "function" ? next(current) : next;
      dockOpen = value;
      return value;
    });
  };
  const [threads, setThreads] = useState([]);
  const [branches, setBranches] = useState([]);
  const [branchId, setBranchId] = useState(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(null);
  const branchRef = useRef(null);

  useEffect(() => {
    if (head) return;
    if (profile?.branchId != null) setBranchId(profile.branchId);
  }, [head, profile?.branchId]);

  useEffect(() => {
    branchRef.current = branchId;
  }, [branchId]);

  useEffect(() => {
    window.addEventListener("pointerdown", armChime, { once: true });
    return () => window.removeEventListener("pointerdown", armChime);
  }, []);

  const reload = useRef(async () => {});
  reload.current = async () => {
    const id = branchRef.current;
    if (id == null) {
      setThreads([]);
      return;
    }
    try {
      const data = await fetchChatInbox(id);
      if (branchRef.current !== id) return;
      setThreads(data.threads);
      if (head && data.branches?.length) setBranches(data.branches);
    } catch {
      /* keep last list */
    }
  };

  useEffect(() => {
    if (!head || lockedBranchId == null) return;
    if (branchRef.current != null && branchRef.current !== lockedBranchId) {
      setActive(null);
      setThreads([]);
    }
    branchRef.current = lockedBranchId;
    setBranchId(lockedBranchId);
  }, [head, lockedBranchId]);

  useEffect(() => {
    if (!head || lockedBranchId != null) return undefined;
    let alive = true;
    fetchChatInbox(null)
      .then((data) => {
        if (!alive) return;
        const list = data.branches || [];
        setBranches(list);
        setBranchId((prev) => {
          if (prev != null && list.some((b) => b.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [head, lockedBranchId]);

  useEffect(() => {
    void reload.current();
  }, [branchId]);

  useEffect(() => {
    let stopped = false;
    let controller;
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const run = async () => {
      let buf = "";
      while (!stopped) {
        controller = new AbortController();
        try {
          const res = head
            ? await openHeadChatLive(controller.signal)
            : branchId == null
              ? null
              : await openBookingLive(branchId, controller.signal);
          if (!res?.ok || !res.body) throw new Error("live");
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          while (!stopped) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += decoder.decode(value, { stream: true });
            const parsed = takeChatLive(buf);
            buf = parsed.rest;
            for (const ev of parsed.chats) {
              if (ev?.refresh) {
                void reload.current();
                continue;
              }
              const bookingId = ev?.bookingId == null ? null : Number(ev.bookingId);
              const fromRole = ev?.fromRole || "";
              const eventBranch = ev?.branchId == null ? null : Number(ev.branchId);
              const onDockBranch = eventBranch == null || eventBranch === Number(branchRef.current);
              const openId = getOpenChatBookingId();
              if (
                fromRole === "customer" &&
                bookingId != null &&
                !Number.isNaN(bookingId) &&
                openId !== bookingId &&
                (!scopedRef.current || onDockBranch)
              ) {
                playChime();
              }
              if (!head || onDockBranch) {
                void reload.current();
              }
            }
          }
        } catch {
          /* reconnect */
        }
        if (!stopped) await wait(2000);
      }
    };
    if (head || branchId != null) void run();
    return () => {
      stopped = true;
      controller?.abort();
    };
    // Head keeps one all-branch stream; staff reconnects when their branch changes.
  }, [head, head ? "head" : branchId]);

  const unreadTotal = useMemo(
    () => threads.reduce((sum, row) => sum + (Number(row.unreadCount) || 0), 0),
    [threads],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((row) => {
      const label = customerLabel(row.customerName, row.phone).toLowerCase();
      const phone = String(row.phone || "").toLowerCase();
      const preview = previewChatLine(row, t("chat.you")).toLowerCase();
      const bookingNo = String(row.booking?.bookingNumber || row.ref || "").toLowerCase();
      const vehicle = String(row.booking?.vehicle || "").toLowerCase();
      return (
        label.includes(q) ||
        phone.includes(q) ||
        preview.includes(q) ||
        bookingNo.includes(q) ||
        vehicle.includes(q)
      );
    });
  }, [threads, query, t]);

  const staffName =
    [profile?.staffName, profile?.staffSurname].filter(Boolean).join(" ") || "CarCat";

  return (
    <>
      <div
        className={cn(
          "fixed bottom-0 right-3 z-40 flex w-[min(22.5rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-t-xl border border-border bg-card text-card-foreground shadow-[0_-4px_24px_rgba(0,0,0,0.12)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)]",
          open ? "h-[min(34rem,calc(100vh-5rem))]" : "h-14",
        )}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex h-14 shrink-0 items-center gap-2.5 border-b border-border px-3 text-left hover:bg-accent/40"
        >
          <span className="relative shrink-0">
            {staffPhotoUrl ? (
              <img
                src={staffPhotoUrl}
                alt=""
                className="h-9 w-9 rounded-full border border-border object-cover"
              />
            ) : (
              <span className="grid h-9 w-9 place-items-center rounded-full border border-border bg-muted">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </span>
            )}
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-500" />
          </span>
          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
            {t("chat.dockTitle")}
          </span>
          {unreadTotal > 0 ? (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
              {unreadTotal > 99 ? "99+" : unreadTotal}
            </span>
          ) : null}
          {open ? (
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
        </button>

        {open ? (
          <div className="flex min-h-0 flex-1 flex-col bg-background">
            {head && lockedBranchId == null ? (
              <div className="border-b border-border px-3 py-2">
                <select
                  value={branchId ?? ""}
                  onChange={(e) => setBranchId(e.target.value ? Number(e.target.value) : null)}
                  className="h-9 w-full rounded-md border border-border bg-card px-2 text-[12.5px] text-foreground"
                  aria-label={t("chat.branch")}
                >
                  {(branches.length ? branches : []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="border-b border-border px-3 py-2">
              <label className="flex h-9 items-center gap-2 rounded-md border border-border bg-muted/40 px-2.5">
                <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("chat.search")}
                  className="min-w-0 flex-1 bg-transparent text-[12.5px] text-foreground outline-none placeholder:text-muted-foreground"
                />
              </label>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">
                  {t("chat.empty")}
                </p>
              ) : (
                filtered.map((row) => {
                  const label = customerLabel(row.customerName, row.phone);
                  const unread = Number(row.unreadCount) > 0;
                  return (
                    <button
                      key={row.bookingId}
                      type="button"
                      onClick={() =>
                        setActive({
                          bookingId: row.bookingId,
                          customerName: label,
                          booking: row.booking || null,
                          otherActiveBookings: Number(row.otherActiveBookings) || 0,
                        })
                      }
                      className={cn(
                        "flex w-full items-start gap-2.5 border-b border-border/70 px-3 py-2.5 text-left transition-colors hover:bg-accent/50",
                        unread && "bg-primary/5",
                      )}
                    >
                      <CustomerPhoto
                        userId={row.customerUserId}
                        name={label}
                        size={40}
                        className="mt-0.5 shrink-0 rounded-full border border-border object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span
                            className={cn(
                              "truncate text-[13px]",
                              unread
                                ? "font-bold text-foreground"
                                : "font-semibold text-foreground",
                            )}
                          >
                            {label}
                          </span>
                          <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                            {formatChatListDate(row.lastMessageAt)}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
                          {bookingContextLine(row, t("chat.noBooking"))}
                        </span>
                        <span
                          className={cn(
                            "mt-0.5 block truncate text-[12px]",
                            unread ? "font-medium text-foreground" : "text-muted-foreground",
                          )}
                        >
                          {previewChatLine(row, t("chat.you"))}
                        </span>
                      </span>
                      {unread ? (
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
            <p className="sr-only">{staffName}</p>
          </div>
        ) : null}
      </div>

      <BookingChatDialog
        bookingRef={active?.bookingId ?? null}
        customerName={active?.customerName}
        booking={active?.booking ?? null}
        otherActiveBookings={active?.otherActiveBookings ?? 0}
        onOpenChange={(next) => {
          if (!next) {
            setActive(null);
            void reload.current();
          }
        }}
      />
    </>
  );
}
