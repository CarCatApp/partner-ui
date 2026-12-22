import { useEffect, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { useLang } from "@/components/admin/LanguageProvider";
import { PageHeader } from "@/components/admin/PageHeader";
import { useStaffProfile } from "@/components/admin/StaffProfileProvider";
import { formatDateLabel, weekdayLabel } from "@/lib/bookings/format";
import { subscribeCarePackages } from "@/lib/care-packages";
import { subscribeIndividualServices } from "@/lib/individual-services";
import { isoDate } from "@/lib/slots/time";
import {
  changeStaffSlotCapacity,
  deleteStaffCalendar,
  deleteStaffSlotsFromToday,
  setStaffSlotDayHidden,
  setStaffSlotHidden,
} from "@/lib/staff-catalog";
import { cn } from "@/lib/utils";
import { coverageOf, slotDaysByService, type CoverageTone } from "./coverage";
import { DayActions } from "./DayActions";
import { serviceLabel } from "./labels";
import { ServicePicker } from "./ServicePicker";
import { SlotGeneratorSheet } from "./SlotGeneratorSheet";
import { SlotRow } from "./SlotRow";
import { useDaySlots, useSlotChange, useSlotCoverage } from "./useSlots";
import { WeekStrip } from "./WeekStrip";
import { SlotRowsSkeleton } from "../Skeletons";
import type { SlotTarget } from "@/types/api";

const MINUTE = 60_000;
const TONE: Record<CoverageTone, string> = {
  ok: "text-muted-foreground",
  warn: "text-amber-700",
  bad: "text-destructive",
};

/** Service id in the shape the day and delete requests take. */
function targetOf(serviceId: string): SlotTarget {
  const [kind, id] = serviceId.split(":");
  if (kind === "pkg") return { packageId: Number(id) };
  if (kind === "svc") return { individualServiceId: Number(id) };
  return { repairInspection: true };
}

/** Packages first, then single services by name. */
function byKindAndName(a: string, b: string) {
  const packagesFirst = Number(b.startsWith("pkg:")) - Number(a.startsWith("pkg:"));
  return packagesFirst || serviceLabel(a).localeCompare(serviceLabel(b), "az");
}

/** Selected day. A page left open overnight moves to the new today. */
function useDay() {
  const [date, setDate] = useState(() => isoDate(new Date()));
  useEffect(() => {
    const timer = setInterval(() => {
      const today = isoDate(new Date());
      setDate((day) => (day < today ? today : day));
    }, MINUTE);
    return () => clearInterval(timer);
  }, []);
  return [date, setDate] as const;
}

/** Service names load on their own, so redraw when they arrive. */
function useServiceNames() {
  const [, redraw] = useState(0);
  useEffect(() => subscribeIndividualServices(() => redraw((n) => n + 1)), []);
  useEffect(() => subscribeCarePackages(() => redraw((n) => n + 1)), []);
}

function CoverageNote({ days }: { days?: string[] }) {
  const { t, lang } = useLang();
  const { lastDate, tone } = coverageOf(days);
  return (
    <p className={cn("flex items-center gap-2 text-sm font-medium", TONE[tone])}>
      {tone !== "ok" && <TriangleAlert className="size-4 shrink-0" />}
      {lastDate
        ? t("slots.runOut").replace("{date}", formatDateLabel(lastDate, lang))
        : t("slots.noneLeft")}
    </p>
  );
}

export function SlotsPage() {
  useServiceNames();
  const { t, lang } = useLang();
  const { profile } = useStaffProfile();
  const [date, setDate] = useDay();
  const [picked, setPicked] = useState<string | null>(null);
  const slots = useDaySlots(date);
  const coverage = useSlotCoverage();
  const { busy, change } = useSlotChange();
  const branchId = profile?.branchId;

  const loading = !slots || !coverage;
  const slotDays = slotDaysByService(coverage ?? []);
  const routineIds = Object.keys(slotDays)
    .filter((id) => id !== "repair")
    .sort(byKindAndName);
  const known = picked != null && (picked === "repair" || routineIds.includes(picked));
  const serviceId = known ? picked : (routineIds[0] ?? "repair");
  const serviceName = serviceLabel(serviceId, lang);
  const target = targetOf(serviceId);

  const daySlots = (loading ? [] : slots)
    .filter((slot) => slot.date === date && slot.serviceId === serviceId)
    .sort((a, b) => a.start.localeCompare(b.start));
  const dayClosed = daySlots.length > 0 && daySlots.every((slot) => slot.dayHidden);
  const calendarId = daySlots.find((slot) => slot.calendarId != null)?.calendarId;
  const total = (key: "booked" | "capacity") => daySlots.reduce((sum, slot) => sum + slot[key], 0);

  return (
    <div className="space-y-5">
      <PageHeader title={t("sidebar.slots")} lead={t("slots.lead")}>
        <SlotGeneratorSheet />
      </PageHeader>

      {coverage && (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <ServicePicker value={serviceId} routineIds={routineIds} onChange={setPicked} />
          <CoverageNote days={slotDays[serviceId]} />
        </div>
      )}

      <WeekStrip date={date} onDateChange={setDate} slotDays={slotDays[serviceId] ?? []} />

      <section className="glass rounded-2xl p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 pb-3 pt-1">
          <h2 className="text-xl font-bold tracking-tight">
            {weekdayLabel(date, lang)}, {formatDateLabel(date, lang)}{" "}
            {daySlots.length > 0 && (
              <span className="text-[15px] font-normal text-muted-foreground">
                {t("slots.booked")
                  .replace("{n}", String(total("booked")))
                  .replace("{total}", String(total("capacity")))}
              </span>
            )}
          </h2>
          <DayActions
            serviceName={serviceName}
            dateLabel={formatDateLabel(date, lang)}
            dayClosed={dayClosed}
            disabled={busy || daySlots.length === 0}
            canDelete={calendarId != null}
            onToggleDay={() =>
              change(() =>
                setStaffSlotDayHidden({ day: date, branchId, hidden: !dayClosed, ...target }),
              )
            }
            onDeleteDay={() =>
              change(async () => {
                if (calendarId == null) return;
                await deleteStaffCalendar(calendarId, target);
                toast.success(t("slots.deleted"));
              })
            }
            onDeleteAll={() =>
              change(async () => {
                const body = await deleteStaffSlotsFromToday(target, branchId);
                if (body?.message) toast.success(body.message);
              })
            }
          />
        </div>
        {loading ? (
          <SlotRowsSkeleton label={t("bookings.loading")} />
        ) : daySlots.length > 0 ? (
          <ul>
            {daySlots.map((slot) => (
              <SlotRow
                key={slot.id}
                slot={slot}
                onCapacity={(delta) => change(() => changeStaffSlotCapacity(slot.id, delta))}
                onToggle={(open) => change(() => setStaffSlotHidden(slot.id, !open))}
              />
            ))}
          </ul>
        ) : (
          <p className="border-t border-border px-6 py-16 text-center text-[15px] text-muted-foreground">
            {t("slots.empty")}
          </p>
        )}
      </section>
    </div>
  );
}
