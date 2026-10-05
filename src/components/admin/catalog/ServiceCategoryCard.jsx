import { ChevronRight } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function ServiceCategoryCard({
  title,
  description,
  active,
  openable,
  iconSrc,
  Icon,
  chip,
  cardBg,
  ring,
  statusOn,
  statusOff,
  openLabel,
  onOpen,
  onToggle,
}) {
  const handleActivate = () => (openable ? onOpen() : onToggle(!active));
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleActivate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleActivate();
        }
      }}
      className={cn(
        "group relative flex h-full min-h-[172px] w-full cursor-pointer items-stretch gap-4 rounded-2xl border bg-gradient-to-br p-6 text-left shadow-sm transition-all duration-200 ease-out",
        "hover:-translate-y-1 hover:shadow-md hover:ring-1",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        ring,
        !openable && active
          ? cn("border-transparent ring-1", cardBg)
          : "border-border bg-card hover:bg-accent/30",
      )}
    >
      <span
        className={cn(
          "flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-sm",
          chip,
        )}
      >
        {iconSrc ? (
          <img src={iconSrc} alt="" className="size-7 object-contain" />
        ) : (
          <Icon className="size-7" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold tracking-[-0.01em]">{title}</span>
        <span className="mt-1.5 block text-[13px] leading-relaxed text-muted-foreground">
          {description}
        </span>
        {!openable && (
          <span
            className={cn(
              "mt-3 inline-flex rounded-full px-3 py-1 text-[12px] font-semibold",
              active
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                : "bg-muted text-muted-foreground",
            )}
          >
            {active ? statusOn : statusOff}
          </span>
        )}
      </span>

      {openable ? (
        <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-muted-foreground transition-colors group-hover:text-foreground">
          {openLabel}
          <ChevronRight className="size-5 transition-transform group-hover:translate-x-1" />
        </span>
      ) : (
        <span
          className="shrink-0 self-start"
          role="presentation"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <Switch
            checked={active}
            onCheckedChange={onToggle}
            aria-label={`${title} ${statusOn}`}
          />
        </span>
      )}
    </div>
  );
}
