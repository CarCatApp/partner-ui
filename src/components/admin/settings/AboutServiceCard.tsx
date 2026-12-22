import { useEffect, useRef, useState } from "react";
import { Building2, ImagePlus, Info, Instagram, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang } from "../LanguageProvider";
import { useStaffProfile } from "../StaffProfileProvider";
import { errorMessage } from "@/lib/utils";
import type { ChangeEvent } from "react";

const acceptImages = "image/jpeg,image/png,image/webp,image/gif";

interface BranchImageFieldProps {
  url: string | null;
  canUpload: boolean;
  addLabel: string;
  changeLabel: string;
  info: string;
  onUpload: (file: File) => Promise<void>;
}

function BranchImageField({
  url,
  canUpload,
  addLabel,
  changeLabel,
  info,
  onUpload,
}: BranchImageFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      await onUpload(file);
    } catch (err) {
      toast.error(errorMessage(err) || "Upload failed");
    }
  };

  if (!url && !canUpload) return null;

  return (
    <div className="mt-5">
      {url ? (
        <div className="inline-block h-44 max-w-full overflow-hidden rounded-lg border border-border bg-white">
          <img src={url} alt="" className="h-full w-auto max-w-full object-contain" />
        </div>
      ) : null}
      {canUpload ? (
        url ? (
          <div className="mt-3">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fileRef.current?.click()}
            >
              <ImagePlus className="h-4 w-4" />
              {changeLabel}
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-28 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-input text-sm font-medium hover:bg-accent"
          >
            <ImagePlus className="h-4 w-4" />
            {addLabel}
          </button>
        )
      ) : null}
      {canUpload ? (
        <>
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <Info className="h-3.5 w-3.5 shrink-0" />
            {info}
          </p>
          <input
            ref={fileRef}
            type="file"
            accept={acceptImages}
            className="hidden"
            onChange={onFile}
          />
        </>
      ) : null}
    </div>
  );
}

export function AboutServiceCard() {
  const { t } = useLang();
  const { profile, branchPhotoUrl, branchBadgeUrl, saveBranch, uploadBranch, uploadBadge } =
    useStaffProfile();
  const [name, setName] = useState("");
  const [instagram, setInstagram] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setName(profile?.name || "");
    setInstagram(profile?.instagram || "");
    setEmail(profile?.contactEmail || "");
  }, [profile?.name, profile?.instagram, profile?.contactEmail]);

  const dirty =
    (profile?.name || "") !== name.trim() ||
    (profile?.instagram || "") !== instagram.trim() ||
    (profile?.contactEmail || "") !== email.trim();

  const saveAll = async () => {
    setBusy(true);
    try {
      await saveBranch({
        name: name.trim(),
        instagram: instagram.trim(),
        contactEmail: email.trim(),
      });
    } catch (err) {
      toast.error(errorMessage(err) || "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const photoInfo = t("settings.about.photoInfo");
  const canUpload = Boolean(profile?.canUploadBranchPhoto);

  return (
    <div className="glass rounded-2xl p-6">
      <div className="mb-5">
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          {t("settings.about.title")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("settings.about.desc")}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[180px] flex-1 space-y-1.5">
          <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <Building2 className="h-3.5 w-3.5" /> {t("settings.field.name")}
          </span>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="min-w-[180px] flex-1 space-y-1.5">
          <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <Instagram className="h-3.5 w-3.5" /> Instagram
          </span>
          <Input
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            placeholder="@servis"
          />
        </label>
        <label className="min-w-[180px] flex-1 space-y-1.5">
          <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <Mail className="h-3.5 w-3.5" /> {t("settings.field.email")}
          </span>
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="servis@mail.com"
          />
        </label>
        <Button type="button" disabled={!dirty || busy} onClick={saveAll}>
          {t("settings.about.save")}
        </Button>
      </div>

      <BranchImageField
        url={branchPhotoUrl}
        canUpload={canUpload}
        addLabel={t("settings.about.addPhoto")}
        changeLabel={t("settings.about.changePhoto")}
        info={photoInfo}
        onUpload={uploadBranch}
      />
      <BranchImageField
        url={branchBadgeUrl}
        canUpload={canUpload}
        addLabel={t("settings.about.addBadge")}
        changeLabel={t("settings.about.changeBadge")}
        info={photoInfo}
        onUpload={uploadBadge}
      />
    </div>
  );
}
