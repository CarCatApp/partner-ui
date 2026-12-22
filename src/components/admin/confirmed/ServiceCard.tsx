import { Info, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { uiText } from "@/lib/service-categories";
import { Field, MileageInput, PresetBtn, emptyTone, inputClass } from "./fields";
import { ProductPicker } from "./ProductPicker";
import {
  MILEAGE_PRESETS,
  MONTH_PRESETS,
  addMonths,
  lineFinal,
  lineGross,
  num,
  serviceFinal,
} from "./service-catalog";
import { PERIODIC_KINDS } from "./useCompleteForm";
import type { CompletionCard, GoodsById, Tx } from "@/components/admin/confirmed/service-catalog";
import type { Lang } from "@/types/common";

const errorRing = "border-destructive focus:border-destructive focus:ring-destructive/15";
const frozenBox =
  "w-full h-11 rounded-xl bg-muted border border-border px-3.5 text-[13px] text-foreground/80 cursor-default tabular-nums";

interface KindBadgesProps {
  card: CompletionCard;
  tx: Tx;
}

/** Dövri / Birdəfəlik badge (AC11) + where the card came from. */
function KindBadges({ card, tx }: KindBadgesProps) {
  const periodic = PERIODIC_KINDS.has(card.kind);
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
          periodic ? "bg-primary/10 text-primary" : "bg-amber-500/15 text-amber-700"
        }`}
      >
        {periodic
          ? tx("Dövri", "Periodic", "Периодическая")
          : tx("Birdəfəlik", "One-off", "Разовая")}
      </span>
      {card.kind === "package" && (
        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {tx("Paket", "Package", "Пакет")}
          {card.groupTitle ? ` · ${card.groupTitle}` : ""}
        </span>
      )}
      {card.kind === "inspection" && (
        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {tx("Təmir / yoxlanış", "Repair / inspection", "Ремонт / осмотр")}
        </span>
      )}
    </span>
  );
}

interface PriceRowProps {
  card: CompletionCard;
  goodsById: GoodsById;
  tx: Tx;
  errors: string[];
  onChange: (patch: Partial<CompletionCard>) => void;
}

/**
 * Package lines: price fields are locked. Hovering shows the "not-allowed" cursor and the info
 * icon explains why (the package price already covers this service).
 */
function PriceRow({ card, goodsById, tx, errors, onChange }: PriceRowProps) {
  if (card.priceIncluded || card.kind === "package") return null;
  const locked = card.priceIncluded;
  const gross = num(card.price);
  /** Editing the final amount recalculates the discount percentage. */
  const onFinalChange = (v: string) => {
    const f = parseFloat(v);
    let discount = card.discount;
    if (v === "") discount = "";
    else if (gross > 0 && !Number.isNaN(f)) {
      const pct = Math.min(Math.max(((gross - f) / gross) * 100, 0), 100);
      discount = String(Math.round(pct * 100) / 100);
    }
    onChange({ finalOverride: v, discount });
  };
  const box = `${inputClass} tabular-nums disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground`;
  const lockMsg = tx(
    "Bu xidmət paket qiymətinə daxildir — ayrıca qiymət, endirim və ya məhsul ödənişi yazılmır.",
    "This service is included in the package price — no separate price, discount or product charge.",
    "Эта услуга входит в стоимость пакета — отдельная цена, скидка и оплата товара не вносятся.",
  );
  const range =
    card.priceMin != null
      ? card.priceMax != null && num(card.priceMax) !== num(card.priceMin)
        ? `${num(card.priceMin)}–${num(card.priceMax)} ₼`
        : `${num(card.priceMin)} ₼`
      : null;
  return (
    <div className={locked ? "cursor-not-allowed" : ""} title={locked ? lockMsg : undefined}>
      {locked && (
        <TooltipProvider delayDuration={100}>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1 text-[12px] font-medium text-muted-foreground">
                <Info className="h-3.5 w-3.5" />
                {tx(
                  "Paket qiymətinə daxildir",
                  "Included in the package price",
                  "Входит в стоимость пакета",
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs text-[12px]">{lockMsg}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
      <div
        className={`grid grid-cols-1 sm:grid-cols-3 gap-4 ${locked ? "pointer-events-none" : ""}`}
      >
        <Field
          label={tx("Xidmət qiyməti (₼)", "Service price (₼)", "Цена услуги (₼)")}
          required={!locked}
          invalid={errors.includes("price")}
        >
          <input
            type="number"
            inputMode="decimal"
            min={0}
            disabled={locked}
            placeholder={range ?? "0.00"}
            value={locked ? "" : card.price}
            onChange={(e) => onChange({ price: e.target.value, finalOverride: "" })}
            className={`${box} ${emptyTone(!locked && card.price === "", errors.includes("price"))} ${errors.includes("price") ? errorRing : ""}`}
          />
          {!locked && errors.includes("price") && (
            <div className="mt-1 text-[12px] font-medium text-destructive">
              {tx("Qiymət mütləqdir.", "Price is required.", "Цена обязательна.")}
            </div>
          )}
        </Field>
        <Field label={tx("Endirim (%)", "Discount (%)", "Скидка (%)")}>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            disabled={locked}
            placeholder="0"
            value={locked ? "" : card.discount}
            onChange={(e) => onChange({ discount: e.target.value, finalOverride: "" })}
            className={`${box} ${errors.includes("discount") ? errorRing : ""}`}
          />
        </Field>
        <Field label={tx("Yekun məbləğ (₼)", "Final amount (₼)", "Итоговая сумма (₼)")}>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            disabled={locked}
            placeholder="0.00"
            value={
              locked
                ? ""
                : card.finalOverride !== ""
                  ? card.finalOverride
                  : serviceFinal(card).toFixed(2)
            }
            onChange={(e) => onFinalChange(e.target.value)}
            className={`${box} font-semibold ${errors.includes("finalOverride") ? errorRing : ""}`}
          />
        </Field>
      </div>
      {!locked && lineGross(card, goodsById) > 0 && (
        <div className="mt-1.5 text-[11.5px] text-muted-foreground tabular-nums">
          {tx("Xidmət + məhsul yekunu", "Service + product total", "Итого услуга + товар")}:{" "}
          {lineFinal(card, goodsById).toFixed(2)} ₼
          {range ? ` · ${tx("şöbə qiyməti", "branch price", "цена филиала")} ${range}` : ""}
        </div>
      )}
    </div>
  );
}

interface ServiceCardProps {
  card: CompletionCard;
  index: number;
  visitDate: string;
  visitMileage: string;
  goodsById: GoodsById;
  lang: Lang;
  errors: string[];
  onChange: (patch: Partial<CompletionCard>) => void;
  onRemove: () => void;
  embedded?: boolean;
}

export function ServiceCard({
  card,
  index,
  visitDate,
  visitMileage,
  goodsById,
  lang,
  errors,
  onChange,
  onRemove,
  embedded = false,
}: ServiceCardProps) {
  const tx = (az: string, en: string, ru: string) => uiText(lang, az, en, ru);
  const periodic = PERIODIC_KINDS.has(card.kind);
  const typedTitle = card.kind === "one_time" || card.kind === "inspection";
  const doneDate = visitDate;
  const doneKm = visitMileage;
  const dateOpen = card.nextDateOpen !== false;
  const mileageOpen = card.nextMileageOpen !== false;
  const dateRequired = periodic && dateOpen && !card.nextDateOff;
  const mileageRequired = periodic && mileageOpen && !card.nextMileageOff;
  return (
    <div
      className={
        embedded
          ? "space-y-5 border-t border-border pt-4"
          : "rounded-2xl border border-border bg-muted/30 p-5 space-y-5"
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="text-[14px] font-semibold">
            {card.added
              ? tx("Əlavə xidmət", "Added service", "Добавленная услуга")
              : tx("Rezerv olunmuş xidmət", "Booked service", "Забронированная услуга")}
            <span className="ml-2 text-muted-foreground font-normal">#{index + 1}</span>
          </div>
          <KindBadges card={card} tx={tx} />
        </div>
        {!embedded && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={tx("Xidməti sil", "Remove service", "Удалить услугу")}
            title={tx("Xidməti sil", "Remove service", "Удалить услугу")}
            className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <Field
        label={
          typedTitle
            ? tx("Xidmət / işin adı", "Service / work name", "Название услуги / работы")
            : tx("Xidmət adı", "Service name", "Название услуги")
        }
        required={typedTitle}
        invalid={errors.includes("title")}
      >
        {typedTitle ? (
          <>
            <input
              type="text"
              value={card.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder={tx(
                "məs: Dəmir qapının dəyişdirilməsi",
                "e.g. Door panel replacement",
                "напр.: Замена двери",
              )}
              className={`${inputClass} ${emptyTone(!card.title.trim(), errors.includes("title"))} ${errors.includes("title") ? errorRing : ""}`}
            />
            {errors.includes("title") && (
              <div className="mt-1 text-[12px] font-medium text-destructive">
                {tx("Ad boş qala bilməz.", "Name is required.", "Название обязательно.")}
              </div>
            )}
          </>
        ) : (
          <input
            readOnly
            value={card.title}
            className="w-full h-11 rounded-xl bg-muted border border-border px-3.5 text-[13px] text-foreground/80 cursor-default"
          />
        )}
      </Field>

      <ProductPicker card={card} lang={lang} errors={errors} onChange={onChange} />

      <PriceRow card={card} goodsById={goodsById} tx={tx} errors={errors} onChange={onChange} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label={tx("Dəyişmə / görülmə tarixi", "Done on", "Дата выполнения")}>
          <input type="date" readOnly disabled value={doneDate || ""} className={frozenBox} />
        </Field>
        <Field label={tx("Cari yürüş (km)", "Current mileage (km)", "Текущий пробег (км)")}>
          <input
            readOnly
            disabled
            value={doneKm || ""}
            className={frozenBox}
            placeholder={tx("Yuxarıdakı yürüş", "Visit mileage above", "Пробег визита выше")}
          />
        </Field>

        {periodic && (
          <div
            data-invalid={errors.includes("nextDate") ? "true" : undefined}
            className={!dateOpen || card.nextDateOff ? "opacity-50" : ""}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="text-[12.5px] font-medium">
                {tx("Növbəti dəyişmə tarixi", "Next change date", "Дата следующей замены")}
                {dateRequired && <span className="text-destructive"> *</span>}
              </div>
              {dateOpen && (
                <Switch
                  checked={!card.nextDateOff}
                  onCheckedChange={(on) =>
                    onChange({ nextDateOff: !on, nextDate: on ? card.nextDate : "" })
                  }
                  className="scale-90"
                />
              )}
            </div>
            <input
              type="date"
              disabled={!dateOpen || card.nextDateOff}
              value={card.nextDate}
              onChange={(e) => onChange({ nextDate: e.target.value })}
              className={`${inputClass} disabled:cursor-not-allowed disabled:bg-muted ${emptyTone(
                dateRequired && !card.nextDate,
                errors.includes("nextDate"),
              )} ${errors.includes("nextDate") ? errorRing : ""}`}
            />
            {errors.includes("nextDate") && (
              <div className="mt-1 text-[12px] font-medium text-destructive">
                {tx("Tarix daxil edin.", "Enter the date.", "Укажите дату.")}
              </div>
            )}
            {dateOpen && (
              <div className="grid grid-cols-4 gap-2 mt-2">
                {MONTH_PRESETS.map((m) => (
                  <PresetBtn
                    key={m}
                    disabled={card.nextDateOff}
                    onClick={() => onChange({ nextDate: addMonths(doneDate, m) })}
                  >
                    +{m}
                    <br />
                    <span className="text-[10px] font-normal text-muted-foreground">
                      {tx("ay", "months", "мес.")}
                    </span>
                  </PresetBtn>
                ))}
              </div>
            )}
          </div>
        )}

        {periodic && (
          <div
            data-invalid={errors.includes("nextMileage") ? "true" : undefined}
            className={!mileageOpen || card.nextMileageOff ? "opacity-50" : ""}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="text-[12.5px] font-medium">
                {tx(
                  "Növbəti dəyişmə yürüşü (km)",
                  "Next change mileage (km)",
                  "Пробег следующей замены (км)",
                )}
                {mileageRequired && <span className="text-destructive"> *</span>}
              </div>
              {mileageOpen && (
                <Switch
                  checked={!card.nextMileageOff}
                  onCheckedChange={(on) =>
                    onChange({ nextMileageOff: !on, nextMileage: on ? card.nextMileage : "" })
                  }
                  className="scale-90"
                />
              )}
            </div>
            <MileageInput
              value={card.nextMileage}
              onChange={(v) => onChange({ nextMileage: v })}
              placeholder="50000"
              disabled={!mileageOpen || card.nextMileageOff}
              empty={mileageRequired && card.nextMileage === ""}
              pulse={errors.includes("nextMileage")}
            />
            {errors.includes("nextMileage") && (
              <div className="mt-1 text-[12px] font-medium text-destructive">
                {tx("Yürüş daxil edin.", "Enter the mileage.", "Укажите пробег.")}
              </div>
            )}
            {mileageOpen && (
              <div className="grid grid-cols-4 gap-2 mt-2">
                {MILEAGE_PRESETS.map((km) => (
                  <PresetBtn
                    key={km}
                    disabled={card.nextMileageOff}
                    onClick={() => {
                      const base = card.nextMileage === "" ? num(doneKm) : num(card.nextMileage);
                      onChange({ nextMileage: String(Math.round(base + km)) });
                    }}
                  >
                    +{km.toLocaleString("en-US").replace(/,/g, " ")}
                    <br />
                    <span className="text-[10px] font-normal text-muted-foreground">km</span>
                  </PresetBtn>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
