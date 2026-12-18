import { useEffect, useMemo, useState } from "react";
import { MessageSquare, Search } from "lucide-react";
import { previewChatLine } from "@/lib/booking-chat";
import { customerLabel } from "@/lib/customer-label";
import { cn } from "@/lib/utils";
import { useLang } from "@/components/admin/LanguageProvider";
import { ChatAvatar } from "@/components/admin/chat/ChatAvatar";
import { useChatInbox } from "@/components/admin/chat/ChatInboxProvider";
import { MessageThread } from "@/components/admin/chat/MessageThread";
import {
  formatThreadStamp,
  previewLabels,
  threadBucket,
  useChatCalendar,
} from "@/components/admin/chat/chat-time";

const FILTERS = [
  { id: "all", key: "chat.filterAll" },
  { id: "unread", key: "chat.filterUnread" },
  { id: "upcoming", key: "chat.filterUpcoming" },
  { id: "past", key: "chat.filterPast" },
];

export function MessagesPage() {
  const { t } = useLang();
  const calendar = useChatCalendar();
  const inbox = useChatInbox();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [activeId, setActiveId] = useState(null);
  const [snapshot, setSnapshot] = useState(null);

  useEffect(() => {
    setActiveId(null);
    setSnapshot(null);
  }, [inbox.branchId]);

  const labels = useMemo(() => previewLabels(t), [t]);
  const you = t("chat.you");

  const source = inbox.threads;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return source.filter((row) => {
      if (filter === "unread" && !(Number(row.unreadCount) > 0)) return false;
      if (filter === "upcoming" && threadBucket(row) !== "upcoming") return false;
      if (filter === "past" && threadBucket(row) !== "past") return false;
      if (!q) return true;
      const label = customerLabel(row.customerName, row.phone).toLowerCase();
      const phone = String(row.phone || "").toLowerCase();
      const preview = previewChatLine(row, you, labels).toLowerCase();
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
  }, [source, query, filter, you, labels]);

  function rowKey(row) {
    return row?.conversationId ?? row?.bookingId;
  }

  const live = source.find((row) => Number(rowKey(row)) === Number(activeId)) || null;
  const active = live || (snapshot && Number(rowKey(snapshot)) === Number(activeId) ? snapshot : null);

  function selectThread(row) {
    setActiveId(rowKey(row));
    setSnapshot(row);
  }

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-background text-foreground">
      <aside
        className={cn(
          "min-h-0 w-full flex-col border-border lg:flex lg:w-[340px] lg:shrink-0 lg:border-r",
          active ? "hidden" : "flex",
        )}
      >
        <div className="shrink-0 px-4 pb-3 pt-5">
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="text-[26px] font-extrabold tracking-tight text-foreground">
              {t("sidebar.messages")}
            </h1>
            <p className="shrink-0 text-[13px] text-muted-foreground">
              {inbox.unreadTotal} {t("chat.unread")}
            </p>
          </div>
          {inbox.showBranchPicker ? (
            <label className="mt-3 block">
              <span className="sr-only">{t("chat.branch")}</span>
              <select
                value={inbox.branchId ?? ""}
                onChange={(event) =>
                  inbox.setBranchId(event.target.value ? Number(event.target.value) : null)
                }
                className="h-10 w-full rounded-full border border-border bg-background px-3 text-[13px] font-medium text-foreground"
              >
                {(inbox.branches.length ? inbox.branches : []).map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="mt-3 flex h-11 items-center gap-2 rounded-full border border-border bg-background px-3.5">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("chat.search")}
              className="min-w-0 flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map((item) => {
              const on = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={cn(
                    "h-8 shrink-0 rounded-full px-3 text-[13px] font-medium transition-colors",
                    on
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-background text-foreground hover:bg-accent",
                  )}
                >
                  {t(item.key)}
                </button>
              );
            })}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {inbox.loading && source.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] text-muted-foreground">
              {t("chat.loading")}
            </p>
          ) : filtered.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] text-muted-foreground">
              {query.trim() || filter !== "all" ? t("chat.noResults") : t("chat.empty")}
            </p>
          ) : (
            filtered.map((row) => {
              const label = customerLabel(row.customerName, row.phone);
              const unread = Number(row.unreadCount) > 0;
              const count = Number(row.unreadCount) || 0;
              const rowId = rowKey(row);
              const selected = Number(rowId) === Number(activeId);
              const vehicle = row.booking?.vehicle || "";
              return (
                <button
                  key={row.conversationId ? `d-${row.conversationId}` : row.bookingId}
                  type="button"
                  onClick={() => selectThread(row)}
                  aria-current={selected ? "true" : undefined}
                  className={cn(
                    "flex w-full items-start gap-3 border-b border-border/50 px-4 py-3 text-left transition-colors",
                    selected ? "bg-muted" : "hover:bg-accent/70",
                  )}
                >
                  <ChatAvatar userId={row.customerUserId} name={label} size={44} />
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block truncate text-[14px] text-foreground",
                        unread ? "font-bold" : "font-semibold",
                      )}
                    >
                      {label}
                    </span>
                    {vehicle ? (
                      <span className="mt-0.5 block truncate text-[12.5px] text-muted-foreground">
                        {vehicle}
                      </span>
                    ) : null}
                    <span
                      className={cn(
                        "mt-0.5 block truncate text-[13px]",
                        unread
                          ? "font-semibold text-foreground"
                          : "font-normal text-muted-foreground",
                      )}
                    >
                      {previewChatLine(row, you, labels)}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
                    <span className="text-[12px] tabular-nums text-muted-foreground">
                      {formatThreadStamp(row.lastMessageAt, calendar)}
                    </span>
                    {unread ? (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1.5 text-[11px] font-bold text-background tabular-nums">
                        {count > 99 ? "99+" : count}
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      <section
        className={cn("min-h-0 min-w-0 flex-1 flex-col", active ? "flex" : "hidden lg:flex")}
      >
        {active ? (
          <MessageThread
            key={active.conversationId ? `d-${active.conversationId}` : active.bookingId}
            thread={active}
            onBack={() => {
              setActiveId(null);
              setSnapshot(null);
            }}
            onRead={() =>
              active.conversationId
                ? inbox.acknowledgeDirect(active.conversationId)
                : inbox.acknowledge(active.bookingId)
            }
            onActivity={(activity) =>
              active.conversationId
                ? inbox.noteDirect(active.conversationId, activity)
                : inbox.noteActivity(active.bookingId, activity)
            }
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full border border-border bg-muted text-muted-foreground">
              <MessageSquare className="h-6 w-6" />
            </span>
            <p className="text-[15px] font-semibold text-foreground">{t("chat.pick")}</p>
          </div>
        )}
      </section>
    </div>
  );
}
