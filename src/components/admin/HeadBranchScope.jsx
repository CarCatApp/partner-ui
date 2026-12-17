import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Building2 } from "lucide-react";
import { fetchChatInbox } from "@/lib/booking-chat";
import {
  clearHeadScopeBranchId,
  isHeadAdmin,
  readHeadScopeBranchId,
  saveHeadScopeBranchId,
} from "@/lib/auth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLang } from "./LanguageProvider";

const EMPTY = {
  branchId: null,
  branches: [],
  scoped: false,
  ready: true,
  setBranchId: () => {},
};

const HeadScopeContext = createContext(EMPTY);

export function useHeadScope() {
  return useContext(HeadScopeContext);
}

function byName(a, b) {
  return String(a?.name || "").localeCompare(String(b?.name || ""), "az", { sensitivity: "base" });
}

/**
 * Head admin only. null = every branch (today's head view). A number = that branch's board and messages.
 */
export function HeadScopeProvider({ children }) {
  const head = isHeadAdmin();
  const [branches, setBranches] = useState([]);
  const [branchId, setBranchIdState] = useState(() => (head ? readHeadScopeBranchId() : null));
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
        const stored = readHeadScopeBranchId();
        if (stored != null && !list.some((row) => Number(row.id) === Number(stored))) {
          clearHeadScopeBranchId();
        }
        setBranchIdState((prev) =>
          prev != null && list.some((row) => Number(row.id) === Number(prev)) ? prev : null,
        );
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [head]);

  const setBranchId = useCallback(
    (id) => {
      if (!head) return;
      const next = id == null || Number.isNaN(Number(id)) ? null : Number(id);
      setBranchIdState(next);
      if (next == null) clearHeadScopeBranchId();
      else saveHeadScopeBranchId(next);
    },
    [head],
  );

  const value = useMemo(() => {
    if (!head) return EMPTY;
    return {
      branchId,
      branches,
      scoped: branchId != null,
      ready,
      setBranchId,
    };
  }, [head, branchId, branches, ready, setBranchId]);

  return <HeadScopeContext.Provider value={value}>{children}</HeadScopeContext.Provider>;
}

export function HeadBranchBar() {
  const { t } = useLang();
  const { branchId, branches, ready, setBranchId } = useHeadScope();
  if (!isHeadAdmin()) return null;
  const known = branches.some((row) => Number(row.id) === Number(branchId));
  const value = branchId == null ? "all" : String(branchId);
  const selectedName =
    branchId == null
      ? t("headScope.all")
      : branches.find((row) => Number(row.id) === Number(branchId))?.name || "…";
  return (
    <div className="border-t border-border">
      <div className="mx-auto flex w-full max-w-[1760px] items-center gap-3 px-4 py-2.5 sm:px-6 lg:px-10">
        <span className="shrink-0 text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">
          {t("headScope.branch")}
        </span>
        <div className="w-full min-w-0 max-w-[20rem]">
          <Select
            value={value}
            disabled={!ready}
            onValueChange={(next) => setBranchId(next === "all" ? null : Number(next))}
          >
            <SelectTrigger
              aria-label={t("headScope.branch")}
              title={selectedName}
              className="h-10 w-full min-w-0 gap-2 rounded-full border-border bg-background px-3 text-[13px] font-semibold text-foreground shadow-none hover:bg-accent focus:ring-0 disabled:opacity-60 [&_svg]:shrink-0 [&>span]:min-w-0 [&>span]:flex-1"
            >
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="min-w-[18rem] rounded-2xl" position="popper">
              <SelectItem value="all" className="rounded-lg text-[13px]">
                {t("headScope.all")}
              </SelectItem>
              {branchId != null && !known ? (
                <SelectItem value={String(branchId)} className="rounded-lg text-[13px]">
                  …
                </SelectItem>
              ) : null}
              {branches.map((branch) => (
                <SelectItem
                  key={branch.id}
                  value={String(branch.id)}
                  className="rounded-lg text-[13px]"
                >
                  {branch.name || "—"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
