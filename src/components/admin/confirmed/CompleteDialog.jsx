import { Plus } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { customerLabel } from "@/lib/customer-label";
import { useLang } from "../LanguageProvider";
import { ServiceCard } from "./ServiceCard";
import { inputClass } from "./fields";
import { serviceLabel } from "./service-catalog";
import { useCompleteForm } from "./useCompleteForm";
export function CompleteDialog({ booking, onClose, onDone }) {
  const { t, lang } = useLang();
  const form = useCompleteForm(booking);
  const az = lang === "az";
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-card text-card-foreground">
        <DialogHeader>
          <DialogTitle className="text-[18px]">{t("comp.title")}</DialogTitle>
          <div className="text-[13px] text-muted-foreground">
            {customerLabel(booking.customerName, booking.phone)} <span className="mx-1.5">·</span> {booking.brand} {booking.model}
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {form.services.map((svc, i) => (
            <ServiceCard
              key={i}
              svc={svc}
              index={i}
              total={form.services.length}
              lang={lang}
              t={t}
              onChange={(patch) => form.update(i, patch)}
              onRemove={() => form.removeAt(i)}
            />
          ))}

          <div className="rounded-2xl border border-dashed border-border bg-background/40 p-4">
            <div className="text-[12.5px] font-medium mb-2">
              {az ? "Yeni xidmət əlavə et" : "Add new service"}
            </div>
            <div className="flex gap-2">
              <select
                value={form.pickName}
                onChange={(e) => form.setPickName(e.target.value)}
                className={`${inputClass} flex-1`}
              >
                <option value="">{az ? "Xidmət seçin…" : "Select service…"}</option>
                {form.available.map((n) => (
                  <option key={n} value={n}>
                    {serviceLabel(n, lang)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={form.addService}
                disabled={!form.pickName}
                className="h-11 px-4 inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground text-[13px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
              >
                <Plus className="h-4 w-4" />
                {az ? "Əlavə et" : "Add"}
              </button>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 pt-2">
          <button
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-border text-[13px] font-medium hover:bg-accent transition-colors"
          >
            {t("act.cancel")}
          </button>
          <button
            disabled={!form.canSubmit}
            onClick={() => {
              toast.success(t("comp.cta"));
              onDone();
              onClose();
            }}
            className="h-10 px-5 rounded-lg bg-primary text-primary-foreground text-[13px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
          >
            {t("comp.cta")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
