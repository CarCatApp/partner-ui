import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useLang } from "../LanguageProvider";
import { useStaffProfile } from "../StaffProfileProvider";

const inputCls =
  "h-9 w-full rounded-xl border border-border bg-background px-3 text-[13px] text-foreground outline-none [color-scheme:light] focus:border-primary/40 focus:ring-2 focus:ring-primary/20 dark:[color-scheme:dark] [.red_&]:[color-scheme:dark]";

function splitRange(raw) {
  if (!raw || !raw.includes("-")) return { start: "", end: "" };
  const [start, end] = raw.split("-");
  return { start: (start || "").slice(0, 5), end: (end || "").slice(0, 5) };
}

function sameRange(left, right) {
  return left.start === right.start && left.end === right.end;
}

function HoursRow({ label, start, end, onStart, onEnd, startLabel, endLabel }) {
  return (
    <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(88px,140px)_1fr_1fr]">
      <div className="pb-2 text-[12.5px] font-medium text-foreground">{label}</div>
      <label className="space-y-1.5">
        <span className="text-[12px] text-muted-foreground">{startLabel}</span>
        <input
          type="time"
          className={inputCls}
          value={start}
          onChange={(event) => onStart(event.target.value.slice(0, 5))}
        />
      </label>
      <label className="space-y-1.5">
        <span className="text-[12px] text-muted-foreground">{endLabel}</span>
        <input
          type="time"
          className={inputCls}
          value={end}
          onChange={(event) => onEnd(event.target.value.slice(0, 5))}
        />
      </label>
    </div>
  );
}

export function ProfileCard() {
  const { t } = useLang();
  const { profile, saveWorkingHours } = useStaffProfile();
  const savedWeekday = splitRange(profile?.workingHoursWeekday);
  const savedSaturday = splitRange(profile?.workingHoursSaturday);
  const savedSunday = splitRange(profile?.workingHoursSunday);
  const [weekday, setWeekday] = useState(savedWeekday);
  const [saturday, setSaturday] = useState(savedSaturday);
  const [sunday, setSunday] = useState(savedSunday);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setWeekday(splitRange(profile?.workingHoursWeekday));
    setSaturday(splitRange(profile?.workingHoursSaturday));
    setSunday(splitRange(profile?.workingHoursSunday));
  }, [profile?.workingHoursWeekday, profile?.workingHoursSaturday, profile?.workingHoursSunday]);

  const dirty =
    !sameRange(weekday, savedWeekday) ||
    !sameRange(saturday, savedSaturday) ||
    !sameRange(sunday, savedSunday);

  const saveHours = async () => {
    setBusy(true);
    try {
      await saveWorkingHours({
        weekdayStart: weekday.start,
        weekdayEnd: weekday.end,
        saturdayStart: saturday.start,
        saturdayEnd: saturday.end,
        sundayStart: sunday.start,
        sundayEnd: sunday.end,
      });
    } catch (err) {
      toast.error(err.message || "Save failed");
    } finally {
      setBusy(false);
    }
  };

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

      <div className="mt-2 border-t border-border pt-4">
        <h2 className="text-[13.5px] font-semibold tracking-tight text-foreground">
          {t("settings.hours.title")}
        </h2>
        <div className="mt-4 space-y-3">
          <HoursRow
            label={t("settings.hours.weekday")}
            start={weekday.start}
            end={weekday.end}
            onStart={(start) => setWeekday((prev) => ({ ...prev, start }))}
            onEnd={(end) => setWeekday((prev) => ({ ...prev, end }))}
            startLabel={t("settings.hours.start")}
            endLabel={t("settings.hours.end")}
          />
          <HoursRow
            label={t("settings.hours.saturday")}
            start={saturday.start}
            end={saturday.end}
            onStart={(start) => setSaturday((prev) => ({ ...prev, start }))}
            onEnd={(end) => setSaturday((prev) => ({ ...prev, end }))}
            startLabel={t("settings.hours.start")}
            endLabel={t("settings.hours.end")}
          />
          <HoursRow
            label={t("settings.hours.sunday")}
            start={sunday.start}
            end={sunday.end}
            onStart={(start) => setSunday((prev) => ({ ...prev, start }))}
            onEnd={(end) => setSunday((prev) => ({ ...prev, end }))}
            startLabel={t("settings.hours.start")}
            endLabel={t("settings.hours.end")}
          />
        </div>
        <Button type="button" size="sm" className="mt-4 h-9" disabled={!dirty || busy} onClick={saveHours}>
          {t("settings.hours.save")}
        </Button>
      </div>
    </div>
  );
}
