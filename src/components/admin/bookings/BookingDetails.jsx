import { useState } from "react";
import { ChevronDown, MessageCircle, MessageSquare, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { bookingNumber } from "@/lib/booking-number";
import { requestOf } from "@/lib/booking-request";
import { addMinutes, formatDateLabel, weekdayLabel } from "@/lib/bookings/format";
import { customerLabel } from "@/lib/customer-label";
import { formatPhone, phoneLink } from "@/lib/phone";
import { formatMileage } from "@/lib/vehicle-specs";
import { BrandLogo } from "../BrandLogo";
import { BookingChatDialog } from "../chat/BookingChatDialog";
import { useLang } from "../LanguageProvider";
import { BookingActions } from "./BookingActions";
import { CustomerTypeBadge, PlateBadge, PromoBadge, StatusBadge } from "./BookingBadges";
import { BookingFeedbackDialog } from "./BookingFeedbackDialog";
import { BookingHistorySheet } from "./BookingHistorySheet";
import { BookingTimeline } from "./BookingTimeline";
import { CopyButton } from "./CopyButton";
import { CustomerPhoto } from "./CustomerPhoto";

/** Only bookings made in the app (CC-…) can have a review. */
const canHaveReview = (booking) => /^cc-/i.test(booking.ref.trim());
const money = (amount) => `${Number(amount).toFixed(2)} AZN`;

function Section({ children }) {
  return <section className="space-y-3 border-t border-border pt-5">{children}</section>;
}

function PriceRow({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-lg font-semibold tabular-nums">{value}</span>
    </div>
  );
}

function Service({ booking }) {
  const { t } = useLang();
  const { packageName, services = [], detail } = requestOf(booking);
  const paid = booking.paidAmounts.map(Number).filter(Number.isFinite);
  const priced = booking.packagePrice != null && paid.length === 0;
  if (!packageName && !services.length && !detail && !paid.length && !priced) return null;
  return (
    <Section>
      {packageName && (
        <p className="text-[15px]">
          <span className="block text-sm text-muted-foreground">{t("bookings.package")}</span>
          {packageName}
        </p>
      )}
      {services.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-[15px] marker:text-muted-foreground">
          {services.map((service) => (
            <li key={service}>{service}</li>
          ))}
        </ul>
      )}
      {detail && (
        <p className="text-[15px]">
          <span className="block text-sm text-muted-foreground">{t("bookings.problem")}</span>
          {detail}
        </p>
      )}
      {/* packagePrice comes in qəpik, paid amounts in AZN */}
      {priced && (
        <PriceRow label={t("history.field.price")} value={money(booking.packagePrice / 100)} />
      )}
      {paid.length > 0 && (
        <PriceRow
          label={t("bookings.paid")}
          value={money(paid.reduce((sum, amount) => sum + amount, 0))}
        />
      )}
    </Section>
  );
}

function Customer({ booking, onChat }) {
  const { t } = useLang();
  const name = customerLabel(booking.customerName, booking.phone);
  const phone = phoneLink(booking.phone);
  return (
    <Section>
      <div className="flex items-center gap-3">
        <CustomerPhoto
          userId={booking.customerUserId}
          name={name}
          size={48}
          className="shrink-0 rounded-full object-cover"
        />
        <div className="min-w-0 space-y-1">
          <div className="truncate text-base font-semibold">{name}</div>
          <CustomerTypeBadge status={booking.customerStatus} />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-[15px] tabular-nums">
          {formatPhone(booking.phone)}
        </span>
        {phone && (
          <>
            <CopyButton value={formatPhone(booking.phone)} />
            <Button asChild size="icon" variant="soft">
              <a href={`tel:+${phone}`} aria-label={t("customer.call")} title={t("customer.call")}>
                <Phone />
              </a>
            </Button>
            <Button asChild size="icon" variant="soft">
              <a
                href={`https://web.whatsapp.com/send?phone=${phone}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("customer.whatsapp")}
                title={t("customer.whatsapp")}
              >
                <MessageCircle />
              </a>
            </Button>
          </>
        )}
        <Button
          size="icon"
          variant="soft"
          onClick={onChat}
          aria-label={t("bookings.chat")}
          title={t("bookings.chat")}
        >
          <MessageSquare />
        </Button>
      </div>
    </Section>
  );
}

function Vehicle({ booking, onVinHistory }) {
  const { t } = useLang();
  const { brand, model, plate, vin } = booking;
  const car = booking.car ?? {};
  const facts = [
    ["car.year", car.modelYear],
    ["car.color", car.color],
    ["car.body", car.bodyType],
    ["car.fuel", car.engineType],
    ["car.engine", car.engineVolume != null && `${car.engineVolume} sm³`],
    ["car.mileage", car.mileage != null && formatMileage(car.mileage)],
  ].filter(([, value]) => value);
  return (
    <Section>
      <div className="flex items-center gap-3">
        <BrandLogo brandId={car.brandId} brand={brand} className="size-12" imgClassName="size-8" />
        <span className="min-w-0 flex-1 text-base font-semibold">{`${brand} ${model}`}</span>
        <PlateBadge value={plate} />
        {plate && <CopyButton value={plate} />}
      </div>
      {vin && (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm tabular-nums text-muted-foreground">{vin}</span>
            <CopyButton value={vin} />
          </div>
          <Button size="sm" variant="soft" onClick={() => onVinHistory(booking)}>
            {t("vin.history.title")}
          </Button>
        </>
      )}
      {facts.length > 0 && (
        <Collapsible>
          <CollapsibleTrigger className="group flex cursor-pointer items-center gap-1.5 text-sm font-semibold">
            {t("bookings.carDetails")}
            <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <dl className="mt-2 space-y-1.5 text-sm">
              {facts.map(([key, value]) => (
                <div key={key} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t(key)}</dt>
                  <dd className="text-right">{value}</dd>
                </div>
              ))}
            </dl>
          </CollapsibleContent>
        </Collapsible>
      )}
    </Section>
  );
}

/** Everything about one booking, with its actions. Render with key={booking.id}. */
export function BookingDetails({ booking, onStatusChange, onVinHistory, showBranch }) {
  const { t, lang } = useLang();
  const [opened, setOpened] = useState(null);
  const close = () => setOpened(null);
  const { label: service } = requestOf(booking);
  const showMode = ["pending", "confirmed", "processing"].includes(booking.status);
  const end = booking.time && addMinutes(booking.time, booking.minutes);

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <StatusBadge booking={booking} />
          <span className="text-sm text-muted-foreground">#{bookingNumber(booking)}</span>
        </div>
        <div>
          <h2 className="text-[24px] font-bold leading-8 tracking-tight">
            {weekdayLabel(booking.date, lang)}, {formatDateLabel(booking.date, lang)}
          </h2>
          <p className="text-lg font-semibold tabular-nums">
            {[booking.time, end].filter(Boolean).join("–")}
          </p>
          <p className="mt-1 text-[15px] text-muted-foreground">
            {[
              service,
              `${booking.minutes} ${t("bookings.minutes")}`,
              showMode && t(booking.bookingMode === "instant" ? "mode.instant" : "mode.approval"),
              showBranch && booking.branchName,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <PromoBadge booking={booking} />
        {booking.cancelReason && (
          <p className="rounded-lg bg-destructive/10 px-4 py-3 text-sm">
            <span className="block font-semibold text-destructive">{t("cancel.reason")}</span>
            {booking.cancelReason}
          </p>
        )}
      </header>

      <BookingActions booking={booking} onStatusChange={onStatusChange} />
      <Customer booking={booking} onChat={() => setOpened("chat")} />
      <Vehicle booking={booking} onVinHistory={onVinHistory} />
      <Service booking={booking} />
      <Section>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold">{t("history.title")}</h3>
          <div className="flex gap-2">
            {canHaveReview(booking) && (
              <Button size="sm" variant="soft" onClick={() => setOpened("review")}>
                {t("bookings.review")}
              </Button>
            )}
            <Button size="sm" variant="soft" onClick={() => setOpened("changes")}>
              {t("bookings.changes")}
            </Button>
          </div>
        </div>
        <BookingTimeline booking={booking} />
      </Section>

      <BookingChatDialog
        bookingRef={opened === "chat" ? booking.id : null}
        bookingStatus={booking.status}
        customerName={customerLabel(booking.customerName, booking.phone)}
        subtitle={`${booking.date} · ${booking.time}`}
        onOpenChange={(open) => !open && close()}
      />
      <BookingFeedbackDialog
        booking={opened === "review" ? booking : null}
        onOpenChange={(open) => !open && close()}
      />
      <BookingHistorySheet
        booking={booking}
        open={opened === "changes"}
        onOpenChange={(open) => !open && close()}
      />
    </div>
  );
}
