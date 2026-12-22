import { Contrast, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLang } from "./LanguageProvider";
import { useTheme } from "./ThemeProvider";

const LANGUAGES = ["az", "en", "ru"];
const THEME_ICONS = { light: Moon, dark: Contrast, red: Sun };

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

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const { t } = useLang();
  const Icon = THEME_ICONS[theme] ?? Moon;
  return (
    <Button
      size="icon"
      variant="soft"
      onClick={toggle}
      aria-label={t("header.toggleTheme")}
      className="shrink-0"
    >
      <Icon />
    </Button>
  );
}
