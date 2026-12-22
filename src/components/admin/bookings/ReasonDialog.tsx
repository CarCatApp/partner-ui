import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "../LanguageProvider";
import type { ReasonBody, StaffNote } from "@/types/api";

const OTHER = "other";

interface ReasonDialogProps {
  title: string;
  description: string;
  submitLabel: string;
  notes: StaffNote[];
  onClose: () => void;
  onSubmit: (body: ReasonBody) => Promise<boolean | void>;
}

/** Pick a saved reason or write one. `onSubmit` gets { noteId } or { reason }; false keeps it open. */
export function ReasonDialog({
  title,
  description,
  submitLabel,
  notes,
  onClose,
  onSubmit,
}: ReasonDialogProps) {
  const { t } = useLang();
  const [selected, setSelected] = useState("");
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const other = selected === OTHER;
  const reason = custom.trim();
  const options = [
    ...notes.map((note) => ({ value: String(note.id), label: note.title })),
    { value: OTHER, label: t("reject.other") },
  ];

  async function submit() {
    setBusy(true);
    const note = notes.find((row) => String(row.id) === selected);
    const done = await onSubmit(other ? { reason } : { noteId: note?.id });
    if (done === false) setBusy(false);
    else onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <RadioGroup value={selected} onValueChange={setSelected} className="gap-0">
          {options.map((option) => (
            <label
              key={option.value}
              className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"
            >
              <RadioGroupItem value={option.value} />
              {option.label}
            </label>
          ))}
        </RadioGroup>
        {other && (
          <Textarea
            autoFocus
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder={t("reject.otherPh")}
          />
        )}

        <DialogFooter className="gap-2">
          <Button variant="soft" onClick={onClose}>
            {t("common.back")}
          </Button>
          <Button
            variant="destructive"
            disabled={busy || !selected || (other && !reason)}
            onClick={submit}
          >
            {submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
