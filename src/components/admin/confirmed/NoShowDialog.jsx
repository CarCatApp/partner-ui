import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLang } from "../LanguageProvider";
export function NoShowDialog({ notes = [], onClose, onDone }) {
  const { t } = useLang();
  const [selected, setSelected] = useState(null);
  const [custom, setCustom] = useState("");
  const isOther = selected === "other";
  const canSubmit = selected !== null && (!isOther || custom.trim().length > 0);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("ns.title")}</DialogTitle>
          <div className="text-[13px] text-muted-foreground">{t("ns.desc")}</div>
        </DialogHeader>

        <div className="space-y-1.5">
          {notes.map((note) => {
            const active = selected === note.id;
            return (
              <button
                key={note.id}
                onClick={() => setSelected(note.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg border text-[13px] transition-all flex items-center gap-2.5 ${
                  active
                    ? "border-destructive/50 bg-destructive/10 text-foreground"
                    : "border-border hover:bg-accent/40"
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 ${active ? "border-destructive" : "border-border"}`}
                >
                  {active && <span className="h-2 w-2 rounded-full bg-destructive" />}
                </span>
                {note.title}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSelected("other")}
            className={`w-full text-left px-3 py-2.5 rounded-lg border text-[13px] transition-all flex items-center gap-2.5 ${
              isOther
                ? "border-destructive/50 bg-destructive/10 text-foreground"
                : "border-border hover:bg-accent/40"
            }`}
          >
            <span
              className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 ${isOther ? "border-destructive" : "border-border"}`}
            >
              {isOther && <span className="h-2 w-2 rounded-full bg-destructive" />}
            </span>
            {t("reject.other")}
          </button>
        </div>

        {isOther && (
          <textarea
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder={t("reject.otherPh")}
            rows={3}
            className="w-full rounded-lg border border-border bg-background/60 p-3 text-[13px] outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 resize-none"
          />
        )}

        <DialogFooter className="gap-2">
          <button
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-border text-[13px] font-medium hover:bg-accent transition-colors"
          >
            {t("act.cancel")}
          </button>
          <button
            disabled={!canSubmit}
            onClick={() => {
              toast.error(t("ns.title"));
              onDone(isOther ? { reason: custom.trim() } : { noteId: selected });
              onClose();
            }}
            className="h-10 px-4 rounded-lg bg-destructive text-destructive-foreground text-[13px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
          >
            {t("ns.cta")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
