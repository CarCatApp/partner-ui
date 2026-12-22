import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useLang } from "@/components/admin/LanguageProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  BookingModeSection,
  DateRangeSection,
  HoursSection,
  ServiceTypeSection,
  WeekendSection,
} from "./generator/sections";
import { useSlotForm } from "./generator/useSlotForm";
export function SlotGeneratorSheet({ onCreated }: { onCreated?: () => void }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const form = useSlotForm(() => {
    setOpen(false);
    onCreated?.();
  });
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="lg">
          <Plus />
          {t("slots.add")}
        </Button>
      </SheetTrigger>

      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-[520px]"
      >
        <SheetHeader className="border-b border-border px-5 py-4 text-left">
          <SheetTitle className="text-[18px] font-bold tracking-tight">Slot yaratma</SheetTitle>
          <SheetDescription className="text-[12.5px]">
            Xidmət növü, tarix aralığı, iş saatları və həftəsonu qaydalarını təyin edin.
          </SheetDescription>
        </SheetHeader>

        <TooltipProvider delayDuration={150}>
          <div className="flex-1 space-y-6 px-5 py-5">
            <ServiceTypeSection form={form} />
            <Separator />
            <BookingModeSection form={form} />
            <Separator />
            <DateRangeSection form={form} />
            <Separator />
            <HoursSection form={form} />
            <Separator />
            <WeekendSection form={form} />
          </div>
        </TooltipProvider>

        <div className="sticky bottom-0 space-y-2 border-t border-border bg-card px-5 py-4">
          {form.error && <p className="text-[12px] font-medium text-destructive">{form.error}</p>}
          <Button
            className="w-full"
            size="lg"
            onClick={form.submit}
            disabled={!!form.error || form.saving}
          >
            Slotları Yarat
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
