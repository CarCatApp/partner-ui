import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "../LanguageProvider";

export function CopyButton({ value }: { value: string }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      onClick={copy}
      aria-label={`${t("bookings.copy")}: ${value}`}
      className="size-9 shrink-0 text-muted-foreground"
    >
      {copied ? <Check /> : <Copy />}
    </Button>
  );
}
