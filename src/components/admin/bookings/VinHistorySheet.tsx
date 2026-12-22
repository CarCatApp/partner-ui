import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { appHref } from "@/config";
import { openInNewTab } from "@/lib/auth";
import { formatDateLabel } from "@/lib/bookings/format";
import { fetchStaffCarHistory } from "@/lib/staff-catalog";
import { cn, errorMessage } from "@/lib/utils";
import { useLang } from "../LanguageProvider";
import { PlateBadge } from "./BookingBadges";
import { CopyButton } from "./CopyButton";
import { VisitsSkeleton } from "../Skeletons";
import type { Booking } from "@/lib/bookings/booking";
import type { CarHistory, Money, Visit } from "@/types/api";
import type { Lang, Translate } from "@/types/common";

function dateLabel(iso: string | undefined, lang: Lang) {
  if (!iso) return "—";
  return formatDateLabel(String(iso).slice(0, 10), lang);
}

function kmLabel(value: number | null | undefined) {
  if (value == null) return "—";
  return `${value} km`;
}

function moneyLabel(money: Money | null | undefined) {
  if (money == null || money.amount == null) return "";
  const amount = Number(money.amount);
  const text = Number.isFinite(amount) ? amount.toFixed(2) : String(money.amount);
  return `${text} ${money.currency || "AZN"}`;
}

function nextOf(visit: Visit) {
  return (visit.services || []).find(
    (line) => line.nextServiceDate || line.nextServiceMileage != null,
  );
}

function vinHistoryHref(
  vin: string,
  carId: number | string | null | undefined,
  branchId: number | string | null | undefined,
) {
  const query = new URLSearchParams();
  if (vin) query.set("vin", vin);
  if (carId != null && carId !== "") query.set("carId", String(carId));
  if (branchId != null && branchId !== "") query.set("branchId", String(branchId));
  const qs = query.toString();
  return appHref(qs ? `/vin-history?${qs}` : "/vin-history");
}

interface HistoryFieldsProps {
  visit: Visit;
  lang: Lang;
  t: Translate;
}

function HistoryFields({ visit, lang, t }: HistoryFieldsProps) {
  const next = nextOf(visit) || {};
  const rows = [
    [t("vehicle.col.last"), dateLabel(visit.date, lang)],
    [t("vehicle.col.next"), dateLabel(next.nextServiceDate, lang)],
    [t("vin.history.mileage"), kmLabel(visit.mileage)],
    [t("vin.history.nextMileage"), kmLabel(next.nextServiceMileage)],
  ];
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-2">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <div className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
            {label}
          </div>
          <div className="text-[13px] font-semibold tabular-nums text-foreground">{value}</div>
        </div>
      ))}
    </div>
  );
}

interface VisitCardProps {
  visit: Visit;
  lang: Lang;
  t: Translate;
}

function VisitCard({ visit, lang, t }: VisitCardProps) {
  const services = visit.services || [];
  const parts = (visit.parts || []).map((part) => part.name).filter(Boolean);
  const total = moneyLabel(visit.amount) || moneyLabel(visit.cost);
  return (
    <article className="rounded-xl border border-border bg-card p-3 text-card-foreground">
      <HistoryFields visit={visit} lang={lang} t={t} />
      {visit.packageName ? (
        <div className="mt-3 text-[13px] font-medium text-foreground">{visit.packageName}</div>
      ) : null}
      {services.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {services.map((line, index) => (
            <li
              key={`${line.serviceCode || ""}-${line.serviceName || ""}-${index}`}
              className="flex items-start justify-between gap-3 text-[13px]"
            >
              <span className="min-w-0 text-foreground">
                {line.serviceName || line.serviceCode || line.universalServiceId || "—"}
              </span>
              {moneyLabel(line.finalAmount) || moneyLabel(line.cost) ? (
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {moneyLabel(line.finalAmount) || moneyLabel(line.cost)}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {parts.length > 0 && (
        <p className="mt-2 text-[12.5px] text-foreground">
          <span className="text-muted-foreground">{t("vin.history.parts")}: </span>
          {parts.join(", ")}
        </p>
      )}
      {visit.inspectionNote ? (
        <p className="mt-2 text-[12.5px] text-foreground">
          <span className="text-muted-foreground">{t("vehicle.notes")}: </span>
          {visit.inspectionNote}
        </p>
      ) : null}
      {(visit.invoiceNumber || total) && (
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-2 text-[12.5px]">
          <span className="min-w-0 truncate text-muted-foreground">
            {visit.invoiceNumber ? `${t("vin.history.invoice")} ${visit.invoiceNumber}` : ""}
          </span>
          {total ? (
            <span className="shrink-0 font-semibold tabular-nums text-foreground">{total}</span>
          ) : null}
        </div>
      )}
    </article>
  );
}

interface VinHistoryViewProps {
  vin: string;
  carId?: number | string | null;
  branchId?: number | string | null;
  branchName?: string;
  vehicleHint?: { brand?: string; model?: string; plate?: string };
  showNewTab?: boolean;
  inSheet?: boolean;
}

export function VinHistoryView({
  vin,
  carId,
  branchId,
  branchName,
  vehicleHint,
  showNewTab = false,
  inSheet = false,
}: VinHistoryViewProps) {
  const { t, lang } = useLang();
  const [body, setBody] = useState<CarHistory | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!vin || branchId == null) return undefined;
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchStaffCarHistory({ vin, carId, branchId })
      .then((next) => {
        if (!cancelled) setBody(next);
      })
      .catch((err) => {
        if (cancelled) return;
        const message = errorMessage(err);
        setBody(null);
        setError(message);
        if (message) toast.error(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [vin, carId, branchId]);

  const vehicle = [body?.brand || vehicleHint?.brand, body?.model || vehicleHint?.model]
    .filter(Boolean)
    .join(" ");
  const plate = (body?.plateNumber || vehicleHint?.plate || "").trim();
  const items = body?.items || [];
  const shownBranch = body?.branchName || branchName || "";
  const waiting = Boolean(vin) && branchId == null;
  const Header = inSheet ? SheetHeader : "header";
  const Title = inSheet ? SheetTitle : "h1";
  const Description = inSheet ? SheetDescription : "p";

  return (
    <div className="flex h-full min-h-0 flex-col bg-background text-foreground">
      <Header
        className={cn(
          "shrink-0 space-y-1 border-b border-border px-5 py-4 text-left",
          inSheet && "pr-12",
        )}
      >
        <Title className="flex items-center gap-2 pr-2 text-[15px] font-bold text-foreground">
          <span className="truncate font-mono tracking-wide">{vin || "—"}</span>
          {vin ? <CopyButton value={vin} /> : null}
        </Title>
        <Description className="text-[12.5px] text-muted-foreground">
          {vehicle ? (
            <span className="flex flex-wrap items-center gap-2 text-foreground">
              <span>{vehicle}</span>
              {plate ? <PlateBadge value={plate} /> : null}
            </span>
          ) : null}
          <span className={cn("block", vehicle && "mt-1")}>
            {shownBranch || t("vin.history.lead")}
          </span>
        </Description>
        {showNewTab && vin ? (
          <button
            type="button"
            onClick={() => openInNewTab(vinHistoryHref(vin, carId, branchId))}
            className="mt-2 inline-flex h-8 w-fit items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[12px] font-semibold text-card-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t("vin.history.newtab")}
          </button>
        ) : null}
      </Header>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {(loading || waiting) && <VisitsSkeleton label={t("vin.history.loading")} />}
        {!loading && !waiting && error && (
          <div className="rounded-xl border border-dashed border-border bg-muted/40 px-4 py-8 text-center text-[13px] text-foreground">
            {error}
          </div>
        )}
        {!loading && !waiting && !error && items.length === 0 && (
          <div className="rounded-xl border border-dashed border-border bg-muted/40 px-4 py-10 text-center text-[13px] text-muted-foreground">
            {t("vin.history.empty")}
          </div>
        )}
        {!loading &&
          !waiting &&
          !error &&
          items.map((visit) => <VisitCard key={visit.id} visit={visit} lang={lang} t={t} />)}
      </div>
    </div>
  );
}

interface VinHistorySheetProps {
  focus: Booking | null;
  branchId?: number | null;
  branchName?: string;
  onOpenChange: (open: boolean) => void;
}

/** Branch service history for one VIN. Opens on the right; the list filters stay as they are. */
export function VinHistorySheet({
  focus,
  branchId,
  branchName,
  onOpenChange,
}: VinHistorySheetProps) {
  const vin = focus?.vin?.trim() || "";
  return (
    <Sheet open={Boolean(vin)} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full w-full flex-col gap-0 overflow-hidden bg-background p-0 text-foreground sm:max-w-[440px]"
      >
        {focus && vin ? (
          <VinHistoryView
            key={`${vin}-${focus.carId || ""}-${branchId || ""}`}
            vin={vin}
            carId={focus.carId}
            branchId={branchId}
            branchName={branchName}
            vehicleHint={{ brand: focus.brand, model: focus.model, plate: focus.plate }}
            showNewTab
            inSheet
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
