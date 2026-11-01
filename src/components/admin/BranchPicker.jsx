import { useEffect, useState } from "react";
import { ChevronRight, LogOut, MapPin, Moon, Sun, Contrast } from "lucide-react";
import carcatLogo from "@/assets/carcat-logo.png";
import { appHref } from "@/config";
import { useLang } from "./LanguageProvider";
import { useTheme } from "./ThemeProvider";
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

function branchOpen(branch) {
  return branch?.active !== false && branch?.partnerActive !== false;
}

function BranchRow({ branch, open, onPick, suspendedLabel }) {
  const address = branch.address || branch.contactPhone || "";
  const body = (
    <>
      <span
        className={[
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border",
          open ? "bg-accent text-foreground" : "bg-muted text-muted-foreground",
        ].join(" ")}
      >
        <MapPin className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-semibold tracking-tight text-foreground">
          {branch.name || "—"}
        </span>
        {address ? (
          <span className="mt-0.5 block truncate text-[11.5px] text-muted-foreground">{address}</span>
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
      className="glass group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl px-5 py-4 text-left transition-colors hover:bg-accent/40"
    >
      <span
        className="absolute top-0 left-0 h-full w-[3px] bg-transparent transition-colors group-hover:bg-primary/40"
        aria-hidden
      />
      {body}
    </button>
  );
}

export function BranchPicker() {
  const { lang, setLang, t } = useLang();
  const { theme, toggle } = useTheme();
  const [branches, setBranches] = useState([]);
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
        if (alive) setError(err instanceof Error ? err.message : "");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      stopWatch();
    };
  }, []);

  function pick(branch) {
    saveSelectedBranch(branch.id);
    window.location.assign(appHref("/dashboard"));
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="mx-auto grid h-[88px] w-full max-w-[1760px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6 lg:h-[104px] lg:px-10">
          <img
            src={carcatLogo}
            alt="CarCat"
            className="h-16 w-auto max-w-[280px] object-contain lg:h-20 dark:invert [.red_&]:invert"
          />
          <div className="flex items-center justify-end gap-2">
            <div
              className="hidden h-10 items-center gap-0.5 rounded-full border border-border p-0.5 sm:flex"
              aria-label={t("header.language")}
            >
              {["az", "en", "ru"].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={[
                    "h-9 rounded-full px-3 text-[12px] font-semibold tracking-wide uppercase transition-colors",
                    lang === code
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  ].join(" ")}
                >
                  {code}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={toggle}
              aria-label={t("header.toggleTheme")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border transition-colors hover:bg-accent"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : theme === "dark" ? (
                <Contrast className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                signOut();
                window.location.href = appHref("/login");
              }}
              aria-label={t("sidebar.signout")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1760px] flex-1 animate-fade-in px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="max-w-[640px] space-y-5">
          <header className="space-y-1.5">
            {partnerName ? (
              <p className="text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">
                {partnerName}
              </p>
            ) : null}
            <h1 className="text-[22px] font-extrabold tracking-tight sm:text-[28px]">{t("branches.title")}</h1>
            <p className="text-[13px] text-muted-foreground">{t("branches.subtitle")}</p>
          </header>

          <AuthError>{error}</AuthError>

          {loading ? (
            <div className="glass rounded-2xl p-12 text-center text-[13px] text-muted-foreground">
              {t("branches.loading")}
            </div>
          ) : null}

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
