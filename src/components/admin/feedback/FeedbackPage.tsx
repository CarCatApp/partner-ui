import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isHeadAdmin } from "@/lib/auth";
import { requestOpenBooking } from "@/lib/booking-chat";
import { fetchStaffFeedbacks } from "@/lib/staff-catalog";
import { cn, errorMessage } from "@/lib/utils";
import { useHeadScope } from "../HeadBranchScope";
import { useLang } from "../LanguageProvider";
import { PageHeader } from "../PageHeader";
import { FeedbackSkeleton } from "../Skeletons";
import type { Feedback, Page } from "@/types/api";
import type { Translate } from "@/types/common";

export function FeedbackPage() {
  const { t } = useLang();
  const head = isHeadAdmin();
  const { branchId, branchIds } = useHeadScope();
  const picked = head ? branchIds || [] : [];
  const scope = head ? (picked.length ? picked.join(",") : "all") : "own";
  const [page, setPage] = useState(1);
  const [seenScope, setSeenScope] = useState(scope);
  const [body, setBody] = useState<Page<Feedback> | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  if (seenScope !== scope) {
    setSeenScope(scope);
    setPage(1);
  }
  const requestPage = seenScope === scope ? page : 1;

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError("");
    fetchStaffFeedbacks({
      branchId:
        head && picked.length === 1 ? picked[0] : head && branchId != null ? branchId : undefined,
      branchIds: head && picked.length > 1 ? picked : undefined,
      page: requestPage,
    })
      .then((data) => {
        if (live) setBody(data);
      })
      .catch((err) => {
        if (!live) return;
        setBody(null);
        setError(errorMessage(err));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [head, branchId, picked.join(","), requestPage]);

  const items = Array.isArray(body?.items) ? body.items : [];
  const totalPages = Math.max(Number(body?.totalPages) || 1, 1);
  const current = Math.max(Number(body?.page) || requestPage, 1);

  return (
    <div className="w-full max-w-[920px] space-y-5">
      <PageHeader title={t("sidebar.feedback")} lead={t("feedback.listLead")} />

      {loading && <FeedbackSkeleton label={t("feedback.loading")} />}
      {error && <p className="text-[13px] text-destructive">{error}</p>}

      {!loading && !error && items.length === 0 && (
        <p className="glass rounded-2xl px-6 py-16 text-center text-[15px] text-muted-foreground">
          {t("feedback.listEmpty")}
        </p>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="space-y-3">
          {items.map((row) => (
            <FeedbackCard
              key={row.bookingFeedbackId || row.bookingId}
              row={row}
              head={head}
              t={t}
            />
          ))}
        </div>
      )}

      {!loading && !error && totalPages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="outline"
            disabled={current <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            {t("bookings.prev")}
          </Button>
          <span className="text-[13px] tabular-nums text-muted-foreground">
            {t("bookings.page")} {current}/{totalPages}
          </span>
          <Button
            variant="outline"
            disabled={current >= totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            {t("bookings.next")}
          </Button>
        </div>
      )}
    </div>
  );
}

interface FeedbackCardProps {
  row: Feedback;
  head: boolean;
  t: Translate;
}

function FeedbackCard({ row, head, t }: FeedbackCardProps) {
  const status = row?.visibilityStatus;
  const waiting = status === "sent" || status === "seen";
  const closed = status === "rejected";
  const submitted = status === "submitted";
  const when =
    submitted || closed
      ? `${t("feedback.answeredAt")}: ${row.reactedAt || "—"}`
      : `${t("feedback.sentAt")}: ${row.createdAt || "—"}`;
  const ref = String(row.ref || "").trim();

  return (
    <article className="glass rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          {ref ? (
            <button
              type="button"
              onClick={() =>
                requestOpenBooking({
                  ref,
                  bookingNumber: ref,
                  status: "completed",
                })
              }
              className="cursor-pointer text-[13px] font-semibold tabular-nums underline-offset-2 hover:underline"
            >
              {ref}
            </button>
          ) : (
            <div className="text-[13px] font-semibold">—</div>
          )}
          <div className="truncate text-[17px] font-semibold">{row.customerName || "—"}</div>
        </div>
        <div className="text-right text-[13px] leading-5 text-muted-foreground">
          {head ? (
            <div className="font-semibold text-card-foreground">{row.branchName || "—"}</div>
          ) : null}
          {row.appointment ? <div className="tabular-nums">{row.appointment}</div> : null}
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {waiting && <p className="text-[15px]">{t("feedback.waiting")}</p>}
        {closed && <p className="text-[15px]">{t("feedback.closed")}</p>}
        {submitted && (
          <>
            <Stars value={row.rating} />
            <p
              className={cn(
                "text-[15px] leading-snug",
                row.note ? "text-card-foreground" : "text-muted-foreground",
              )}
            >
              {row.note || t("feedback.noNote")}
            </p>
          </>
        )}
      </div>

      <p className="mt-3 text-[13px] tabular-nums text-muted-foreground">{when}</p>
    </article>
  );
}

function Stars({ value }: { value?: number | null }) {
  const score = Number(value) || 0;
  return (
    <div className="flex items-center gap-1" aria-label={`${score}/5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={cn(
            "h-4 w-4",
            i < score ? "fill-amber-500 text-amber-500" : "text-muted-foreground",
          )}
        />
      ))}
      <span className="ml-1 text-[13px] font-semibold tabular-nums text-card-foreground">
        {score}/5
      </span>
    </div>
  );
}
