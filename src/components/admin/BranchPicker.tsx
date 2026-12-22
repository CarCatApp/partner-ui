import { useEffect, useState } from "react";
import { ChevronRight, LogOut, MapPin } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { appHref } from "@/config";
import { useLang } from "./LanguageProvider";
import { LanguageSwitch } from "./HeaderControls";
import { PageHeader } from "./PageHeader";
import { AuthError } from "@/components/auth/AuthLayout";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  needsPasswordChange,
  readSession,
  redirectIfAccessExpired,
  saveSelectedBranch,
  signOut,
  watchAccessExpiry,
} from "@/lib/auth";
import { fetchStaffBranches } from "@/lib/staff-catalog";
import { BranchesSkeleton } from "./Skeletons";
import { errorMessage } from "@/lib/utils";
import type { Branch } from "@/types/api";

function branchOpen(branch: Branch) {
  return branch?.active !== false && branch?.partnerActive !== false;
}

interface BranchRowProps {
  branch: Branch;
  open: boolean;
  onPick: (branch: Branch) => void;
  suspendedLabel: string;
}

function BranchRow({ branch, open, onPick, suspendedLabel }: BranchRowProps) {
  const address = branch.address || branch.contactPhone || "";
  const body = (
    <>
      <span
        className={[
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
          open ? "bg-background text-foreground" : "bg-muted text-muted-foreground",
        ].join(" ")}
      >
        <MapPin className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-semibold text-foreground">
          {branch.name || "—"}
        </span>
        {address ? (
          <span className="mt-0.5 block truncate text-[14px] text-muted-foreground">{address}</span>
        ) : null}
      </span>
      {open ? <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" /> : null}
    </>
  );

  if (!open) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className="cursor-suspended glass flex w-full items-center gap-4 rounded-2xl px-5 py-4 text-left"
            role="group"
            aria-disabled="true"
            aria-label={suspendedLabel}
          >
            {body}
          </div>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          align="start"
          className="max-w-[280px] overflow-visible px-3 py-2 text-left leading-snug whitespace-normal"
        >
          {suspendedLabel}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onPick(branch)}
      className="glass flex w-full cursor-pointer items-center gap-4 rounded-2xl px-5 py-4 text-left transition-colors hover:bg-accent"
    >
      {body}
    </button>
  );
}

export function BranchPicker() {
  const { t } = useLang();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [partnerName, setPartnerName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (redirectIfAccessExpired()) return undefined;
    const session = readSession();
    if (!session.token) {
      window.location.href = appHref("/login");
      return undefined;
    }
    if (needsPasswordChange()) {
      window.location.href = appHref("/change-password");
      return undefined;
    }
    if (session.role !== "PARTNER_ADMIN") {
      window.location.href = appHref("/dashboard");
      return undefined;
    }
    let alive = true;
    const stopWatch = watchAccessExpiry();
    fetchStaffBranches()
      .then((org) => {
        if (!alive) return;
        setBranches(org?.partner?.branches || []);
        setPartnerName(org?.partner?.name || "");
      })
      .catch((err) => {
        if (alive) setError(errorMessage(err));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      stopWatch();
    };
  }, []);

  function pick(branch: Branch) {
    saveSelectedBranch(branch.id);
    window.location.assign(appHref("/dashboard"));
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <header className="flex h-[72px] items-center justify-between gap-4 bg-card px-4 sm:px-6 lg:px-10">
        <BrandMark />
        <div className="flex items-center gap-3">
          <LanguageSwitch className="hidden sm:flex" />
          <Button
            size="icon"
            variant="soft"
            aria-label={t("sidebar.signout")}
            onClick={() => {
              signOut();
              window.location.href = appHref("/login");
            }}
          >
            <LogOut />
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full flex-1 animate-fade-in px-4 py-6 sm:px-6 lg:px-10">
        <div className="max-w-[640px] space-y-5">
          <PageHeader title={t("branches.title")} lead={partnerName || t("branches.subtitle")} />

          <AuthError>{error}</AuthError>

          {loading ? <BranchesSkeleton label={t("branches.loading")} /> : null}

          {!loading && !error && branches.length === 0 ? (
            <div className="glass rounded-2xl p-12 text-center text-[13px] text-muted-foreground">
              {t("branches.empty")}
            </div>
          ) : null}

          {!loading && branches.length > 0 ? (
            <TooltipProvider delayDuration={150}>
              <div className="space-y-3">
                {branches.map((branch) => (
                  <BranchRow
                    key={branch.id}
                    branch={branch}
                    open={branchOpen(branch)}
                    onPick={pick}
                    suspendedLabel={t("branches.suspended")}
                  />
                ))}
              </div>
            </TooltipProvider>
          ) : null}
        </div>
      </main>
    </div>
  );
}
