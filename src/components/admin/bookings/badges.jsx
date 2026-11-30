import React, { useState } from "react";
import { Check, Copy, Hash } from "lucide-react";
import { bookingNumber } from "@/lib/booking-number";
import { cn } from "@/lib/utils";
import { BrandLogo } from "../BrandLogo";
/** Deterministic reservation code badge. */
export function ResCode({ booking, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-foreground/15 bg-foreground/[0.06] px-1.5 h-6 font-mono text-[11px] font-semibold tracking-wider text-foreground hover:border-primary/40 hover:text-primary transition-colors"
      aria-label={bookingNumber(booking)}
    >
      <Hash className="h-2.5 w-2.5" />
      {bookingNumber(booking)}
    </button>
  );
}
export function PlateBadge({ value, className = "" }) {
  return (
    <span
      title={value}
      className={cn(
        "inline-flex min-w-0 items-center overflow-hidden rounded-md border border-border bg-foreground/[0.06] px-2 py-0.5 font-mono text-[12px] font-semibold tracking-wider text-foreground",
        className,
      )}
    >
      <span className="min-w-0 truncate">{value}</span>
    </span>
  );
}
export function VinBadge({ value, className = "", onClick, ...rest }) {
  const cls = cn(
    "inline-flex min-w-0 items-center overflow-hidden rounded-md border border-foreground/15 bg-foreground/[0.06] px-2 py-0.5 font-mono text-[11.5px] font-semibold tracking-wider text-foreground",
    onClick &&
      "cursor-pointer transition-colors hover:border-primary/50 hover:bg-foreground/10 hover:text-primary",
    className,
  );
  const label = <span className="min-w-0 truncate">{value}</span>;
  if (!onClick) return <span className={cls}>{label}</span>;
  return (
    <button type="button" onClick={onClick} className={cls} {...rest}>
      {label}
    </button>
  );
}
export function BrandBadge({ brand, brandId }) {
  return <BrandLogo brandId={brandId} brand={brand} className="h-10 w-10" imgClassName="h-7 w-7" />;
}
export function CopyBtn({ value }) {
  const [copied, setCopied] = useState(false);
  const onClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <button
      onClick={onClick}
      aria-label="copy"
      className="shrink-0 h-6 w-6 inline-flex items-center justify-center rounded-md border border-border bg-background/60 text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
    >
      {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}
