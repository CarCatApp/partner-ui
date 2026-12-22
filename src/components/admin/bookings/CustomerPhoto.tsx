import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { fetchAuthedBlob } from "@/lib/staff-catalog";
import { cn } from "@/lib/utils";

interface CustomerPhotoProps {
  userId?: number | null;
  name: string;
  className?: string;
  size?: number;
}

/** Customer profile photo. Missing photo shows a default person icon. */
export function CustomerPhoto({ userId, name, className, size }: CustomerPhotoProps) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (userId == null) return undefined;
    let alive = true;
    let objectUrl: string | null = null;
    fetchAuthedBlob(`/api/v1/photo/for/customer/get/${userId}`).then((next) => {
      if (!alive) {
        if (next) URL.revokeObjectURL(next);
        return;
      }
      objectUrl = next;
      setUrl(next);
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [userId]);
  const box = size ? { width: size, height: size } : undefined;
  if (!url) {
    return (
      <span
        role="img"
        aria-label={name || ""}
        style={box}
        className={cn(
          "inline-flex items-center justify-center bg-muted text-muted-foreground",
          className,
        )}
      >
        <UserRound className="h-1/2 w-1/2" aria-hidden />
      </span>
    );
  }
  return (
    <img src={url} alt={name || ""} width={size} height={size} style={box} className={className} />
  );
}
