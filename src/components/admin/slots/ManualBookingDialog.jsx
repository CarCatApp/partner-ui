import { useEffect, useState } from "react";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { slotStatus } from "@/lib/slots/store";
import { serviceLabel, SOURCE_LABELS } from "./labels";
import { maskPhone, PHONE_PATTERN } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { AlertCircle } from "lucide-react";
const SOURCES = ["app", "phone", "walkin"];
const schema = z.object({
  customer_name: z
    .string()
    .trim()
    .min(3, { message: "Ad ən azı 3 hərf olmalıdır" })
    .max(40, { message: "Ad çox uzundur" })
    .regex(/^[\p{L}\s]+$/u, { message: "Ad yalnız hərf ola bilər" }),
  phone: z.string().trim().regex(PHONE_PATTERN, { message: "Nömrə formatı: +994 XX XXX XX XX" }),
  note: z.string().trim().max(500, { message: "Qeyd çox uzundur" }).optional(),
});
/** Red error line under a field. */
function FieldError({ message }) {
  if (!message) return null;
  return (
    <p className="flex items-center gap-1 text-[12px] font-medium text-destructive">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      {message}
    </p>
  );
}
const errCls = (hasError) =>
  hasError
    ? "border-destructive text-destructive placeholder:text-destructive/50 focus-visible:ring-destructive"
    : "";
/** Strip digits and extra whitespace from the name input. */
function cleanName(input) {
  return input.replace(/\d/g, "").replace(/\s+/g, " ");
}
export function ManualBookingDialog({ slot, options = [], onOpenChange }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+994 ");
  const [source, setSource] = useState("phone");
  const [slotId, setSlotId] = useState("");
  const [plate, setPlate] = useState("");
  const [model, setModel] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({});
  useEffect(() => {
    if (slot) {
      setName("");
      setPhone("+994 ");
      setSource("phone");
      setSlotId(slot.id);
      setPlate("");
      setModel("");
      setNote("");
      setErrors({});
    }
  }, [slot]);
  const openOptions = options.filter(
    (s) => s.id === slot?.id || (s.state === "open" && s.bookings.length < s.capacity),
  );
  const target = openOptions.find((s) => s.id === slotId) ?? slot;
  function submit() {
    if (!target) return;
    const parsed = schema.safeParse({ customer_name: name, phone, note });
    if (!parsed.success) {
      const e = {};
      for (const issue of parsed.error.issues) e[String(issue.path[0])] = issue.message;
      setErrors(e);
    }
  }
  return (
    <Dialog open={Boolean(slot)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="text-[17px]">Əllə rezervasiya</DialogTitle>
          <DialogDescription>
            {slot ? `${serviceLabel(slot.service_item_id)} · ${slot.date}` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[62vh] space-y-3.5 overflow-y-auto pr-1">
          <div className="space-y-1.5">
            <Label
              htmlFor="mb-name"
              className={cn("text-[12.5px]", errors["customer_name"] && "text-destructive")}
            >
              Müştərinin adı
            </Label>
            <Input
              id="mb-name"
              value={name}
              maxLength={40}
              aria-invalid={Boolean(errors["customer_name"])}
              className={errCls(Boolean(errors["customer_name"]))}
              onChange={(e) => {
                setName(cleanName(e.target.value));
                setErrors((p) => ({ ...p, customer_name: "" }));
              }}
              placeholder="Nemət"
            />
            <FieldError message={errors["customer_name"]} />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="mb-phone"
              className={cn("text-[12.5px]", errors["phone"] && "text-destructive")}
            >
              Mobil nömrə
            </Label>
            <Input
              id="mb-phone"
              value={phone}
              aria-invalid={Boolean(errors["phone"])}
              className={errCls(Boolean(errors["phone"]))}
              onChange={(e) => {
                setPhone(maskPhone(e.target.value));
                setErrors((p) => ({ ...p, phone: "" }));
              }}
              inputMode="tel"
            />
            {errors["phone"] ? (
              <FieldError message={errors["phone"]} />
            ) : (
              <p className="text-[11.5px] text-muted-foreground">
                Nömrə formatı: +994 XX XXX XX XX
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-[12.5px]">Gəliş kanalı</Label>
              <Select value={source} onValueChange={(v) => setSource(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SOURCES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {SOURCE_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12.5px]">Slot seçimi</Label>
              <Select value={slotId} onValueChange={setSlotId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {openOptions.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.start_time} — {s.end_time}
                      {slotStatus(s) === "partial" ? " (qismən dolu)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mb-plate" className="text-[12.5px]">
              Avtomobil nömrəsi
            </Label>
            <Input
              id="mb-plate"
              value={plate}
              maxLength={20}
              onChange={(e) => setPlate(e.target.value)}
              placeholder="10-AB-123"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mb-model" className="text-[12.5px]">
              Marka və model
            </Label>
            <Input
              id="mb-model"
              value={model}
              maxLength={60}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Chevrolet Tahoe"
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="mb-note"
              className={cn("text-[12.5px]", errors["note"] && "text-destructive")}
            >
              Xidmət qeydi (istəyə bağlı)
            </Label>
            <Textarea
              id="mb-note"
              value={note}
              maxLength={500}
              rows={3}
              aria-invalid={Boolean(errors["note"])}
              className={errCls(Boolean(errors["note"]))}
              onChange={(e) => {
                setNote(e.target.value);
                setErrors((p) => ({ ...p, note: "" }));
              }}
              placeholder="Əlavə məlumat"
            />
            <FieldError message={errors["note"]} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Ləğv et
          </Button>
          <Button onClick={submit}>Rezervasiyanı təsdiqlə</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
