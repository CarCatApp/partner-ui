import { useEffect, useState } from "react";
import { Camera } from "lucide-react";
import { useStaffProfile } from "./StaffProfileProvider";

/** Branch photo, then the partner logo, then a camera icon. Never a company logo. */
export function CompanyMark({ className = "h-16 w-auto max-w-[240px]" }) {
  const { profile, branchPhotoUrl, partnerPhotoUrl, logoReady } = useStaffProfile();
  const src = branchPhotoUrl || partnerPhotoUrl;
  const [showFallback, setShowFallback] = useState(false);
  useEffect(() => {
    if (!logoReady || src) {
      setShowFallback(false);
      return undefined;
    }
    const timer = setTimeout(() => setShowFallback(true), 700);
    return () => clearTimeout(timer);
  }, [logoReady, src]);
  if (!logoReady || (!src && !showFallback)) {
    return <span className="inline-block h-16 w-16 shrink-0" aria-hidden />;
  }
  if (!src) {
    return (
      <span
        className="grid h-16 w-16 shrink-0 place-items-center rounded-md border border-border bg-muted text-muted-foreground"
        aria-hidden
      >
        <Camera className="h-6 w-6" />
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={profile?.name || ""}
      className={`${className} object-contain select-none`}
      draggable={false}
    />
  );
}
