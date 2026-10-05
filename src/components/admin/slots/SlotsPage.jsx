import { SlotGeneratorSheet } from "./SlotGeneratorSheet";
import { SlotsBoard } from "./SlotsBoard";
export function SlotsPage() {
  return (
    <div className="w-full space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1.5">
          <h1 className="text-[22px] font-extrabold tracking-tight sm:text-[28px]">
            Onlayn rezervasiya
          </h1>
          <p className="text-[13px] text-muted-foreground">
            Xidmət üzrə slotları yaradın, tutumu idarə edin və manual rezervasiya əlavə edin.
          </p>
        </div>
        <SlotGeneratorSheet />
      </header>

      <SlotsBoard />
    </div>
  );
}
