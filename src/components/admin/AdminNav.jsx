import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, Clock, MoreHorizontal, SlidersHorizontal, Star, Wrench } from "lucide-react";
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

const ITEMS = [
  { to: "/dashboard", labelKey: "sidebar.dashboard", icon: CalendarDays, head: true },
  { to: "/slots", labelKey: "sidebar.slots", icon: Clock },
  { to: "/catalog", labelKey: "sidebar.catalog", icon: Wrench },
  { to: "/feedback", labelKey: "sidebar.feedback", icon: Star, head: true },
  { to: "/settings", labelKey: "sidebar.settings", icon: SlidersHorizontal },
];
/** The phone bar has room for three pages and "More". */
const PHONE_LIMIT = 3;

function useNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return {
    items: isHeadAdmin() ? ITEMS.filter((item) => item.head) : ITEMS,
    isActive: (item) => pathname.replace(/\/$/, "").endsWith(item.to),
  };
}

export function SideNav() {
  const { t } = useLang();
  const { items, isActive } = useNav();
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-6 bg-sidebar px-4 py-4 lg:flex">
      <Link to="/dashboard" className="px-1">
        <BrandMark />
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
                "flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors hover:bg-accent",
                active ? "bg-accent font-semibold" : "font-medium",
              )}
            >
              <item.icon className="size-5" strokeWidth={1.75} />
              {t(item.labelKey)}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

const PHONE_ITEM =
  "flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[12px] font-medium";
const tone = (active) => (active ? "text-foreground font-semibold" : "text-muted-foreground");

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
