import { useEffect, useState } from "react";
import { Car } from "lucide-react";
import { getBrandFallbackUrl, getBrandLogoUrl } from "@/lib/brand-logos";
export function BrandLogo({ brand, className = "h-8 w-8", imgClassName = "h-5 w-5" }) {
  const primary = getBrandLogoUrl(brand);
  const fallback = getBrandFallbackUrl(brand);
  const [step, setStep] = useState(0);
  useEffect(() => {
    setStep(0);
  }, [primary, fallback]);
  const src = step === 0 ? (primary ?? fallback) : step === 1 ? fallback : null;
  return (
    <span
      className={`shrink-0 rounded-md border border-border bg-background inline-flex items-center justify-center overflow-hidden ${className}`}
      title={brand}
    >
      {src ? (
        <img
          src={src}
          alt={`${brand} logo`}
          loading="lazy"
          className={`${imgClassName} object-contain`}
          onError={() => setStep((s) => s + 1)}
        />
      ) : brand ? (
        <span className="font-bold text-[13px] text-foreground">
          {brand.charAt(0).toUpperCase()}
        </span>
      ) : (
        <Car className="h-4 w-4 text-muted-foreground" />
      )}
    </span>
  );
}
