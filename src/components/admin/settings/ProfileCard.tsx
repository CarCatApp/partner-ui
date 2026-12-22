import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, errorMessage } from "@/lib/utils";
import { useLang } from "../LanguageProvider";
import { useStaffProfile } from "../StaffProfileProvider";

/** Working hours as hh:mm, empty when closed. */
interface TimeRange {
  start: string;
  end: string;
}

const inputCls =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-[15px] outline-none focus-visible:border-primary";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

// Backend returns "09:00 — 18:00" (em dash); storage form is "09:00-18:00".
function splitRange(raw: string | undefined): TimeRange {
  const match = raw?.match(/(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})/);
  if (!match) return { start: "", end: "" };
  return { start: match[1].padStart(5, "0"), end: match[2].padStart(5, "0") };
}

const ITEM_H = 36;
const WHEEL_ROWS = 5;

// Mouse-wheel column with scroll-snap; the centered row is the selected value.
interface WheelColumnProps {
  label: string;
  items: string[];
  value: string;
  onPick: (value: string) => void;
}

function WheelColumn({ label, items, value, onPick }: WheelColumnProps) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const index = Math.max(0, items.indexOf(value));
    if (ref.current) ref.current.scrollTop = index * ITEM_H;
    // Only on mount: later scrolls come from the user.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onScroll = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const index = Math.min(items.length - 1, Math.max(0, Math.round(el.scrollTop / ITEM_H)));
      if (items[index] !== value) onPick(items[index]);
    }, 90);
  };

  const pad = ((WHEEL_ROWS - 1) / 2) * ITEM_H;
  return (
    <div className="flex flex-1 flex-col items-center">
      <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">{label}</div>
      <div
        ref={ref}
        onScroll={onScroll}
        className="relative w-full snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          height: ITEM_H * WHEEL_ROWS,
          paddingTop: pad,
          paddingBottom: pad,
          maskImage: "linear-gradient(to bottom, transparent, #000 35%, #000 65%, transparent)",
        }}
      >
        {items.map((item, i) => (
          <button
            key={item}
            type="button"
            onClick={() => ref.current?.scrollTo({ top: i * ITEM_H, behavior: "smooth" })}
            className={cn(
              "flex w-full snap-center items-center justify-center tabular-nums transition-all",
              item === value
                ? "text-[17px] font-semibold text-foreground"
                : "text-[14px] text-muted-foreground hover:text-foreground",
            )}
            style={{ height: ITEM_H }}
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}

interface TimeInput24Props {
  value: string;
  onChange: (value: string) => void;
}

function TimeInput24({ value, onChange }: TimeInput24Props) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [hour = "", minute = ""] = value ? value.split(":") : [];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            inputCls,
            "flex items-center gap-2 text-left tabular-nums",
            open && "border-primary",
          )}
        >
          <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className={value ? "font-medium" : "text-muted-foreground"}>
            {value || "--:--"}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-52 p-3">
        <div className="relative flex items-end gap-1">
          <div
            className="pointer-events-none absolute inset-x-0 rounded-lg bg-muted"
            style={{ bottom: ((WHEEL_ROWS - 1) / 2) * ITEM_H, height: ITEM_H }}
          />
          <div className="relative flex flex-1 items-end gap-1">
            <WheelColumn
              label={t("settings.hours.hour")}
              items={HOURS}
              value={hour}
              onPick={(h) => onChange(`${h}:${minute || "00"}`)}
            />
            <div
              className="flex items-center text-[17px] font-semibold text-foreground"
              style={{ height: ITEM_H, marginBottom: ((WHEEL_ROWS - 1) / 2) * ITEM_H }}
            >
              :
            </div>
            <WheelColumn
              label={t("settings.hours.minute")}
              items={MINUTES}
              value={minute}
              onPick={(m) => onChange(`${hour || "00"}:${m}`)}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function sameRange(left: TimeRange, right: TimeRange) {
  return left.start === right.start && left.end === right.end;
}

interface HoursRowProps {
  label: string;
  start: string;
  end: string;
  onStart: (value: string) => void;
  onEnd: (value: string) => void;
  startLabel: string;
  endLabel: string;
}

function HoursRow({ label, start, end, onStart, onEnd, startLabel, endLabel }: HoursRowProps) {
  return (
    <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(88px,140px)_1fr_1fr]">
      <div className="text-[15px] sm:pb-3 font-medium text-foreground">{label}</div>
      <label className="space-y-1.5">
        <span className="text-[13px] text-muted-foreground">{startLabel}</span>
        <TimeInput24 value={start} onChange={onStart} />
      </label>
      <label className="space-y-1.5">
        <span className="text-[13px] text-muted-foreground">{endLabel}</span>
        <TimeInput24 value={end} onChange={onEnd} />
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
      toast.error(errorMessage(err) || "Save failed");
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
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          {t("settings.profile.title")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("settings.profile.desc")}</p>
      </div>
      <div className="space-y-3">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 border-t border-border py-3 first:border-t-0 first:pt-0"
          >
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="text-[15px] font-medium text-foreground">{value}</div>
          </div>
        ))}
      </div>

      <div className="mt-2 border-t border-border pt-4">
        <h3 className="text-base font-bold text-foreground">{t("settings.hours.title")}</h3>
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
        <Button type="button" className="mt-5" disabled={!dirty || busy} onClick={saveHours}>
          {t("settings.hours.save")}
        </Button>
      </div>
    </div>
  );
}
