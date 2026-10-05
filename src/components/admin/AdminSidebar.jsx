import { Link, useRouterState } from "@tanstack/react-router";
import hyperLogo from "@/assets/hyper-logo.png";
import hyperLogoLight from "@/assets/hyper-logo-light.png";
import { LayoutDashboard, Settings, LogOut, CalendarClock, SlidersHorizontal } from "lucide-react";
import { useLang } from "./LanguageProvider";
import { appHref } from "@/config";
import { StaffIdentity } from "./StaffIdentity";
const items = [
  { to: "/dashboard", labelKey: "sidebar.dashboard", icon: LayoutDashboard },
  { to: "/slots", labelKey: "sidebar.slots", icon: CalendarClock },
  { to: "/catalog", labelKey: "sidebar.catalog", icon: Settings },
  { to: "/settings", labelKey: "sidebar.settings", icon: SlidersHorizontal },
];
export function SidebarContent({ onNavigate } = {}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t } = useLang();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center px-5 h-[68px] border-b border-sidebar-border">
        <img
          src={hyperLogoLight}
          alt="Hyper"
          className="h-9 w-auto object-contain select-none block dark:hidden [.red_&]:hidden"
          draggable={false}
        />
        <img
          src={hyperLogo}
          alt="Hyper"
          className="h-9 w-auto object-contain select-none hidden dark:block [.red_&]:block"
          draggable={false}
        />
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1">
        {items.map((it) => {
          const active = pathname === it.to || (it.to === "/dashboard" && pathname === "/");
          const Icon = it.icon;
          return (
            <Link
              key={it.to}
              to={it.to}
              onClick={onNavigate}
              className={[
                "group flex items-center gap-3 px-3 py-2.5 rounded-full text-[15px] transition-all duration-200",
                active
                  ? "bg-accent text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-sidebar-accent",
              ].join(" ")}
            >
              <Icon
                className={[
                  "h-[18px] w-[18px] transition-colors",
                  active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground",
                ].join(" ")}
                strokeWidth={2}
              />
              <span>{t(it.labelKey)}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-sidebar-border">
        <div className="glass-soft rounded-2xl p-3 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <StaffIdentity size={36} />
          </div>
          <button
            onClick={() => {
              import("@/lib/auth").then((m) => {
                m.signOut();
                window.location.href = appHref("/login");
              });
            }}
            className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            aria-label={t("sidebar.signout")}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
export function AdminSidebar() {
  return (
    <aside className="hidden lg:flex w-[248px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar/70 backdrop-blur-xl">
      <SidebarContent />
    </aside>
  );
}
