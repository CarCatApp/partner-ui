import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fetchStaffBookingFeedback } from "@/lib/staff-catalog";
import { bookingNumber } from "@/lib/booking-number";
import { cn } from "@/lib/utils";
import { useLang } from "../LanguageProvider";
import { FeedbackSkeleton } from "../Skeletons";

export function BookingFeedbackDialog({ booking, onOpenChange }) {
  const { t } = useLang();
  const [row, setRow] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!booking?.id) return undefined;
    let live = true;
    setLoading(true);
    setError("");
    setRow(null);
    fetchStaffBookingFeedback(booking.id)
      .then((body) => {
        if (live) setRow(body);
      })
      .catch((err) => {
        if (live) setError(err?.message || "");
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [booking?.id]);

  const status = row?.visibilityStatus;
  const waiting = status === "sent" || status === "seen";
  const closed = status === "rejected";
  const submitted = status === "submitted";

  return (
    <Dialog open={Boolean(booking)} onOpenChange={onOpenChange}>
      <DialogContent className="bg-background text-foreground sm:max-w-[440px]">
        <DialogHeader className="text-left">
          <DialogTitle>{t("feedback.title")}</DialogTitle>
          <DialogDescription className="font-mono text-[12px] tracking-wide">
            {booking ? bookingNumber(booking) : ""}
          </DialogDescription>
        </DialogHeader>

        {loading && <FeedbackSkeleton label={t("feedback.loading")} count={1} />}
        {error && <p className="text-[13px] text-destructive">{error}</p>}

        {!loading && !error && row && !row.bookingFeedbackId && (
          <p className="rounded-xl border border-dashed border-border bg-muted/40 p-6 text-center text-[13px] text-muted-foreground">
            {t("feedback.empty")}
          </p>
        )}

        {!loading && !error && row?.bookingFeedbackId && (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 text-card-foreground">
            {waiting && <p className="text-[13.5px]">{t("feedback.waiting")}</p>}
            {closed && <p className="text-[13.5px]">{t("feedback.closed")}</p>}
            {submitted && (
              <>
                <div>
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("feedback.score")}
                  </div>
                  <Stars value={row.rating} />
                </div>
                <div>
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("feedback.note")}
                  </div>
                  <p className={cn("text-[13.5px] leading-snug", row.note ? "text-card-foreground" : "text-muted-foreground")}>
                    {row.note || t("feedback.noNote")}
                  </p>
                </div>
              </>
            )}
            <p className="text-[12px] tabular-nums text-muted-foreground">
              {submitted || closed
                ? `${t("feedback.answeredAt")}: ${row.reactedAt || "—"}`
                : `${t("feedback.sentAt")}: ${row.createdAt || "—"}`}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Stars({ value }) {
  const score = Number(value) || 0;
  return (
    <div className="flex items-center gap-1" aria-label={`${score}/5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={cn("h-4 w-4", i < score ? "fill-amber-500 text-amber-500" : "text-muted-foreground")}
        />
      ))}
      <span className="ml-1 text-[13px] font-semibold tabular-nums text-card-foreground">{score}/5</span>
    </div>
  );
}
