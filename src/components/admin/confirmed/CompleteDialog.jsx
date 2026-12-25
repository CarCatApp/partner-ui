import { useEffect, useState } from "react";
import { Loader2, Package, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { customerLabel } from "@/lib/customer-label";
import { uiText } from "@/lib/service-categories";
import { useLang } from "../LanguageProvider";
import { ServiceCard } from "./ServiceCard";
import { Field, MileageInput, emptyTone, inputClass } from "./fields";
import { money, num } from "./service-catalog";
import { PERIODIC_KINDS, useCompleteForm } from "./useCompleteForm";
import { CompleteFormSkeleton } from "../Skeletons";

function SectionTitle({ children, count }) {
  return (
    <div className="flex items-center gap-2 pt-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
      <span className="rounded-full bg-muted px-1.5 text-[11px] font-medium normal-case">
        {count}
      </span>
    </div>
  );
}

function SummaryRow({ label, value, strong, accent }) {
  return (
    <div
      className={`flex items-center justify-between ${strong ? "text-[15px] font-bold" : "text-[13px]"}`}
    >
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span className={`tabular-nums ${accent ? "text-emerald-600 font-semibold" : ""}`}>
        {value}
      </span>
    </div>
  );
}

/**
 * "Xidməti tamamla": the operator records what was done for a confirmed booking.
 * Cards come from GET …/completion-draft (periodic package lines, booked individual services, repair text);
 * the submit writes them to the car's digital history and marks the booking completed.
 */
export function CompleteDialog({ booking, onClose, onDone }) {
  const { t, lang } = useLang();
  const tx = (az, en, ru) => uiText(lang, az, en, ru);
  const form = useCompleteForm(booking, lang);
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [scrollToken, setScrollToken] = useState(0);

  useEffect(() => {
    if (scrollToken === 0) return;
    document
      .querySelector("[data-invalid='true']")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [scrollToken]);

  const submit = async () => {
    setSubmitting(true);
    const ok = await onDone(form.toRequest());
    setSubmitting(false);
    if (ok !== false) {
      toast.success(tx("Xidmət tamamlandı", "Service completed", "Услуга завершена"));
      onClose();
    }
  };

  const onComplete = () => {
    form.setShowErrors(true);
    if (!form.valid) {
      toast.error(
        tx(
          "Qırmızı sahələri düzəldin.",
          "Fix the highlighted fields.",
          "Исправьте выделенные поля.",
        ),
      );
      setScrollToken((n) => n + 1);
      return;
    }
    // AC18: heç bir xidmət qeyd edilməyibsə təsdiq soruşulur.
    if (form.cards.length === 0) {
      setConfirmEmpty(true);
      return;
    }
    submit();
  };

  const packageCards = form.cards.filter((c) => c.kind === "package");
  const periodicCards = form.cards.filter((c) => c.kind === "individual");
  const repairCards = form.cards.filter((c) => !PERIODIC_KINDS.has(c.kind));
  const draft = form.draft;

  const renderCard = (card, embedded = false) => (
    <ServiceCard
      key={card.uid}
      card={card}
      index={form.cards.indexOf(card)}
      visitDate={form.date}
      minDate={form.appointmentDay}
      visitMileage={form.mileage}
      mileageUnit={form.mileageUnit}
      goods={draft?.goods ?? []}
      goodsById={form.goodsById}
      lang={lang}
      errors={form.showErrors ? form.cardErrors(card) : []}
      onChange={(patch) => form.update(card.uid, patch)}
      onRemove={() => form.removeCard(card.uid)}
      embedded={embedded}
    />
  );

  return (
    <Dialog open onOpenChange={(o) => !o && !submitting && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-card text-card-foreground">
        <DialogHeader>
          <DialogTitle className="text-[18px]">{t("comp.title")}</DialogTitle>
          <div className="text-[13px] text-muted-foreground">
            {customerLabel(booking.customerName, booking.phone)} <span className="mx-1.5">·</span>{" "}
            {booking.brand} {booking.model}
          </div>
        </DialogHeader>

        {form.status === "loading" && (
          <CompleteFormSkeleton label={tx("Yüklənir…", "Loading…", "Загрузка…")} />
        )}

        {form.status === "error" && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-[13px] font-medium text-destructive">
            {form.error || tx("Məlumat yüklənmədi.", "Could not load.", "Не удалось загрузить.")}
          </div>
        )}

        {form.status === "ready" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-border p-4">
              <Field
                label={tx("Ziyarət tarixi", "Visit date", "Дата визита")}
                required
                invalid={form.showErrors && (form.dateMissing || form.dateBeforeAppointment)}
              >
                <input
                  type="date"
                  min={form.appointmentDay || undefined}
                  value={form.date}
                  onChange={(e) => form.setDate(e.target.value)}
                  className={`${inputClass} ${emptyTone(form.dateMissing, form.showErrors && (form.dateMissing || form.dateBeforeAppointment))}`}
                />
                {form.showErrors && form.dateBeforeAppointment && (
                  <div className="mt-1 text-[12px] font-medium text-destructive">
                    {tx(
                      "Növbə günündən əvvəlki tarix seçilə bilməz.",
                      "A date before the booking day cannot be selected.",
                      "Нельзя выбрать дату раньше дня записи.",
                    )}
                  </div>
                )}
              </Field>
              <Field
                label={tx(
                  "Avtomobilin gəldiyi andakı yürüş",
                  "Mileage on arrival",
                  "Пробег при поступлении",
                )}
                required
                invalid={form.showErrors && form.mileageMissing}
              >
                <div className="mb-2 flex gap-2">
                  {["km", "mi"].map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => form.setMileageUnit(unit)}
                      className={`h-8 rounded-lg border px-3 text-[12px] font-semibold ${
                        form.mileageUnit === unit
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border bg-background text-muted-foreground"
                      }`}
                    >
                      {unit}
                    </button>
                  ))}
                </div>
                <MileageInput
                  value={form.mileage}
                  onChange={form.setMileage}
                  placeholder="42580"
                  unit={form.mileageUnit}
                  empty={form.mileageMissing}
                  pulse={form.showErrors && form.mileageMissing}
                />
                {form.showErrors && form.mileageMissing && (
                  <div className="mt-1 text-[12px] font-medium text-destructive">
                    {tx("Yürüş daxil edin.", "Enter the mileage.", "Укажите пробег.")}
                  </div>
                )}
              </Field>
            </div>

            {(form.pkg || packageCards.length > 0) && (
              <div className="rounded-2xl border border-border bg-muted/30 p-4 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-[15px] font-semibold">
                      <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 truncate">
                        {tx("Paket", "Package", "Пакет")}: {form.pkg?.name}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-[16px] font-bold tabular-nums">
                      {money(num(form.pkg?.price))}
                    </div>
                    {form.pkg && (
                      <button
                        type="button"
                        onClick={form.removePackage}
                        aria-label={tx("Paketi sil", "Remove package", "Удалить пакет")}
                        title={tx("Paketi sil", "Remove package", "Удалить пакет")}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                {packageCards.length > 0 && (
                  <div>{packageCards.map((card) => renderCard(card, true))}</div>
                )}
              </div>
            )}

            {(periodicCards.length > 0 || (!form.pkg && packageCards.length === 0)) && (
              <>
                <SectionTitle count={periodicCards.length}>
                  {tx("Dövri qulluq", "Periodic maintenance", "Периодическое обслуживание")}
                </SectionTitle>
                {periodicCards.length === 0 && (
                  <div className="text-[12.5px] text-muted-foreground">
                    {tx(
                      "Dövri xidmət yoxdur.",
                      "No periodic services.",
                      "Нет периодических услуг.",
                    )}
                  </div>
                )}
                {periodicCards.map((card) => renderCard(card))}
              </>
            )}

            <SectionTitle count={repairCards.length}>
              {tx("Təmir və Diaqnostika", "Repair & diagnostics", "Ремонт и диагностика")}
            </SectionTitle>
            {draft?.inspectionNote && (
              <div className="rounded-xl bg-muted/60 px-3.5 py-2.5 text-[12.5px] text-muted-foreground">
                <span className="font-medium text-foreground">
                  {tx("Müştərinin qeydi", "Customer's note", "Заметка клиента")}:
                </span>{" "}
                {draft.inspectionNote}
              </div>
            )}
            {repairCards.map((card) => renderCard(card))}

            <div className="rounded-2xl border border-dashed border-border bg-background/40 p-4 space-y-3">
              <div className="text-[12.5px] font-medium">
                {tx("Yeni xidmət əlavə et", "Add new service", "Добавить услугу")}
              </div>
              <div className="inline-flex rounded-xl border border-border p-1">
                {[
                  ["periodic", tx("Dövri", "Periodic", "Периодическая")],
                  ["package", tx("Paket", "Package", "Пакет")],
                  ["oneTime", tx("Birdəfəlik", "One-off", "Разовая")],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      form.setAddKind(key);
                      form.setPickId("");
                    }}
                    className={`h-8 rounded-lg px-4 text-[12.5px] font-semibold transition-colors ${
                      form.addKind === key
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                {form.addKind === "periodic" ? (
                  <select
                    value={form.pickId}
                    onChange={(e) => form.setPickId(e.target.value)}
                    className={`${inputClass} flex-1`}
                  >
                    <option value="">
                      {form.available.length === 0
                        ? tx(
                            "Şöbədə aktiv fərdi xidmət yoxdur",
                            "No active individual services",
                            "Нет активных услуг",
                          )
                        : tx("Xidmət seçin…", "Select service…", "Выберите услугу…")}
                    </option>
                    {form.available.map((item) => (
                      <option key={item.individualServiceId} value={item.individualServiceId}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                ) : form.addKind === "package" ? (
                  <select
                    value={form.pickId}
                    onChange={(e) => form.setPickId(e.target.value)}
                    className={`${inputClass} flex-1`}
                  >
                    <option value="">
                      {form.packagesLoading
                        ? tx("Yüklənir…", "Loading…", "Загрузка…")
                        : form.packageOptions.length === 0
                          ? tx(
                              "Şöbədə aktiv paket yoxdur",
                              "No active packages",
                              "Нет активных пакетов",
                            )
                          : tx("Paket seçin…", "Select package…", "Выберите пакет…")}
                    </option>
                    {form.packageOptions.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                        {item.price != null ? ` — ${money(num(item.price))}` : ""}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex-1 self-center text-[12.5px] text-muted-foreground">
                    {tx(
                      "Məhsulun / işin adı, məbləğ və endirim əl ilə daxil edilir.",
                      "Enter the product / work name, amount and discount manually.",
                      "Название, сумма и скидка вводятся вручную.",
                    )}
                  </div>
                )}
                <button
                  type="button"
                  onClick={form.addService}
                  disabled={
                    (form.addKind === "periodic" || form.addKind === "package") && !form.pickId
                  }
                  className="h-11 px-4 inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground text-[13px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
                >
                  <Plus className="h-4 w-4" />
                  {tx("Əlavə et", "Add", "Добавить")}
                </button>
              </div>
              {form.addKind === "package" && form.pkg && (
                <div className="text-[12px] text-muted-foreground">
                  {tx(
                    "Seçilən paket hazırkı paketin yerinə keçir.",
                    "The selected package replaces the current one.",
                    "Выбранный пакет заменит текущий.",
                  )}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border p-4 space-y-2">
              <SummaryRow
                label={tx("Ara cəm", "Subtotal", "Подытог")}
                value={money(form.sums.subtotal)}
              />
              {form.sums.lineDiscount > 0 && (
                <SummaryRow
                  label={tx("Xidmət endirimləri", "Line discounts", "Скидки по услугам")}
                  value={`−${money(form.sums.lineDiscount)}`}
                  accent
                />
              )}
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="text-muted-foreground">
                  {tx("Ümumi endirim (%)", "Overall discount (%)", "Общая скидка (%)")}
                </span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  inputMode="decimal"
                  placeholder="0"
                  value={form.discountPercent}
                  onChange={(e) => form.setDiscountPercent(e.target.value)}
                  className={`h-9 w-24 rounded-xl bg-background border px-3 text-right text-[13px] tabular-nums outline-none focus:ring-2 focus:ring-primary/15 ${
                    form.discountInvalid
                      ? "border-destructive"
                      : "border-border focus:border-primary/60"
                  }`}
                />
              </div>
              {form.sums.discount > 0 && (
                <SummaryRow
                  label={tx("Endirim", "Discount", "Скидка")}
                  value={`−${money(form.sums.discount)}`}
                  accent
                />
              )}
              <div className="border-t border-border pt-2">
                <SummaryRow
                  label={tx("Yekun", "Total", "Итого")}
                  value={money(form.sums.total)}
                  strong
                />
              </div>
            </div>

            <div>
              <div className="text-[12.5px] font-medium mb-1.5">
                {tx("Qeyd", "Notes", "Заметки")}{" "}
                <span className="text-muted-foreground font-normal">
                  {tx(
                    "(istəyə bağlı, bütün ziyarət)",
                    "(optional, whole visit)",
                    "(необязательно, весь визит)",
                  )}
                </span>
              </div>
              <textarea
                value={form.notes}
                onChange={(e) => form.setNotes(e.target.value)}
                rows={3}
                placeholder={tx(
                  "Bu ziyarət haqqında ümumi qeyd…",
                  "General note about this visit…",
                  "Общая заметка о визите…",
                )}
                className="w-full rounded-xl border border-border bg-background p-3.5 text-[13px] text-foreground outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 resize-none"
              />
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 pt-2">
          <button
            onClick={onClose}
            disabled={submitting}
            className="h-10 px-4 rounded-lg border border-border text-[13px] font-medium hover:bg-accent transition-colors disabled:opacity-50"
          >
            {t("act.cancel")}
          </button>
          <button
            disabled={form.status !== "ready" || submitting}
            onClick={onComplete}
            className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground text-[13px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("comp.cta")}
          </button>
        </DialogFooter>
      </DialogContent>

      <AlertDialog open={confirmEmpty} onOpenChange={setConfirmEmpty}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {tx("Heç bir xidmət qeyd edilməyib", "No services recorded", "Услуги не указаны")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {tx(
                "Heç bir xidmət qeyd edilməyib. Yenə də tamamlansın?",
                "No services were recorded. Complete anyway?",
                "Ни одна услуга не указана. Всё равно завершить?",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("act.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmEmpty(false);
                submit();
              }}
            >
              {tx("Bəli, tamamla", "Yes, complete", "Да, завершить")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
