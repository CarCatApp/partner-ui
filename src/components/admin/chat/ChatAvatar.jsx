import { useEffect, useState } from "react";
import { fetchAuthedBlob } from "@/lib/staff-catalog";
import { cn } from "@/lib/utils";

const PASTELS = [
  "bg-rose-200",
  "bg-orange-200",
  "bg-amber-200",
  "bg-lime-200",
  "bg-emerald-200",
  "bg-teal-200",
  "bg-sky-200",
  "bg-indigo-200",
  "bg-violet-200",
  "bg-pink-200",
];

function pastelClass(key) {
  const text = String(key || "");
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return PASTELS[hash % PASTELS.length];
}

export function monogram(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/** Photo when the customer has one. Otherwise a stable pastel monogram. */
export function ChatAvatar({ userId, name, size = 40, className, online = false }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (userId == null) return undefined;
    let alive = true;
    let objectUrl = null;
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

  const box = { width: size, height: size };
  return (
    <span className="relative inline-flex shrink-0">
      {url ? (
        <img src={url} alt="" style={box} className={cn("rounded-full object-cover", className)} />
      ) : (
        <span
          role="img"
          aria-label={name || ""}
          style={box}
          className={cn(
            "inline-grid place-items-center rounded-full font-semibold text-neutral-950",
            size >= 40 ? "text-[13px]" : "text-[11px]",
            pastelClass(userId ?? name),
            className,
          )}
        >
          {monogram(name)}
        </span>
      )}
      {online ? (
        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
      ) : null}
    </span>
  );
}
