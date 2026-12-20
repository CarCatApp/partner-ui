import { SidebarContent } from "./AdminSidebar";
import { StaffIdentity, StaffNameFields } from "./StaffIdentity";
import { StaffProfileProvider } from "./StaffProfileProvider";
import { BookingArrivals } from "./BookingArrivals";
import { BookingChatDock } from "./chat/BookingChatDock";
import { ChatInboxProvider, UnreadBadge, useChatInbox } from "./chat/ChatInboxProvider";
import {
  ArrowLeft,
  Bell,
  Building2,
  Moon,
  Sun,
  Contrast,
  Menu,
  LogOut,
  Settings,
  LayoutDashboard,
  CalendarClock,
  MessageSquare,
  Star,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useLang } from "./LanguageProvider";
import { useEffect, useState } from "react";
import { appHref } from "@/config";
import {
  clearSelectedBranch,
  isAuthed,
  isHeadAdmin,
  needsPasswordChange,
  readSelectedBranchId,
  readSession,
  redirectIfAccessExpired,
  watchAccessExpiry,
} from "@/lib/auth";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Link, useRouterState } from "@tanstack/react-router";
import { CompanyMark } from "./CompanyMark";
import { HeadBranchBar, HeadScopeProvider, useHeadScope } from "./HeadBranchScope";

const tabs = [
  { to: "/dashboard", labelKey: "sidebar.dashboard", icon: LayoutDashboard },
  { to: "/slots", labelKey: "sidebar.slots", icon: CalendarClock },
  { to: "/catalog", labelKey: "sidebar.catalog", icon: Settings },
  { to: "/feedback", labelKey: "sidebar.feedback", icon: Star },
  { to: "/messages", labelKey: "sidebar.messages", icon: MessageSquare },
];

function PanelArrivals() {
  const head = isHeadAdmin();
  const { branchIds } = useHeadScope();
  if (head) return <BookingArrivals head branchIds={branchIds} />;
  return <BookingArrivals />;
}

function pathOf(pathname) {
  return String(pathname || "").replace(/\/$/, "") || "/";
}

function isMessagesPath(pathname) {
  const path = pathOf(pathname);
  return path === "/messages" || path.endsWith("/messages");
}

function headMayOpen(pathname) {
  const path = pathOf(pathname);
  return (
    path === "/" ||
    path === "/dashboard" ||
    path.endsWith("/dashboard") ||
    path === "/messages" ||
    path.endsWith("/messages") ||
    path === "/feedback" ||
    path.endsWith("/feedback") ||
    path === "/vin-history" ||
    path.endsWith("/vin-history")
  );
}

function AdminShell({ children }) {
  const { theme, toggle } = useTheme();
  const { lang, setLang, t } = useLang();
  const { unreadTotal } = useChatInbox();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const head = isHeadAdmin();
  const onMessages = isMessagesPath(pathname);
  const visibleTabs = head
    ? tabs.filter(
        (tab) => tab.to === "/dashboard" || tab.to === "/feedback" || tab.to === "/messages",
      )
    : tabs;

  return (
    <>
      <PanelArrivals />
      {onMessages ? null : <BookingChatDock />}
      <div
        className={[
          "flex w-full flex-col bg-background",
          onMessages ? "h-dvh overflow-hidden" : "min-h-screen",
        ].join(" ")}
        style={head ? { "--admin-top": "12rem" } : undefined}
      >
        <header className="sticky top-0 z-30 shrink-0 border-b border-border bg-background">
          <div className="mx-auto grid h-[88px] w-full max-w-[1760px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6 lg:h-[104px] lg:grid-cols-[1fr_auto_1fr] lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              {readSession().role === "PARTNER_ADMIN" &&
              (pathname === "/dashboard" || pathname === "/") ? (
                <button
                  type="button"
                  onClick={() => {
                    clearSelectedBranch();
                    window.location.href = appHref("/branches");
                  }}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[13px] font-semibold text-foreground transition-colors hover:bg-accent"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t("branches.back")}
                </button>
              ) : null}
              <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
                <SheetTrigger asChild>
                  <button
                    aria-label={t("sidebar.dashboard")}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border transition-colors hover:bg-accent lg:hidden"
                  >
                    <Menu className="h-4 w-4" />
                  </button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-[276px] border-sidebar-border bg-sidebar p-0"
                >
                  <SidebarContent onNavigate={() => setMobileNavOpen(false)} />
                </SheetContent>
              </Sheet>

              <Link to="/dashboard" className="flex min-w-0 items-center">
                <CompanyMark className="h-16 w-auto max-w-[280px] lg:h-20" />
              </Link>
            </div>

            <nav className="hidden items-center justify-center gap-8 lg:flex">
              {visibleTabs.map((tab) => {
                const active = pathname === tab.to || (tab.to === "/dashboard" && pathname === "/");
                return (
                  <Link
                    key={tab.to}
                    to={tab.to}
                    className={[
                      "relative whitespace-nowrap py-2 text-[15px] transition-colors",
                      active
                        ? "font-semibold text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    ].join(" ")}
                  >
                    {t(tab.labelKey)}
                    {tab.to === "/messages" ? (
                      <UnreadBadge count={unreadTotal} className="absolute -right-3.5 -top-1.5" />
                    ) : null}
                    {active && (
                      <span className="absolute -bottom-0.5 left-0 right-0 h-[2px] rounded-full bg-foreground" />
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center justify-end gap-2">
              <div
                className="hidden h-10 items-center gap-0.5 rounded-full border border-border p-0.5 sm:flex"
                aria-label={t("header.language")}
              >
                {["az", "en", "ru"].map((l) => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    className={[
                      "h-9 rounded-full px-3 text-[12px] font-semibold uppercase tracking-wide transition-colors",
                      lang === l
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    ].join(" ")}
                  >
                    {l}
                  </button>
                ))}
              </div>

              <button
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

              <button className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border transition-colors hover:bg-accent">
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-foreground" />
              </button>

              <Popover>
                <PopoverTrigger asChild>
                  <button className="flex h-10 shrink-0 items-center gap-2 rounded-full border border-border pr-1.5 pl-2.5 transition-shadow hover:shadow-[var(--shadow-glow)]">
                    <Menu className="h-4 w-4 text-muted-foreground" />
                    <StaffIdentity
                      size={28}
                      showName={false}
                      showRole={false}
                      interactive={false}
                    />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-72 rounded-2xl p-2">
                  <div className="px-3 py-2.5">
                    <StaffIdentity size={40} />
                    <StaffNameFields />
                  </div>
                  <div className="my-1 h-px bg-border" />
                  {readSession().role === "PARTNER_ADMIN" ? (
                    <button
                      type="button"
                      onClick={() => {
                        clearSelectedBranch();
                        window.location.href = appHref("/branches");
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors hover:bg-accent"
                    >
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      {t("branches.switch")}
                    </button>
                  ) : null}
                  {head ? null : (
                    <Link
                      to="/settings"
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors hover:bg-accent"
                    >
                      <Settings className="h-4 w-4 text-muted-foreground" />
                      {t("sidebar.settings")}
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      import("@/lib/auth").then((m) => {
                        m.signOut();
                        window.location.href = appHref("/login");
                      });
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors hover:bg-accent"
                  >
                    <LogOut className="h-4 w-4 text-muted-foreground" />
                    {t("sidebar.signout")}
                  </button>
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <HeadBranchBar />
        </header>

        <main
          className={
            onMessages
              ? "mx-auto flex min-h-0 w-full max-w-[1760px] flex-1 flex-col overflow-hidden px-4 sm:px-6 lg:px-10"
              : "mx-auto w-full max-w-[1760px] flex-1 animate-fade-in px-4 py-6 sm:px-6 lg:px-10 lg:py-10"
          }
        >
          {children}
        </main>
      </div>
    </>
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
    if (readSession().role === "PARTNER_ADMIN" && readSelectedBranchId() == null) {
      window.location.href = appHref("/branches");
      return;
    }
    setReady(true);
    return watchAccessExpiry();
  }, []);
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
