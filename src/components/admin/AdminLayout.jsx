import { SidebarContent } from "./AdminSidebar";
import { StaffIdentity, StaffNameFields } from "./StaffIdentity";
import { StaffProfileProvider } from "./StaffProfileProvider";
import { BookingArrivals } from "./BookingArrivals";
import { BookingChatDock } from "./chat/BookingChatDock";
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
];

function PanelArrivals() {
  const head = isHeadAdmin();
  const { scoped, branchId } = useHeadScope();
  if (head) {
    if (!scoped || branchId == null) return null;
    return <BookingArrivals branchId={branchId} />;
  }
  return <BookingArrivals />;
}

function headMayOpen(pathname) {
  const path = String(pathname || "").replace(/\/$/, "") || "/";
  return (
    path === "/" ||
    path === "/dashboard" ||
    path.endsWith("/dashboard") ||
    path === "/vin-history" ||
    path.endsWith("/vin-history")
  );
}
export function AdminLayout({ children }) {
  const { theme, toggle } = useTheme();
  const { lang, setLang, t } = useLang();
  const [ready, setReady] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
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
  const head = isHeadAdmin();
  const visibleTabs = head ? tabs.filter((tab) => tab.to === "/dashboard") : tabs;
  return (
    <StaffProfileProvider>
      <HeadScopeProvider>
        <PanelArrivals />
        <BookingChatDock />
        <div
          className="min-h-screen w-full flex flex-col bg-background"
          style={head ? { "--admin-top": "12rem" } : undefined}
        >
          {/* Airbnb-style top navigation */}
          <header className="sticky top-0 z-30 border-b border-border bg-background">
            <div className="mx-auto w-full max-w-[1760px] h-[88px] lg:h-[104px] px-4 sm:px-6 lg:px-10 grid grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-3">
              {/* left: mobile menu + logo */}
              <div className="flex items-center gap-3 min-w-0">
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
                      className="lg:hidden h-10 w-10 shrink-0 rounded-full border border-border flex items-center justify-center hover:bg-accent transition-colors"
                    >
                      <Menu className="h-4 w-4" />
                    </button>
                  </SheetTrigger>
                  <SheetContent
                    side="left"
                    className="p-0 w-[276px] bg-sidebar border-sidebar-border"
                  >
                    <SidebarContent onNavigate={() => setMobileNavOpen(false)} />
                  </SheetContent>
                </Sheet>

                <Link to="/dashboard" className="flex items-center min-w-0">
                  <CompanyMark className="h-16 lg:h-20 w-auto max-w-[280px]" />
                </Link>
              </div>

              {/* center: tabs (desktop) */}
              <nav className="hidden lg:flex items-center justify-center gap-8">
                {visibleTabs.map((tab) => {
                  const active =
                    pathname === tab.to || (tab.to === "/dashboard" && pathname === "/");
                  return (
                    <Link
                      key={tab.to}
                      to={tab.to}
                      className={[
                        "relative py-2 text-[15px] transition-colors",
                        active
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      ].join(" ")}
                    >
                      {t(tab.labelKey)}
                      {active && (
                        <span className="absolute -bottom-0.5 left-0 right-0 h-[2px] rounded-full bg-foreground" />
                      )}
                    </Link>
                  );
                })}
              </nav>

              {/* right: controls */}
              <div className="flex items-center justify-end gap-2">
                <div
                  className="hidden sm:flex items-center gap-0.5 p-0.5 h-10 rounded-full border border-border"
                  aria-label={t("header.language")}
                >
                  {["az", "en", "ru"].map((l) => (
                    <button
                      key={l}
                      onClick={() => setLang(l)}
                      className={[
                        "h-9 px-3 rounded-full text-[12px] font-semibold uppercase tracking-wide transition-colors",
                        lang === l
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent",
                      ].join(" ")}
                    >
                      {l}
                    </button>
                  ))}
                </div>

                <button
                  onClick={toggle}
                  aria-label={t("header.toggleTheme")}
                  className="h-10 w-10 rounded-full border border-border flex items-center justify-center hover:bg-accent transition-colors shrink-0"
                >
                  {theme === "light" ? (
                    <Moon className="h-4 w-4" />
                  ) : theme === "dark" ? (
                    <Contrast className="h-4 w-4" />
                  ) : (
                    <Sun className="h-4 w-4" />
                  )}
                </button>

                <button className="relative h-10 w-10 rounded-full border border-border flex items-center justify-center hover:bg-accent transition-colors shrink-0">
                  <Bell className="h-4 w-4" />
                  <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-foreground" />
                </button>

                {/* Airbnb user pill */}
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="h-10 pl-2.5 pr-1.5 rounded-full border border-border flex items-center gap-2 hover:shadow-[var(--shadow-glow)] transition-shadow shrink-0">
                      <Menu className="h-4 w-4 text-muted-foreground" />
                      <StaffIdentity
                        size={28}
                        showName={false}
                        showRole={false}
                        interactive={false}
                      />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-72 p-2 rounded-2xl">
                    <div className="px-3 py-2.5">
                      <StaffIdentity size={40} />
                      <StaffNameFields />
                    </div>
                    <div className="h-px bg-border my-1" />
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
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] hover:bg-accent transition-colors"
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
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] hover:bg-accent transition-colors"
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

          <main className="flex-1 w-full mx-auto max-w-[1760px] px-4 sm:px-6 lg:px-10 py-6 lg:py-10 animate-fade-in">
            {children}
          </main>
        </div>
      </HeadScopeProvider>
    </StaffProfileProvider>
  );
}
