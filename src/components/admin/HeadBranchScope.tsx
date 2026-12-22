import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { fetchChatInbox } from "@/lib/booking-chat";
import {
  clearHeadScopeBranchId,
  isHeadAdmin,
  readHeadScopeBranchIds,
  saveHeadScopeBranchIds,
} from "@/lib/auth";
import { useLang } from "./LanguageProvider";
import type { Branch } from "@/types/api";
import type { ReactNode } from "react";

interface HeadScope {
  /** The picked branch, when it is only one. */
  branchId: number | null;
  branchIds: number[];
  branches: Branch[];
  scoped: boolean;
  ready: boolean;
  setBranchId: (id: number | null) => void;
  setBranchIds: (ids: number[]) => void;
}

const EMPTY: HeadScope = {
  branchId: null,
  branchIds: [],
  branches: [],
  scoped: false,
  ready: true,
  setBranchId: () => {},
  setBranchIds: () => {},
};

const HeadScopeContext = createContext<HeadScope>(EMPTY);

export function useHeadScope() {
  return useContext(HeadScopeContext);
}

function byName(a: Branch, b: Branch) {
  return String(a?.name || "").localeCompare(String(b?.name || ""), "az", { sensitivity: "base" });
}

function sameIds(left: number[], right: number[]) {
  if (left.length !== right.length) return false;
  const set = new Set(left.map(Number));
  return right.every((id) => set.has(Number(id)));
}

/**
 * Head admin only. Empty branchIds = every branch. One or more ids = that subset.
 */
export function HeadScopeProvider({ children }: { children: ReactNode }) {
  const head = isHeadAdmin();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchIds, setBranchIdsState] = useState<number[]>(() =>
    head ? readHeadScopeBranchIds() : [],
  );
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
    (ids: number[]) => {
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
    (id: number | null) => {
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

/** Head admin's branch filter for the top bar. */
export function HeadBranchPicker() {
  const { t } = useLang();
  const { branchIds, branches, ready, setBranchIds } = useHeadScope();
  const selected = new Set(branchIds.map(Number));
  const label =
    selected.size === 0
      ? t("headScope.all")
      : selected.size === 1
        ? branches.find((row) => selected.has(Number(row.id)))?.name || "…"
        : t("headScope.count").replace("{n}", String(selected.size));

  function toggle(id: number) {
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setBranchIds([...next]);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="soft" disabled={!ready} title={label} className="min-w-0 max-w-80">
          <span className="font-normal text-muted-foreground">{t("headScope.branch")}</span>
          <span className="truncate">{label}</span>
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-96 w-72">
        <DropdownMenuCheckboxItem
          checked={selected.size === 0}
          onSelect={(event) => event.preventDefault()}
          onCheckedChange={() => setBranchIds([])}
        >
          {t("headScope.all")}
        </DropdownMenuCheckboxItem>
        {branches.map((branch) => (
          <DropdownMenuCheckboxItem
            key={branch.id}
            checked={selected.has(Number(branch.id))}
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={() => toggle(Number(branch.id))}
          >
            {branch.name || "—"}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
