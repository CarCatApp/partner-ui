import { useState } from "react";
import { Lock, LockOpen, MoreHorizontal, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLang } from "@/components/admin/LanguageProvider";

interface DayActionsProps {
  serviceName: string;
  dateLabel: string;
  dayClosed: boolean;
  disabled: boolean;
  canDelete: boolean;
  onToggleDay: () => void;
  onDeleteDay: () => void;
  onDeleteAll: () => void;
}

/** Close or open the whole day, or delete the slots of the service. */
export function DayActions({
  serviceName,
  dateLabel,
  dayClosed,
  disabled,
  canDelete,
  onToggleDay,
  onDeleteDay,
  onDeleteAll,
}: DayActionsProps) {
  const { t } = useLang();
  const [deleting, setDeleting] = useState(false);
  const DayIcon = dayClosed ? LockOpen : Lock;
  return (
    <div className="flex gap-2">
      <Button variant={dayClosed ? "default" : "soft"} disabled={disabled} onClick={onToggleDay}>
        <DayIcon />
        {t(dayClosed ? "slots.openDay" : "slots.closeDay")}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="soft" aria-label={t("slots.actions")}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            disabled={disabled || !canDelete}
            onSelect={() => setDeleting(true)}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 />
            {t("slots.delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("slots.delete.title").replace("{service}", serviceName)}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("slots.delete.desc").replace("{date}", dateLabel)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-2">
            <AlertDialogAction
              className={buttonVariants({ variant: "danger" })}
              onClick={onDeleteDay}
            >
              {t("slots.delete.day").replace("{date}", dateLabel)}
            </AlertDialogAction>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={onDeleteAll}
            >
              {t("slots.delete.all")}
            </AlertDialogAction>
            <AlertDialogCancel className="mt-0">{t("common.back")}</AlertDialogCancel>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
