import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLang } from "@/components/admin/LanguageProvider";
import { useStaffProfile } from "@/components/admin/StaffProfileProvider";
import { subscribeCarePackages } from "@/lib/care-packages";
import { subscribeIndividualServices } from "@/lib/individual-services";
import { catalogText } from "@/lib/service-categories";
import { fetchCatalogCategories, generateStaffSlots } from "@/lib/staff-catalog";
import { notifySlotsChanged } from "@/lib/slots/refresh";
import { addDays, isoDate, toMin } from "@/lib/slots/time";
import { errorMessage } from "@/lib/utils";
import type { Preset, ServiceLine } from "@/components/admin/slots/generator/constants";
import type { BookingMode, CarePackage, IndividualService } from "@/types/api";

interface RoutineOption {
  key: string;
  label: string;
  group: "package" | "service";
}

export type SlotForm = ReturnType<typeof useSlotForm>;

function useIndividualServices() {
  const [services, setServices] = useState<IndividualService[]>([]);
  useEffect(() => subscribeIndividualServices(setServices), []);
  return services;
}

function useCarePackages() {
  const [packages, setPackages] = useState<CarePackage[]>([]);
  useEffect(() => subscribeCarePackages(setPackages), []);
  return packages;
}

export function useActiveLines() {
  const services = useIndividualServices();
  const packages = useCarePackages();
  const [repair, setRepair] = useState(false);
  useEffect(() => {
    let cancel = false;
    fetchCatalogCategories()
      .then((body) => {
        const row = (body?.items ?? []).find((item) => item.code === "repair_inspection");
        if (!cancel) setRepair(Boolean(row?.active));
      })
      .catch(() => {
        if (!cancel) setRepair(false);
      });
    return () => {
      cancel = true;
    };
  }, []);
  return useMemo(
    () => ({
      routine: services.some((row) => row.active) || packages.some((row) => row.active),
      repair,
    }),
    [services, packages, repair],
  );
}

/** Routine packages plus the individual-service catalog. */
export function useRoutineOptions(): RoutineOption[] {
  const { lang } = useLang();
  const services = useIndividualServices();
  const packages = useCarePackages();
  return useMemo(() => {
    const packageOptions = packages
      .filter((row) => row.active)
      .map((p) => ({
        key: `pkg:${p.id}`,
        label: p.name ?? "",
        group: "package" as const,
      }));
    const serviceOptions = services
      .filter((row) => row.active)
      .map((row) => ({
        key: `svc:${row.id}`,
        label: catalogText(row.title, lang),
        group: "service" as const,
      }));
    return [...packageOptions, ...serviceOptions];
  }, [packages, services, lang]);
}
interface SlotFormValues {
  preset: Preset;
  bookingMode: BookingMode;
  weekendBookingMode: BookingMode;
  startDate: string;
  endDate: string;
  workStart: string;
  workEnd: string;
  breakEnabled: boolean;
  breakStart: string;
  breakEnd: string;
  duration: string;
  customDuration: string;
  capacity: string;
  saturday: boolean;
  sunday: boolean;
  weekendStart: string;
  weekendEnd: string;
  weekendCapacity: string;
  weekendBreakEnabled: boolean;
  weekendBreakStart: string;
  weekendBreakEnd: string;
}

const initialValues = (today: string): SlotFormValues => ({
  preset: "1w",
  bookingMode: "approval",
  weekendBookingMode: "instant",
  startDate: today,
  endDate: addDays(today, 6),
  workStart: "09:00",
  workEnd: "18:00",
  breakEnabled: false,
  breakStart: "13:00",
  breakEnd: "14:00",
  duration: "30",
  customDuration: "45",
  capacity: "2",
  saturday: true,
  sunday: false,
  weekendStart: "10:00",
  weekendEnd: "16:00",
  weekendCapacity: "1",
  weekendBreakEnabled: false,
  weekendBreakStart: "13:00",
  weekendBreakEnd: "14:00",
});
const keepIf = <T>(list: T[], test: (item: T) => boolean) =>
  list.every(test) ? list : list.filter(test);

/** All state, validation and submission logic of the slot generator. */
export function useSlotForm(onDone: () => void) {
  const today = isoDate(new Date());
  const { profile } = useStaffProfile();
  const active = useActiveLines();
  const routineOptions = useRoutineOptions();
  const [values, setValues] = useState(() => initialValues(today));
  const [lines, setLines] = useState<ServiceLine[]>([]);
  const [routineSel, setRoutineSel] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof SlotFormValues>(key: K, value: SlotFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));
  const toggleLine = (id: ServiceLine) =>
    setLines((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleRoutine = (key: string) =>
    setRoutineSel((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  // Drop selections that became unavailable. A list with nothing to drop stays the same
  // array: a new one on every pass kept the page re-rendering in a loop.
  useEffect(() => setLines((prev) => keepIf(prev, (id) => active[id])), [active]);
  useEffect(() => {
    const keys = new Set(routineOptions.map((o) => o.key));
    setRoutineSel((prev) => keepIf(prev, (k) => keys.has(k)));
  }, [routineOptions]);
  useEffect(() => {
    if (!lines.includes("routine")) setRoutineSel((prev) => keepIf(prev, () => false));
  }, [lines]);
  const applyPreset = (p: Preset) => {
    const t = isoDate(new Date());
    setValues((prev) => ({
      ...prev,
      preset: p,
      ...(p === "custom" ? {} : { startDate: t, endDate: addDays(t, p === "1w" ? 6 : 29) }),
    }));
  };
  const durationMin =
    values.duration === "custom" ? Number(values.customDuration) || 0 : Number(values.duration);
  const weekendOn = values.saturday || values.sunday;
  const error = useMemo(() => {
    const v = values;
    if (lines.length === 0) return "Ən azı bir xidmət növü seçin.";
    if (lines.includes("routine") && routineSel.length === 0)
      return "Dövri qulluq üçün ən azı bir paket və ya xidmət seçin.";
    if (v.startDate < today) return "Keçmiş tarixə slot yaratmaq mümkün deyil.";
    if (v.endDate < v.startDate) return "Bitmə tarixi başlama tarixindən əvvəl ola bilməz.";
    if (durationMin <= 0) return "Slot intervalı 0-dan böyük olmalıdır.";
    if (toMin(v.workEnd) <= toMin(v.workStart))
      return "İş bitmə saatı başlama saatından sonra olmalıdır.";
    if (weekendOn && toMin(v.weekendEnd) <= toMin(v.weekendStart))
      return "Həftəsonu bitmə saatı başlama saatından sonra olmalıdır.";
    if (v.breakEnabled && toMin(v.breakEnd) <= toMin(v.breakStart))
      return "Nahar fasiləsinin bitmə saatı başlama saatından sonra olmalıdır.";
    if (
      weekendOn &&
      v.weekendBreakEnabled &&
      toMin(v.weekendBreakEnd) <= toMin(v.weekendBreakStart)
    )
      return "Həftəsonu nahar fasiləsinin bitmə saatı başlama saatından sonra olmalıdır.";
    return null;
  }, [values, lines, routineSel.length, today, durationMin, weekendOn]);
  const submit = async () => {
    if (error || saving) {
      if (error) toast.error(error);
      return;
    }
    const v = values;
    const packageIds = routineSel
      .filter((key) => key.startsWith("pkg:"))
      .map((key) => Number(key.slice(4)));
    const individualServiceIds = routineSel
      .filter((key) => key.startsWith("svc:"))
      .map((key) => Number(key.slice(4)));
    setSaving(true);
    try {
      const res = await generateStaffSlots({
        branchId: profile?.branchId ?? undefined,
        packageIds,
        individualServiceIds,
        repairInspection: lines.includes("repair"),
        startDate: v.startDate,
        endDate: v.endDate,
        durationMin,
        saturday: v.saturday,
        sunday: v.sunday,
        weekday: {
          start: v.workStart,
          end: v.workEnd,
          capacity: Math.max(1, Number(v.capacity) || 1),
          bookingMode: v.bookingMode,
          breakStart: v.breakEnabled ? v.breakStart : null,
          breakEnd: v.breakEnabled ? v.breakEnd : null,
        },
        weekend: weekendOn
          ? {
              start: v.weekendStart,
              end: v.weekendEnd,
              capacity: Math.max(1, Number(v.weekendCapacity) || 1),
              bookingMode: v.weekendBookingMode,
              breakStart: v.weekendBreakEnabled ? v.weekendBreakStart : null,
              breakEnd: v.weekendBreakEnabled ? v.weekendBreakEnd : null,
            }
          : null,
      });
      toast.success(res?.message || "");
      notifySlotsChanged();
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  return {
    today,
    active,
    routineOptions,
    values,
    set,
    lines,
    toggleLine,
    routineSel,
    toggleRoutine,
    applyPreset,
    weekendOn,
    error,
    saving,
    submit,
  };
}
