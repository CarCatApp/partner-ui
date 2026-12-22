import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLang } from "@/components/admin/LanguageProvider";
import { serviceLabel } from "./labels";

interface ServicePickerProps {
  value: string;
  routineIds: string[];
  onChange: (serviceId: string) => void;
}

/** Routine-care services that have slots, and the repair line. */
export function ServicePicker({ value, routineIds, onChange }: ServicePickerProps) {
  const { t, lang } = useLang();
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={t("slots.service")}
        className="h-14 w-full border-0 text-base font-semibold sm:w-auto sm:min-w-80"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="font-normal text-muted-foreground">{t("slots.service")}</span>
          <span className="truncate">
            <SelectValue />
          </span>
        </div>
      </SelectTrigger>
      <SelectContent>
        {routineIds.length > 0 && (
          <SelectGroup>
            <SelectLabel className="px-3 text-muted-foreground">{t("slots.routine")}</SelectLabel>
            {routineIds.map((id) => (
              <SelectItem key={id} value={id}>
                {serviceLabel(id, lang)}
              </SelectItem>
            ))}
            <SelectSeparator />
          </SelectGroup>
        )}
        <SelectItem value="repair">{serviceLabel("repair", lang)}</SelectItem>
      </SelectContent>
    </Select>
  );
}
