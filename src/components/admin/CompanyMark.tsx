import { Building2 } from "lucide-react";
import { useStaffProfile } from "./StaffProfileProvider";

/** Branch photo, then the partner logo, then a building icon. Never a company logo. */
export function CompanyMark() {
  const { branchPhotoUrl, partnerPhotoUrl } = useStaffProfile();
  const src = branchPhotoUrl || partnerPhotoUrl;
  if (src) {
    return <img src={src} alt="" className="size-10 shrink-0 rounded-lg object-contain" />;
  }
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-background text-muted-foreground">
      <Building2 className="size-5" />
    </span>
  );
}
