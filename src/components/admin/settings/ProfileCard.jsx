import { useLang } from "../LanguageProvider";
import { useStaffProfile } from "../StaffProfileProvider";

export function ProfileCard() {
  const { t } = useLang();
  const { profile } = useStaffProfile();
  const rows = [
    [t("settings.field.name"), profile?.name || "—"],
    [t("settings.field.email"), profile?.contactEmail || "—"],
    [t("settings.field.tz"), "Asia / Baku (UTC+4)"],
  ];
  return (
    <div className="glass rounded-2xl p-6">
      <div className="mb-5">
        <h1 className="text-[14.5px] font-semibold tracking-tight text-foreground">
          {t("settings.profile.title")}
        </h1>
        <p className="mt-0.5 text-[12px] text-muted-foreground">{t("settings.profile.desc")}</p>
      </div>
      <div className="space-y-3">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 border-t border-border py-3 first:border-t-0 first:pt-0"
          >
            <div className="text-[12.5px] text-muted-foreground">{label}</div>
            <div className="text-[13px] font-medium text-foreground">{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
