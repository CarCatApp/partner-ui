import { useState } from "react";
import { Car, MessageSquare, Phone, StickyNote, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { cn } from "@/lib/utils";
import { removeBooking, setBookingStatus } from "@/lib/slots/store";
import { customerLabel } from "@/lib/customer-label";
import { formatPhone } from "@/lib/phone";
import { BookingChatDialog } from "@/components/admin/chat/BookingChatDialog";
import { BOOKING_STATUS_CLS, BOOKING_STATUS_LABELS, serviceLabel, SOURCE_LABELS } from "./labels";
export function BookingDetailsDialog({ slot, onOpenChange }) {
  const [deleteId, setDeleteId] = useState(null);
  const [chatFor, setChatFor] = useState(null);
  const deleteBooking = slot?.bookings.find((b) => b.id === deleteId);
  return (
    <Dialog open={Boolean(slot)} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        <DialogHeader className="space-y-1 border-b border-border bg-muted/30 px-5 py-4 text-left">
          <DialogTitle className="text-[15px] font-bold">Rezervasiya detalları</DialogTitle>
          <DialogDescription className="text-[12.5px]">
            {slot
              ? `${serviceLabel(slot.service_item_id)} · ${slot.start_time} — ${slot.end_time} · ${slot.date}`
              : ""}
          </DialogDescription>
        </DialogHeader>

        {slot && (
          <div className="max-h-[62vh] space-y-3 overflow-y-auto px-5 py-4">
            {slot.bookings.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-muted/30 p-8 text-center text-[13px] text-muted-foreground">
                Bu slot üzrə rezervasiya yoxdur.
              </p>
            ) : (
              slot.bookings.map((b, i) => {
                const status = b.status ?? "pending";
                const label = customerLabel(b.customer_name, b.phone);
                return (
                  <article
                    key={b.id}
                    className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
                  >
                    {/* header */}
                    <div className="flex items-center gap-3 border-b border-border/70 px-4 py-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-muted text-muted-foreground">
                        <UserRound className="h-4 w-4" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate text-[13.5px] font-bold leading-tight">
                          {label}
                        </h4>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                          <Phone className="h-3 w-3" />
                          {formatPhone(b.phone)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                          BOOKING_STATUS_CLS[status],
                        )}
                      >
                        {BOOKING_STATUS_LABELS[status]}
                      </span>
                    </div>

                    {/* meta */}
                    <dl className="grid divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0 sm:divide-x">
                      <div className="flex items-start gap-2 px-4 py-3">
                        <Car className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                            Avtomobil
                          </dt>
                          <dd className="truncate text-[12.5px] font-semibold">
                            {b.vehicle?.trim() || "—"}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 px-4 py-3">
                        <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                            Gəliş kanalı
                          </dt>
                          <dd className="truncate text-[12.5px] font-semibold">
                            {SOURCE_LABELS[b.source] ?? b.source}
                          </dd>
                        </div>
                      </div>
                    </dl>

                    {b.note && (
                      <p className="mx-4 mb-3 rounded-lg border-l-2 border-primary/40 bg-muted/40 px-3 py-2 text-[12.5px] leading-relaxed text-muted-foreground">
                        {b.note}
                      </p>
                    )}

                    {/* footer */}
                    <div className="flex items-center gap-2 border-t border-border/70 bg-muted/25 px-4 py-2.5">
                      <Select
                        value={status}
                        onValueChange={(v) => {
                          setBookingStatus(slot.id, b.id, v);
                          toast.success("Status yeniləndi");
                        }}
                      >
                        <SelectTrigger className="h-8 w-[170px] bg-card text-[12.5px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.keys(BOOKING_STATUS_LABELS).map((s) => (
                            <SelectItem key={s} value={s}>
                              {BOOKING_STATUS_LABELS[s]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {(slot.booking_mode ?? "approval") === "approval" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 gap-1.5 bg-card text-[12px]"
                          onClick={() => setChatFor({ id: b.id, name: label })}
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Yazışma
                        </Button>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="ml-auto h-8 w-8 text-muted-foreground hover:text-destructive"
                        aria-label="Rezervasiyanı sil"
                        onClick={() => setDeleteId(b.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        <BookingChatDialog
          bookingRef={chatFor?.id ?? null}
          customerName={chatFor?.name}
          subtitle={slot ? `${slot.date} · ${slot.start_time}` : undefined}
          onOpenChange={(open) => !open && setChatFor(null)}
        />

        <AlertDialog open={Boolean(deleteId)} onOpenChange={(open) => !open && setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Rezervasiya silinsin?</AlertDialogTitle>
              <AlertDialogDescription>
                {deleteBooking
                  ? `${customerLabel(deleteBooking.customer_name, deleteBooking.phone)} — ${deleteBooking.vehicle || "avtomobil"} rezervasiyasını silmək istədiyinizə əminsiniz? Bu əməliyyat geri qaytarılmır.`
                  : "Seçilmiş rezervasiyanı silmək istədiyinizə əminsiniz?"}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeleteId(null)}>Ləğv et</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => {
                  if (deleteId && slot && removeBooking(slot.id, deleteId)) {
                    toast.success("Rezervasiya ləğv edildi", {
                      description: `${customerLabel(deleteBooking?.customer_name, deleteBooking?.phone)} — tutum bərpa olundu.`,
                    });
                  }
                  setDeleteId(null);
                }}
              >
                Sil
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
