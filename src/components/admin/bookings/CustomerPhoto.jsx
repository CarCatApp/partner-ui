import { useEffect, useState } from "react";
import { fetchAuthedBlob } from "@/lib/staff-catalog";

function initialsOf(name) {
  return (name || "")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function fallbackAvatar(initials) {
  const text = initials || "—";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#e5e7eb"/><text x="50%" y="54%" text-anchor="middle" font-size="28" font-family="sans-serif" fill="#111827">${text}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Customer profile photo. Missing photo keeps the initials. */
export function CustomerPhoto({ userId, name, className, size }) {
  const initials = initialsOf(name);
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
  return (
    <img
      src={url || fallbackAvatar(initials)}
      alt={name || ""}
      width={size}
      height={size}
      style={size ? { width: size, height: size } : undefined}
      className={className}
    />
  );
}
