import { useEffect, useState } from "react";
import { Car } from "lucide-react";
import { fetchAuthedBlob } from "@/lib/staff-catalog";

const logos = new Map<number, Promise<string | null>>();

function loadBrandLogo(brandId: number) {
  let logo = logos.get(brandId);
  if (!logo) {
    logo = fetchAuthedBlob(`/api/v1/photo/for/brand/get/${brandId}`);
    logos.set(brandId, logo);
  }
  return logo;
}

interface BrandLogoProps {
  brandId?: number;
  brand: string;
  className?: string;
  imgClassName?: string;
}

/** Logo uploaded for this brandId. Missing logo stays an empty car mark. */
export function BrandLogo({
  brandId,
  brand,
  className = "h-8 w-8",
  imgClassName = "h-5 w-5",
}: BrandLogoProps) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (brandId == null) {
      setSrc(null);
      return undefined;
    }
    let alive = true;
    loadBrandLogo(brandId).then((url) => {
      if (alive) setSrc(url);
    });
    return () => {
      alive = false;
    };
  }, [brandId]);
  return (
    <span
      className={`shrink-0 rounded-md border border-border bg-muted inline-flex items-center justify-center overflow-hidden text-muted-foreground ${className}`}
      title={brand || ""}
    >
      {src ? (
        <img
          src={src}
          alt={brand ? `${brand} logo` : ""}
          loading="lazy"
          className={`${imgClassName} object-contain`}
        />
      ) : (
        <Car className="h-4 w-4" />
      )}
    </span>
  );
}
