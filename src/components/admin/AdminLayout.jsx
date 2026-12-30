import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Building2, ChevronDown, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { appHref } from "@/config";
import {
  clearSelectedBranch,
  isAuthed,
  isHeadAdmin,
  isPartnerAdmin,
  needsPasswordChange,
  partnerNeedsBranch,
  readSelectedBranchId,
  redirectIfAccessExpired,
  signOut,
  watchAccessExpiry,
} from "@/lib/auth";
import { PhoneNav, SideNav } from "./AdminNav";
import { BookingArrivals } from "./BookingArrivals";
import { BookingChatDock } from "./chat/BookingChatDock";
import { ChatInboxProvider } from "./chat/ChatInboxProvider";
import { CompanyMark } from "./CompanyMark";
import { HeadBranchPicker, HeadScopeProvider, useHeadScope } from "./HeadBranchScope";
import { LanguageSwitch } from "./HeaderControls";
import { useLang } from "./LanguageProvider";
import { StaffIdentity, StaffNameFields } from "./StaffIdentity";
import { StaffProfileProvider, useStaffProfile } from "./StaffProfileProvider";

const HEAD_PAGES = ["/dashboard", "/feedback", "/vin-history"];

const headMayOpen = (pathname) => {
  const path = pathname.replace(/\/$/, "");
  return path === "" || HEAD_PAGES.some((page) => path.endsWith(page));
};

function PanelArrivals() {
  const { branchIds } = useHeadScope();
  if (isHeadAdmin()) return <BookingArrivals head branchIds={branchIds} />;
  if (isPartnerAdmin()) return <BookingArrivals partnerWide />;
  return <BookingArrivals />;
}

function switchBranch() {
  clearSelectedBranch();
  const path = window.location.pathname.replace(/\/$/, "");
  const next = path.match(/\/(slots|catalog|settings)$/)?.[0];
  window.location.href = appHref(next ? `/branches?next=${encodeURIComponent(next)}` : "/branches");
}

function leave() {
  signOut();
  window.location.href = appHref("/login");
}

/** Current branch. A partner admin switches it on slot and service pages. Head admin filters by it. */
function BranchControl() {
  const { t } = useLang();
  const { profile } = useStaffProfile();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (isHeadAdmin()) return <HeadBranchPicker />;
  const title =
    isPartnerAdmin() && !partnerNeedsBranch(pathname)
      ? profile?.partnerName || profile?.name
      : profile?.name;
  const branch = (
    <>
      <CompanyMark />
      <span className="truncate text-[15px] font-semibold">{title}</span>
    </>
  );
  if (!isPartnerAdmin() || !partnerNeedsBranch(pathname)) {
    return <div className="flex min-w-0 items-center gap-3">{branch}</div>;
  }
  return (
    <button
      type="button"
      onClick={switchBranch}
      title={t("branches.switch")}
      className="flex min-w-0 cursor-pointer items-center gap-3 rounded-xl pr-3 transition-colors hover:bg-accent"
    >
      {branch}
      <ChevronDown className="size-4 shrink-0" />
    </button>
  );
}

function ProfileMenu() {
  const { t } = useLang();
  return (
    <Popover>
      <PopoverTrigger className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full">
        <span className="hidden sm:block">
          <StaffIdentity size={40} interactive={false} />
        </span>
        <span className="sm:hidden">
          <StaffIdentity size={40} interactive={false} showName={false} />
        </span>
        <ChevronDown className="size-4" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-2">
        <StaffIdentity size={44} />
        <StaffNameFields />
        <LanguageSwitch className="border-t border-border pt-2 sm:hidden" />
        <div className="border-t border-border pt-2">
          {isPartnerAdmin() ? (
            <Button variant="ghost" className="w-full justify-start px-3" onClick={switchBranch}>
              <Building2 />
              {t("branches.switch")}
            </Button>
          ) : null}
          <Button variant="ghost" className="w-full justify-start px-3" onClick={leave}>
            <LogOut />
            {t("sidebar.signout")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function AdminShell({ children }) {
  return (
    <div className="flex min-h-dvh bg-background">
      <PanelArrivals />
      <BookingChatDock />
      <SideNav />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-4 bg-card px-4 sm:px-6 lg:px-10">
          <BranchControl />
          <div className="flex shrink-0 items-center gap-3">
            <LanguageSwitch className="hidden sm:flex" />
            <ProfileMenu />
          </div>
        </header>
        <main className="w-full max-w-[1400px] flex-1 animate-fade-in px-4 pb-40 pt-6 sm:px-6 lg:px-10 lg:pb-24">
          {children}
        </main>
      </div>
      <PhoneNav />
    </div>
  );
}

export function AdminLayout({ children }) {
  const [ready, setReady] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    if (redirectIfAccessExpired()) return;
    if (!isAuthed()) {
      window.location.href = appHref(needsPasswordChange() ? "/change-password" : "/login");
      return;
    }
    if (isPartnerAdmin() && readSelectedBranchId() == null && partnerNeedsBranch(pathname)) {
      const next = pathname.replace(/\/$/, "").match(/\/(slots|catalog|settings)$/)?.[0] || "/slots";
      window.location.href = appHref(`/branches?next=${encodeURIComponent(next)}`);
      return;
    }
    setReady(true);
    return watchAccessExpiry();
  }, [pathname]);
  useEffect(() => {
    if (!ready || !isHeadAdmin()) return;
    if (!headMayOpen(pathname)) window.location.href = appHref("/dashboard");
  }, [ready, pathname]);
  if (!ready) return null;
  return (
    <StaffProfileProvider>
      <HeadScopeProvider>
        <ChatInboxProvider>
          <AdminShell>{children}</AdminShell>
        </ChatInboxProvider>
      </HeadScopeProvider>
    </StaffProfileProvider>
  );
}
