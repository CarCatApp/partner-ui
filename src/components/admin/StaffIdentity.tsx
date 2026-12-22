import { useEffect, useRef, useState } from "react";
import { Camera, User } from "lucide-react";
import { toast } from "sonner";
import { useLang } from "./LanguageProvider";
import { useStaffProfile } from "./StaffProfileProvider";
import { errorMessage } from "@/lib/utils";
import type { ChangeEvent } from "react";

export function StaffNameFields() {
  const { t } = useLang();
  const { profile, saveStaffName } = useStaffProfile();
  const [name, setName] = useState(profile?.staffName || "");
  const [surname, setSurname] = useState(profile?.staffSurname || "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setName(profile?.staffName || "");
    setSurname(profile?.staffSurname || "");
  }, [profile?.staffName, profile?.staffSurname]);

  const dirty =
    (profile?.staffName || "") !== name.trim() || (profile?.staffSurname || "") !== surname.trim();
  if (!dirty && !name && !surname) return null;

  const save = async () => {
    setBusy(true);
    try {
      await saveStaffName({ name: name.trim(), surname: surname.trim() });
    } catch (err) {
      toast.error(errorMessage(err) || "Save failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t("settings.staff.name")}
        className="h-8 rounded-lg border border-border bg-background px-2 text-[12px] text-foreground"
      />
      <input
        value={surname}
        onChange={(e) => setSurname(e.target.value)}
        placeholder={t("settings.staff.surname")}
        className="h-8 rounded-lg border border-border bg-background px-2 text-[12px] text-foreground"
      />
      {dirty ? (
        <button
          type="button"
          disabled={busy}
          onClick={save}
          className="col-span-2 h-8 rounded-lg bg-foreground text-[12px] text-background"
        >
          {t("settings.about.save")}
        </button>
      ) : null}
    </div>
  );
}

interface StaffIdentityProps {
  size?: number;
  showRole?: boolean;
  showName?: boolean;
  interactive?: boolean;
}

export function StaffIdentity({
  size = 36,
  showRole = true,
  showName = true,
  interactive = true,
}: StaffIdentityProps) {
  const { t } = useLang();
  const { profile, staffPhotoUrl, uploadStaff } = useStaffProfile();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const name = [profile?.staffName, profile?.staffSurname].filter(Boolean).join(" ");
  const photo = staffPhotoUrl ? (
    <img
      src={staffPhotoUrl}
      alt=""
      width={size}
      height={size}
      className="rounded-full border border-border object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className="flex items-center justify-center rounded-full border border-border bg-muted text-foreground"
      style={{ width: size, height: size }}
    >
      <User className="h-4 w-4" />
    </span>
  );

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      await uploadStaff(file);
    } catch (err) {
      toast.error(errorMessage(err) || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-w-0 items-center gap-3">
      {interactive ? (
        <button
          type="button"
          disabled={busy}
          onClick={(event) => {
            event.stopPropagation();
            fileRef.current?.click();
          }}
          className="relative shrink-0"
          aria-label={t("settings.staff.photo")}
        >
          {photo}
          <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-border bg-background text-foreground">
            <Camera className="h-2.5 w-2.5" />
          </span>
        </button>
      ) : (
        <span className="relative shrink-0">{photo}</span>
      )}
      {interactive ? (
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
      ) : null}
      {showName ? (
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium text-foreground">{name || "—"}</div>
          {showRole ? (
            <div className="truncate text-[11px] text-muted-foreground">{t("sidebar.role")}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
