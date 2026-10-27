import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Lock, LockOpen, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addDays, isoDate } from "@/lib/slots/store";
import { formatDayLabel } from "./slot-meta";
export function SlotDateBar({
  date,
  onDateChange,
  summary,
  dayClosed,
  onToggleDay,
  dayToggleDisabled,
  onDeleteDay,
  onDeleteAll,
  deleteDisabled,
  dayHasBookings,
  serviceName,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pickerMonth, setPickerMonth] = useState(() => new Date(`${date}T00:00:00`));
  useEffect(() => {
    setPickerMonth(new Date(`${date}T00:00:00`));
  }, [date]);
  const today = isoDate(new Date());
  const presets = [
    { label: "Bugün", value: today },
    { label: "Sabah", value: addDays(today, 1) },
  ];
  return (
    <div className="glass flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center overflow-hidden rounded-xl border bg-background">
          <Button
            size="icon"
            variant="ghost"
            className="h-10 w-9 rounded-none"
            aria-label="Əvvəlki gün"
            disabled={date <= today}
            onClick={() => onDateChange(addDays(date, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex h-10 min-w-[120px] items-center justify-center border-x px-3 transition-colors hover:bg-muted/50"
              >
                <span className="text-[14px] font-medium leading-tight">
                  {formatDayLabel(date)}
                </span>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={new Date(`${date}T00:00:00`)}
                onSelect={(d) => d && onDateChange(isoDate(d))}
                disabled={{ before: new Date(`${today}T00:00:00`) }}
                month={pickerMonth}
                onMonthChange={setPickerMonth}
                initialFocus
                className="pointer-events-auto p-3"
              />
            </PopoverContent>
          </Popover>
          <Button
            size="icon"
            variant="ghost"
            className="h-10 w-9 rounded-none"
            aria-label="Növbəti gün"
            onClick={() => onDateChange(addDays(date, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-muted p-1">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onDateChange(p.value)}
              className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                date === p.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <span className="text-[12.5px] text-muted-foreground">{summary}</span>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant={dayClosed ? "default" : "outline"}
          size="sm"
          onClick={onToggleDay}
          disabled={dayToggleDisabled}
        >
          {dayClosed ? (
            <LockOpen className="mr-1.5 h-3.5 w-3.5" />
          ) : (
            <Lock className="mr-1.5 h-3.5 w-3.5" />
          )}
          {dayClosed ? "Günü aç" : "Günlük tam bağla"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="border-red-600/40 text-red-600 hover:bg-red-600/10 hover:text-red-600"
          onClick={() => setConfirmDelete(true)}
          disabled={deleteDisabled}
        >
          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
          Sil
        </Button>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{serviceName} slotları silinsin?</AlertDialogTitle>
            <AlertDialogDescription>
              «Yalnız bu gün» {formatDayLabel(date)} tarixində «{serviceName}» vaxt intervallarını
              silir. «Bütün günlər» bu gün və bundan sonrakı bütün günlərdə həmin xidmətin vaxt
              intervallarını silir. Digər xidmətlərə toxunulmur. Bu əməliyyat geri qaytarılmır.
            </AlertDialogDescription>
            {dayHasBookings ? (
              <p className="rounded-xl border border-red-600/30 bg-red-600/10 px-3 py-2 text-[13px] text-red-700 dark:text-red-400">
                Bu xidmətin həmin gündə rezervasiyası var. «Yalnız bu gün» seçilərsə, gözləyən və
                təsdiqlənmiş rezervasiyalar avtomatik rədd ediləcək, müştərilərə «Xidmət təqvimi
                silindi» bildirişi göndəriləcək.
              </p>
            ) : null}
            <p className="rounded-xl border border-red-600/30 bg-red-600/10 px-3 py-2 text-[13px] text-red-700 dark:text-red-400">
              «Bütün günlər» seçilərsə, bu xidmətin bugünkü və sonrakı günlərdəki gözləyən və
              təsdiqlənmiş rezervasiyaları da eyni qayda ilə rədd edilir.
            </p>
          </AlertDialogHeader>
          <div className="flex flex-col gap-2">
            <AlertDialogAction
              className="w-full border border-red-600/40 bg-background text-red-600 shadow-none hover:bg-red-600/10 hover:text-red-600 dark:border-red-400/40 dark:text-red-400 dark:hover:text-red-300"
              onClick={onDeleteDay}
            >
              Yalnız bu gün
            </AlertDialogAction>
            <AlertDialogAction
              className="w-full bg-red-600 text-white shadow-none hover:bg-red-700"
              onClick={onDeleteAll}
            >
              Bütün günlər
            </AlertDialogAction>
            <AlertDialogCancel className="mt-0 w-full">Ləğv et</AlertDialogCancel>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
