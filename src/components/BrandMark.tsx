import carcatLogo from "@/assets/carcat-logo.png";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
  textClassName?: string;
}

/** CarCat logo with the panel name. */
export function BrandMark({ className, textClassName }: BrandMarkProps) {
  return (
    <span className={cn("flex items-center gap-1.5 text-lg font-bold tracking-tight", className)}>
      <img src={carcatLogo} alt="" className="size-11 shrink-0" />
      <span className={textClassName}>
        CarCat <span className="font-medium text-muted-foreground">Partner</span>
      </span>
    </span>
  );
}
