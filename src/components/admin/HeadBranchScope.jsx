import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Building2, Check } from "lucide-react";
import { fetchChatInbox } from "@/lib/booking-chat";
import {
  clearHeadScopeBranchId,
  isHeadAdmin,
  readHeadScopeBranchIds,
  saveHeadScopeBranchIds,
} from "@/lib/auth";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useLang } from "./LanguageProvider";

const EMPTY = {
  branchId: null,
  branchIds: [],
  branches: [],
  scoped: false,
  ready: true,
  setBranchId: () => {},
  setBranchIds: () => {},
};

const HeadScopeContext = createContext(EMPTY);

export function useHeadScope() {
  return useContext(HeadScopeContext);
}

function byName(a, b) {
  return String(a?.name || "").localeCompare(String(b?.name || ""), "az", { sensitivity: "base" });
}

function sameIds(left, right) {
  if (left.length !== right.length) return false;
  const set = new Set(left.map(Number));
  return right.every((id) => set.has(Number(id)));
}

/**
 * Head admin only. Empty branchIds = every branch. One or more ids = that subset.
 */
export function HeadScopeProvider({ children }) {
  const head = isHeadAdmin();
  const [branches, setBranches] = useState([]);
  const [branchIds, setBranchIdsState] = useState(() => (head ? readHeadScopeBranchIds() : []));
  const [ready, setReady] = useState(!head);

  useEffect(() => {
    if (!head) return undefined;
    let alive = true;
    fetchChatInbox(null)
      .then((data) => {
        if (!alive) return;
        const list = (Array.isArray(data?.branches) ? data.branches : [])
          .filter((row) => row?.id != null)
          .slice()
          .sort(byName);
        setBranches(list);
        const known = new Set(list.map((row) => Number(row.id)));
        setBranchIdsState((prev) => {
          const next = prev.filter((id) => known.has(Number(id)));
          if (next.length === list.length) return [];
          if (!sameIds(next, prev)) saveHeadScopeBranchIds(next);
          return next;
        });
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [head]);

  const setBranchIds = useCallback(
    (ids) => {
      if (!head) return;
      const known = new Set(branches.map((row) => Number(row.id)));
      let next = [...new Set((ids || []).map(Number).filter((id) => known.has(id)))];
      if (branches.length && next.length === branches.length) next = [];
      setBranchIdsState(next);
      if (!next.length) clearHeadScopeBranchId();
      else saveHeadScopeBranchIds(next);
    },
    [head, branches],
  );

  const setBranchId = useCallback(
    (id) => {
      setBranchIds(id == null || Number.isNaN(Number(id)) ? [] : [Number(id)]);
    },
    [setBranchIds],
  );

  const branchId = branchIds.length === 1 ? branchIds[0] : null;

  const value = useMemo(() => {
    if (!head) return EMPTY;
    return {
      branchId,
      branchIds,
      branches,
      scoped: branchIds.length > 0,
      ready,
      setBranchId,
      setBranchIds,
    };
  }, [head, branchId, branchIds, branches, ready, setBranchId, setBranchIds]);

  return <HeadScopeContext.Provider value={value}>{children}</HeadScopeContext.Provider>;
}

export function HeadBranchBar() {
  const { t } = useLang();
  const { branchIds, branches, ready, setBranchIds } = useHeadScope();
  const [open, setOpen] = useState(false);
  if (!isHeadAdmin()) return null;
  const selected = new Set(branchIds.map(Number));
  const allOn = branchIds.length === 0;
  const label =
    branchIds.length === 0
      ? t("headScope.all")
      : branchIds.length === 1
        ? branches.find((row) => Number(row.id) === Number(branchIds[0]))?.name || "…"
        : t("headScope.count").replace("{n}", String(branchIds.length));

  function toggle(id) {
    const next = new Set(selected);
    if (next.has(Number(id))) next.delete(Number(id));
    else next.add(Number(id));
    setBranchIds([...next]);
  }

  return (
    <div className="border-t border-border">
      <div className="mx-auto flex w-full max-w-[1760px] items-center gap-3 px-4 py-2.5 sm:px-6 lg:px-10">
        <span className="shrink-0 text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">
          {t("headScope.branch")}
        </span>
        <div className="w-full min-w-0 max-w-[20rem]">
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                disabled={!ready}
                aria-label={t("headScope.branch")}
                title={label}
                className="flex h-10 w-full min-w-0 items-center gap-2 rounded-full border border-border bg-background px-3 text-left text-[13px] font-semibold text-foreground hover:bg-accent disabled:opacity-60"
              >
                <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{label}</span>
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-[20rem] rounded-2xl border-border bg-popover p-2 text-popover-foreground"
            >
              <button
                type="button"
                onClick={() => setBranchIds([])}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[13px] text-foreground hover:bg-accent",
                  allOn && "bg-muted",
                )}
              >
                <span className="grid h-4 w-4 place-items-center rounded border border-border bg-background">
                  {allOn ? <Check className="h-3 w-3 text-foreground" /> : null}
                </span>
                {t("headScope.all")}
              </button>
              <div className="mt-1 max-h-72 overflow-y-auto">
                {branches.map((branch) => {
                  const on = selected.has(Number(branch.id));
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => toggle(branch.id)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[13px] text-foreground hover:bg-accent",
                        on && "bg-muted",
                      )}
                    >
                      <span className="grid h-4 w-4 place-items-center rounded border border-border bg-background">
                        {on ? <Check className="h-3 w-3 text-foreground" /> : null}
                      </span>
                      <span className="min-w-0 truncate">{branch.name || "—"}</span>
                    </button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  );
}
