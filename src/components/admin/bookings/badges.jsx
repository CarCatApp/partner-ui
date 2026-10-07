import React, { useState } from "react";
import { Check, Copy, Hash } from "lucide-react";
import { slotCode } from "@/lib/slots/store";
import { BrandLogo } from "../BrandLogo";
/** Deterministic reservation code badge. */
export function ResCode({ booking }) {
  return (
    <button
      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-foreground/15 bg-foreground/[0.06] px-1.5 h-6 font-mono text-[11px] font-semibold tracking-wider hover:border-primary/40 hover:text-primary transition-colors"
      aria-label={slotCode(booking.id)}
    >
      <Hash className="h-2.5 w-2.5" />
      {slotCode(booking.id)}
    </button>
  );
}
export function PlateBadge({ value }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-foreground/[0.06] border border-border font-mono text-[12px] font-semibold tracking-wider text-foreground">
      {value}
    </span>
  );
}
export function VinBadge({ value, className = "" }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md bg-foreground/[0.06] border border-foreground/15 font-mono text-[11.5px] font-semibold tracking-wider text-foreground ${className}`}
    >
      <span className="truncate">{value}</span>
    </span>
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
