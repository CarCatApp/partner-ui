import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  CalendarDays,
  ChevronsLeft,
  Clock,
  MoreHorizontal,
  SlidersHorizontal,
  Star,
  Wrench,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isHeadAdmin } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { useLang } from "./LanguageProvider";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  to: "/dashboard" | "/slots" | "/catalog" | "/feedback" | "/settings";
  labelKey: string;
  icon: LucideIcon;
  /** Shown to the head admin too. */
  head?: boolean;
}

const ITEMS: NavItem[] = [
  { to: "/dashboard", labelKey: "sidebar.dashboard", icon: CalendarDays, head: true },
  { to: "/slots", labelKey: "sidebar.slots", icon: Clock },
  { to: "/catalog", labelKey: "sidebar.catalog", icon: Wrench },
  { to: "/feedback", labelKey: "sidebar.feedback", icon: Star, head: true },
  { to: "/settings", labelKey: "sidebar.settings", icon: SlidersHorizontal },
];
/** The phone bar has room for three pages and "More". */
const PHONE_LIMIT = 3;
const COLLAPSED_KEY = "sidebarCollapsed";

function useNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return {
    items: isHeadAdmin() ? ITEMS.filter((item) => item.head) : ITEMS,
    isActive: (item: NavItem) => pathname.replace(/\/$/, "").endsWith(item.to),
  };
}

/** Collapsed state of the side menu, remembered in this browser. */
function useCollapsed() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const toggle = () => {
    setCollapsed(!collapsed);
    try {
      localStorage.setItem(COLLAPSED_KEY, collapsed ? "0" : "1");
    } catch {
      // Private mode: the choice lasts until the page closes.
    }
  };
  return [collapsed, toggle] as const;
}

/** Menu of wide screens. Collapsed, it shows icons and opens over the page on hover or focus. */
export function SideNav() {
  const { t } = useLang();
  const { items, isActive } = useNav();
  const [collapsed, toggle] = useCollapsed();
  const [peek, setPeek] = useState(false);
  const open = !collapsed || peek;
  const label = t(collapsed ? "sidebar.expand" : "sidebar.collapse");
  const fade = cn("whitespace-nowrap transition-opacity duration-200", !open && "opacity-0");
  return (
    <div
      className={cn(
        "sticky top-0 z-40 hidden h-dvh shrink-0 transition-[width] duration-300 lg:block",
        collapsed ? "w-20" : "w-56",
      )}
    >
      <div
        className={cn(
          "absolute inset-y-0 left-0 bg-sidebar transition-[width,box-shadow] duration-300",
          open ? "w-56" : "w-20",
          collapsed && peek && "shadow-[8px_0_32px_rgba(18,18,18,0.12)]",
        )}
        onMouseEnter={() => setPeek(true)}
        onMouseLeave={() => setPeek(false)}
        onFocus={() => setPeek(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPeek(false)}
      >
        <aside className="flex h-full flex-col gap-6 overflow-hidden px-4 py-4">
          <Link to="/dashboard" aria-label="CarCat Partner" className="px-0.5">
            <BrandMark textClassName={fade} />
          </Link>
          <nav aria-label={t("sidebar.nav")} className="space-y-1.5">
            {items.map((item) => {
              const active = isActive(item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-12 items-center gap-3 rounded-xl px-3.5 text-[15px] transition-colors hover:bg-accent",
                    active ? "bg-accent font-semibold" : "font-medium",
                  )}
                >
                  <item.icon className="size-5 shrink-0" strokeWidth={1.75} />
                  <span className={fade}>{t(item.labelKey)}</span>
                </Link>
              );
            })}
          </nav>
        </aside>
        <button
          type="button"
          aria-label={label}
          aria-expanded={!collapsed}
          title={label}
          onClick={() => {
            toggle();
            setPeek(false);
          }}
          className="absolute -right-3.5 top-[22px] flex size-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-[0_2px_8px_rgba(18,18,18,0.08)] transition-colors hover:bg-accent hover:text-foreground"
        >
          <ChevronsLeft
            className={cn("size-3.5 transition-transform duration-300", collapsed && "rotate-180")}
          />
        </button>
      </div>
    </div>
  );
}

const PHONE_ITEM =
  "flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[12px] font-medium";
const tone = (active: boolean) =>
  active ? "text-foreground font-semibold" : "text-muted-foreground";

export function PhoneNav() {
  const { t } = useLang();
  const { items, isActive } = useNav();
  const more = items.slice(PHONE_LIMIT);
  return (
    <nav
      aria-label={t("sidebar.nav")}
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {items.slice(0, PHONE_LIMIT).map((item) => {
        const active = isActive(item);
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={cn(PHONE_ITEM, tone(active))}
          >
            <item.icon className="size-5" strokeWidth={1.75} />
            {t(item.labelKey)}
          </Link>
        );
      })}
      {more.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(PHONE_ITEM, tone(more.some(isActive)))}>
            <MoreHorizontal className="size-5" strokeWidth={1.75} />
            {t("sidebar.more")}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            {more.map((item) => (
              <DropdownMenuItem key={item.to} asChild>
                <Link to={item.to}>
                  <item.icon />
                  {t(item.labelKey)}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </nav>
  );
}
