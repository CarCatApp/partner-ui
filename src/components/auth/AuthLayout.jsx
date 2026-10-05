// Same file Lovable serves for hyper-logo.png.asset.json on the login page.
import hyperLogo from "@/assets/hyper-logo-login.png";
import { useLang } from "@/components/admin/LanguageProvider";

/** Lovable's login card: language switch, logo, glass card and footer. */
export function AuthLayout({ title, subtitle, children, showFooter = true }) {
  const { lang, setLang, t } = useLang();
  return (
    <div className="min-h-screen w-full flex items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute top-6 right-6 flex items-center gap-0.5 p-0.5 h-10 rounded-xl bg-card/60 border border-border backdrop-blur-xl">
        {["az", "en", "ru"].map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            className={[
              "h-9 px-2.5 rounded-lg text-[11px] font-semibold uppercase tracking-wider transition-colors",
              lang === l
                ? "bg-primary text-primary-foreground shadow-[var(--shadow-glow)]"
                : "text-muted-foreground hover:text-foreground hover:bg-accent",
            ].join(" ")}
          >
            {l}
          </button>
        ))}
      </div>

      <div className="w-full max-w-[420px]">
        <div className="flex items-center justify-center mb-8">
          <img src={hyperLogo} alt="Hyper logo" className="h-10 w-auto object-contain" />
        </div>

        <div className="glass rounded-3xl p-8">
          <h1 className="text-[22px] font-semibold tracking-tight">{title}</h1>
          {subtitle ? <p className="text-[13px] text-muted-foreground mt-1">{subtitle}</p> : null}
          {children}
        </div>

        {showFooter ? (
          <p className="text-center text-[11px] text-muted-foreground mt-6">{t("login.footer")}</p>
        ) : null}
      </div>
    </div>
  );
}

export function AuthField({ label, icon: Icon, action, children }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <label className="text-[11.5px] uppercase tracking-wider text-muted-foreground">
          {label}
        </label>
        {action}
      </div>
      <div className="mt-1.5 flex items-center gap-2 px-3.5 h-11 rounded-xl bg-background/40 border border-border focus-within:border-primary/60 transition-colors">
        {Icon ? <Icon className="h-4 w-4 text-muted-foreground" /> : null}
        {children}
      </div>
    </div>
  );
}

export const authInputClass = "bg-transparent outline-none text-[13.5px] flex-1";

export function AuthError({ children }) {
  if (!children) return null;
  return (
    <div className="text-[12px] text-destructive bg-destructive/10 border border-destructive/30 rounded-lg px-3 py-2">
      {children}
    </div>
  );
}

export function AuthSubmit({ busy, children }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full h-11 mt-2 rounded-xl bg-primary text-primary-foreground text-[13.5px] font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-[var(--shadow-glow)] disabled:opacity-60"
    >
      {children}
    </button>
  );
}
