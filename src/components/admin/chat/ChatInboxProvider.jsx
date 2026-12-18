import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { armChime, playChime } from "@/lib/booking-chime";
import { fetchChatInbox, openHeadChatLive } from "@/lib/booking-chat";
import { getOpenChatBookingId } from "@/lib/open-chat-booking";
import { isHeadAdmin } from "@/lib/auth";
import { useHeadScope } from "@/components/admin/HeadBranchScope";
import { openBookingLive } from "@/lib/staff-catalog";
import { useStaffProfile } from "@/components/admin/StaffProfileProvider";
import { cn } from "@/lib/utils";

const EMPTY = {
  threads: [],
  branches: [],
  branchId: null,
  setBranchId: () => {},
  showBranchPicker: false,
  unreadTotal: 0,
  loading: false,
  acknowledge: () => {},
  noteActivity: () => {},
};

const ChatInboxContext = createContext(null);

export function useChatInbox() {
  return useContext(ChatInboxContext) || EMPTY;
}

export function UnreadBadge({ count, className }) {
  const n = Number(count) || 0;
  if (n <= 0) return null;
  return (
    <span
      className={cn(
        "grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white tabular-nums",
        className,
      )}
    >
      {n > 99 ? "99+" : n}
    </span>
  );
}

function byRecent(list) {
  return list.slice().sort((a, b) => {
    const ta = Date.parse(a.lastMessageAt || "") || 0;
    const tb = Date.parse(b.lastMessageAt || "") || 0;
    if (tb !== ta) return tb - ta;
    return Number(b.bookingId || 0) - Number(a.bookingId || 0);
  });
}

function takeInboxLive(buffer) {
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

/** Live inbox for the header badge and the messages page. No dock UI. */
export function ChatInboxProvider({ children }) {
  const { profile } = useStaffProfile();
  const head = isHeadAdmin();
  const scope = useHeadScope();
  const lockedBranchId = head && scope.scoped ? scope.branchId : null;
  const scopedRef = useRef(false);
  scopedRef.current = Boolean(lockedBranchId);
  const [threads, setThreads] = useState([]);
  const [branches, setBranches] = useState([]);
  const [branchId, setBranchId] = useState(null);
  const [loading, setLoading] = useState(true);
  const branchRef = useRef(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;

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
      if (!head && profileRef.current && profileRef.current.branchId == null) setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchChatInbox(id);
      if (branchRef.current !== id) return;
      setThreads(byRecent(data.threads));
      if (head && data.branches?.length) setBranches(data.branches);
    } catch {
      /* keep last list */
    } finally {
      if (branchRef.current === id) setLoading(false);
    }
  };

  useEffect(() => {
    if (!head || lockedBranchId == null) return;
    if (branchRef.current != null && branchRef.current !== lockedBranchId) {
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
        if (!list.length) setLoading(false);
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [head, lockedBranchId]);

  useEffect(() => {
    void reload.current();
  }, [branchId]);

  useEffect(() => {
    if (branchId != null) return;
    if (head) return;
    if (!profile) return;
    if (profile.branchId == null) setLoading(false);
  }, [branchId, head, profile]);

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
            const parsed = takeInboxLive(buf);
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
    // Head keeps one all-branch stream. Staff reconnects only when their branch changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [head, head ? "head" : branchId]);

  const acknowledge = useCallback((bookingId) => {
    setThreads((rows) =>
      rows.map((row) =>
        Number(row.bookingId) === Number(bookingId) && row.unreadCount
          ? { ...row, unreadCount: 0 }
          : row,
      ),
    );
  }, []);

  const noteActivity = useCallback((bookingId, activity) => {
    if (bookingId == null || !activity) return;
    setThreads((rows) =>
      byRecent(
        rows.map((row) => {
          if (Number(row.bookingId) !== Number(bookingId)) return row;
          const kind = activity.kind || "text";
          return {
            ...row,
            lastMessageAt: activity.at || new Date().toISOString(),
            lastMessageFromRole: activity.fromRole || "branch",
            lastMessageKind: kind,
            lastMessageText:
              kind === "text" || kind === "file" ? activity.text || row.lastMessageText : "",
            unreadCount: activity.fromRole === "customer" ? row.unreadCount : 0,
          };
        }),
      ),
    );
  }, []);

  const unreadTotal = useMemo(
    () => threads.reduce((sum, row) => sum + (Number(row.unreadCount) || 0), 0),
    [threads],
  );

  const value = useMemo(
    () => ({
      threads,
      branches,
      branchId,
      setBranchId,
      showBranchPicker: head && lockedBranchId == null,
      unreadTotal,
      loading,
      acknowledge,
      noteActivity,
    }),
    [
      threads,
      branches,
      branchId,
      head,
      lockedBranchId,
      unreadTotal,
      loading,
      acknowledge,
      noteActivity,
    ],
  );

  return <ChatInboxContext.Provider value={value}>{children}</ChatInboxContext.Provider>;
}
