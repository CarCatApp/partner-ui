import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLang } from "./LanguageProvider";

const LANGUAGES = ["az", "en", "ru"];

export function LanguageSwitch({ className }) {
  const { lang, setLang, t } = useLang();
  return (
    <div role="group" aria-label={t("header.language")} className={cn("flex gap-1", className)}>
      {LANGUAGES.map((code) => (
        <Button
          key={code}
          size="icon"
          variant={lang === code ? "default" : "ghost"}
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
          className="size-9 text-[13px] capitalize"
        >
          {code}
        </Button>
      ))}
    </div>
  );
}
