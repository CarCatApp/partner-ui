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
import { fetchChatInbox, openHeadChatLive, openPartnerChatLive } from "@/lib/booking-chat";
import { getOpenChatBookingId, getOpenDirectChatId } from "@/lib/open-chat-booking";
import { isHeadAdmin, isPartnerAdmin } from "@/lib/auth";
import { useHeadScope } from "@/components/admin/HeadBranchScope";
import { fetchStaffBranches, openBookingLive } from "@/lib/staff-catalog";
import { useStaffProfile } from "@/components/admin/StaffProfileProvider";
import { cn } from "@/lib/utils";

const EMPTY = {
  threads: [],
  directThreads: [],
  branches: [],
  branchId: null,
  setBranchId: () => {},
  showBranchPicker: false,
  unreadTotal: 0,
  loading: false,
  acknowledge: () => {},
  acknowledgeDirect: () => {},
  noteActivity: () => {},
  noteDirect: () => {},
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
    if (name === "arrival" && data.length) {
      try {
        window.dispatchEvent(
          new CustomEvent("carcat-booking-arrival", { detail: JSON.parse(data.join("\n")) }),
        );
      } catch {
        /* skip */
      }
      continue;
    }
    if (name !== "chat" && name !== "refresh") continue;
    if (name === "refresh") {
      let bookingId = null;
      if (data.length) {
        try {
          bookingId = JSON.parse(data.join("\n"))?.bookingId ?? null;
        } catch {
          bookingId = null;
        }
      }
      window.dispatchEvent(new CustomEvent("carcat-booking-gone", { detail: { bookingId } }));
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
  const partnerWide = isPartnerAdmin();
  const scope = useHeadScope();
  const scopeIds = head ? scope.branchIds || [] : [];
  const lockedBranchId = head && scopeIds.length === 1 ? scopeIds[0] : null;
  const multiKey = head && scopeIds.length > 1 ? scopeIds.join(",") : "";
  const headAll = head && scopeIds.length === 0;
  const allBranches = headAll || partnerWide;
  const scopedRef = useRef(false);
  scopedRef.current = Boolean(lockedBranchId) || Boolean(multiKey);
  const multiRef = useRef([]);
  const [allBranchIds, setAllBranchIds] = useState([]);
  multiRef.current = multiKey ? multiKey.split(",").map(Number) : allBranches ? allBranchIds : [];
  const [threads, setThreads] = useState([]);
  const [directThreads, setDirectThreads] = useState([]);
  const [branches, setBranches] = useState([]);
  const [branchId, setBranchId] = useState(null);
  const [loading, setLoading] = useState(true);
  const branchRef = useRef(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  useEffect(() => {
    if (head || partnerWide) return;
    if (profile?.branchId != null) setBranchId(profile.branchId);
  }, [head, partnerWide, profile?.branchId]);

  useEffect(() => {
    branchRef.current = branchId;
  }, [branchId]);

  useEffect(() => {
    window.addEventListener("pointerdown", armChime, { once: true });
    return () => window.removeEventListener("pointerdown", armChime);
  }, []);

  const reload = useRef(async () => {});
  reload.current = async () => {
    const multi = multiRef.current;
    if (multi.length > 1 || ((head || partnerWide) && multi.length > 0 && branchRef.current == null)) {
      setLoading(true);
      try {
        const pages = await Promise.all(multi.map((id) => fetchChatInbox(id)));
        if (multiRef.current.join(",") !== multi.join(",")) return;
        setThreads(byRecent(pages.flatMap((page) => page.threads || [])));
        setDirectThreads(byRecent(pages.flatMap((page) => page.directThreads || [])));
      } catch {
        /* keep last list */
      } finally {
        if (multiRef.current.join(",") === multi.join(",")) setLoading(false);
      }
      return;
    }
    const id = branchRef.current;
    if (id == null) {
      setThreads([]);
      setDirectThreads([]);
      if (!head && !partnerWide && profileRef.current && profileRef.current.branchId == null) {
        setLoading(false);
      }
      return;
    }
    setLoading(true);
    try {
      const data = await fetchChatInbox(id);
      if (branchRef.current !== id) return;
      setThreads(byRecent(data.threads));
      setDirectThreads(byRecent(data.directThreads || []));
      if ((head || partnerWide) && data.branches?.length) setBranches(data.branches);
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
      setDirectThreads([]);
    }
    branchRef.current = lockedBranchId;
    setBranchId(lockedBranchId);
  }, [head, lockedBranchId]);

  useEffect(() => {
    if ((!head && !partnerWide) || lockedBranchId != null || multiKey) return undefined;
    let alive = true;
    const load = partnerWide
      ? fetchStaffBranches().then((org) => org?.partner?.branches || [])
      : fetchChatInbox(null).then((data) => data.branches || []);
    load
      .then((list) => {
        if (!alive) return;
        setBranches(list);
        setBranchId(null);
        setAllBranchIds(
          list.map((branch) => Number(branch.id)).filter((id) => Number.isFinite(id)),
        );
        if (!list.length) setLoading(false);
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [head, partnerWide, lockedBranchId, multiKey]);

  useEffect(() => {
    void reload.current();
  }, [branchId, multiKey, allBranchIds]);

  useEffect(() => {
    if (branchId != null) return;
    if (head || partnerWide) return;
    if (!profile) return;
    if (profile.branchId == null) setLoading(false);
  }, [branchId, head, partnerWide, profile]);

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
            : partnerWide
              ? await openPartnerChatLive(controller.signal)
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
              const conversationId = ev?.conversationId == null ? null : Number(ev.conversationId);
              const fromRole = ev?.fromRole || "";
              const eventBranch = ev?.branchId == null ? null : Number(ev.branchId);
              const onDockBranch = partnerWide
                ? true
                : multiRef.current.length > 0
                  ? eventBranch == null || multiRef.current.includes(eventBranch)
                  : eventBranch == null || eventBranch === Number(branchRef.current);
              const openId = getOpenChatBookingId();
              const openDirectId = getOpenDirectChatId();
              const direct = ev?.direct === true;
              const customerPing = fromRole === "customer" && (!scopedRef.current || onDockBranch);
              if (
                customerPing &&
                direct &&
                conversationId != null &&
                !Number.isNaN(conversationId) &&
                openDirectId !== conversationId
              ) {
                playChime();
              } else if (
                customerPing &&
                !direct &&
                bookingId != null &&
                !Number.isNaN(bookingId) &&
                openId !== bookingId
              ) {
                playChime();
              }
              if ((!head && !partnerWide) || onDockBranch) {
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
    if (head || partnerWide || branchId != null) void run();
    return () => {
      stopped = true;
      controller?.abort();
    };
    // Head and partner admin keep one all-branch stream. Staff reconnects only when their branch changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [head, partnerWide, head || partnerWide ? "all" : branchId]);

  const acknowledge = useCallback((bookingId) => {
    setThreads((rows) =>
      rows.map((row) =>
        Number(row.bookingId) === Number(bookingId) && row.unreadCount
          ? { ...row, unreadCount: 0 }
          : row,
      ),
    );
  }, []);

  const acknowledgeDirect = useCallback((conversationId) => {
    const clear = (rows) =>
      rows.map((row) =>
        Number(row.conversationId) === Number(conversationId) && row.unreadCount
          ? { ...row, unreadCount: 0 }
          : row,
      );
    setThreads(clear);
    setDirectThreads(clear);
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

  const noteDirect = useCallback((conversationId, activity) => {
    if (conversationId == null || !activity) return;
    const patch = (rows) =>
      byRecent(
        rows.map((row) => {
          if (Number(row.conversationId) !== Number(conversationId)) return row;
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
      );
    setThreads(patch);
    setDirectThreads(patch);
  }, []);

  const unreadTotal = useMemo(
    () =>
      threads.reduce((sum, row) => sum + (Number(row.unreadCount) || 0), 0) +
      directThreads.reduce((sum, row) => sum + (Number(row.unreadCount) || 0), 0),
    [threads, directThreads],
  );

  const value = useMemo(
    () => ({
      threads,
      directThreads,
      branches,
      branchId,
      setBranchId,
      showBranchPicker: false,
      unreadTotal,
      loading,
      acknowledge,
      acknowledgeDirect,
      noteActivity,
      noteDirect,
    }),
    [
      threads,
      directThreads,
      branches,
      branchId,
      head,
      lockedBranchId,
      unreadTotal,
      loading,
      acknowledge,
      acknowledgeDirect,
      noteActivity,
      noteDirect,
    ],
  );

  return <ChatInboxContext.Provider value={value}>{children}</ChatInboxContext.Provider>;
}
