import { Link, useRouterState } from "@tanstack/react-router";
import { CompanyMark } from "./CompanyMark";
import {
  Building2,
  LayoutDashboard,
  Settings,
  LogOut,
  CalendarClock,
  SlidersHorizontal,
  MessageSquare,
  Star,
} from "lucide-react";
import { useLang } from "./LanguageProvider";
import { appHref } from "@/config";
import { clearSelectedBranch, isHeadAdmin, readSession } from "@/lib/auth";
import { StaffIdentity } from "./StaffIdentity";
import { UnreadBadge, useChatInbox } from "./chat/ChatInboxProvider";
const items = [
  { to: "/dashboard", labelKey: "sidebar.dashboard", icon: LayoutDashboard },
  { to: "/slots", labelKey: "sidebar.slots", icon: CalendarClock },
  { to: "/catalog", labelKey: "sidebar.catalog", icon: Settings },
  { to: "/feedback", labelKey: "sidebar.feedback", icon: Star },
  { to: "/messages", labelKey: "sidebar.messages", icon: MessageSquare },
  { to: "/settings", labelKey: "sidebar.settings", icon: SlidersHorizontal },
];
export function SidebarContent({ onNavigate } = {}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t } = useLang();
  const { unreadTotal } = useChatInbox();
  const headOpen = new Set(["/dashboard", "/feedback", "/messages"]);
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center px-5 h-24 border-b border-sidebar-border">
        <CompanyMark className="h-20 w-auto max-w-[240px]" />
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1">
        {(isHeadAdmin() ? items.filter((it) => headOpen.has(it.to)) : items).map((it) => {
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
              <span className="min-w-0 flex-1">{t(it.labelKey)}</span>
              {it.to === "/messages" ? <UnreadBadge count={unreadTotal} /> : null}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-sidebar-border p-3">
        {readSession().role === "PARTNER_ADMIN" ? (
          <button
            type="button"
            onClick={() => {
              clearSelectedBranch();
              window.location.href = appHref("/branches");
            }}
            className="flex w-full items-center gap-3 rounded-full px-3 py-2.5 text-[15px] text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            <Building2 className="h-[18px] w-[18px]" strokeWidth={2} />
            <span>{t("branches.switch")}</span>
          </button>
        ) : null}
        <div className="glass-soft flex items-center gap-3 rounded-2xl p-3">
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
