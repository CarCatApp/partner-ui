import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, MessageSquare, Search } from "lucide-react";
import { bookingContextLine, formatChatListDate, previewChatLine } from "@/lib/booking-chat";
import { customerLabel } from "@/lib/customer-label";
import { isHeadAdmin } from "@/lib/auth";
import { useHeadScope } from "@/components/admin/HeadBranchScope";
import { cn } from "@/lib/utils";
import { useLang } from "@/components/admin/LanguageProvider";
import { useStaffProfile } from "@/components/admin/StaffProfileProvider";
import { CustomerPhoto } from "@/components/admin/bookings/CustomerPhoto";
import { ConversationsSkeleton } from "@/components/admin/Skeletons";
import { BookingChatDialog } from "@/components/admin/chat/BookingChatDialog";
import { useChatInbox } from "@/components/admin/chat/ChatInboxProvider";
import type { SetStateAction } from "react";
import type { ChatBooking, ChatThread } from "@/types/api";
import type { ChatRef } from "@/lib/booking-chat";

interface OpenChat {
  bookingRef: ChatRef | null;
  customerName: string;
  booking: ChatBooking | null;
  otherActiveBookings: number;
  conversationId: number | null;
  bookingId: number | null;
}

/** Tab changes remount the dock. A reload or a new login starts collapsed, clear of the booking actions. */
let dockOpen = false;

function threadRef(row: ChatThread) {
  if (row?.conversationId != null) return `d:${row.conversationId}`;
  return row?.bookingId ?? null;
}

/**
 * LinkedIn-style messaging dock: bottom-right list + existing chat dialog on row click.
 * Head admin sees the branches picked in Şöbə. Empty Şöbə is every branch.
 */
export function BookingChatDock() {
  const { t } = useLang();
  const { profile, staffPhotoUrl } = useStaffProfile();
  const inbox = useChatInbox();
  const head = isHeadAdmin();
  const scope = useHeadScope();
  const pickKey = head ? (scope.branchIds || []).join(",") : "";
  const [open, setOpenState] = useState(dockOpen);
  const setOpen = (next: SetStateAction<boolean>) => {
    setOpenState((current) => {
      const value = typeof next === "function" ? next(current) : next;
      dockOpen = value;
      return value;
    });
  };
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<OpenChat | null>(null);

  const threads = useMemo(() => {
    const rows = inbox.threads || [];
    if (!pickKey) return rows;
    const allow = new Set(pickKey.split(",").map(Number));
    return rows.filter((row) => row?.branchId == null || allow.has(Number(row.branchId)));
  }, [inbox.threads, pickKey]);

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
          "fixed bottom-16 right-3 z-40 flex w-[min(22.5rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-t-xl border border-border bg-card text-card-foreground lg:bottom-0 shadow-[0_-4px_24px_rgba(0,0,0,0.12)]",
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
          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-card-foreground">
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
              {inbox.loading && filtered.length === 0 ? (
                <ConversationsSkeleton label={t("chat.loading")} />
              ) : filtered.length === 0 ? (
                <p className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">
                  {t("chat.empty")}
                </p>
              ) : (
                filtered.map((row) => {
                  const label = customerLabel(row.customerName, row.phone);
                  const unread = Number(row.unreadCount) > 0;
                  const ref = threadRef(row);
                  return (
                    <button
                      key={ref}
                      type="button"
                      onClick={() =>
                        setActive({
                          bookingRef: ref,
                          customerName: label,
                          booking: row.booking || null,
                          otherActiveBookings: Number(row.otherActiveBookings) || 0,
                          conversationId: row.conversationId ?? null,
                          bookingId: row.bookingId ?? null,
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
        bookingRef={active?.bookingRef ?? null}
        customerName={active?.customerName}
        booking={active?.booking ?? null}
        otherActiveBookings={active?.otherActiveBookings ?? 0}
        onOpenChange={(next) => {
          if (!next) {
            if (active?.conversationId != null) inbox.acknowledgeDirect(active.conversationId);
            else if (active?.bookingId != null) inbox.acknowledge(active.bookingId);
            setActive(null);
          }
        }}
      />
    </>
  );
}
