import carcatLogo from "@/assets/carcat-logo.png";
import { LanguageSwitch } from "@/components/admin/HeaderControls";
import { useLang } from "@/components/admin/LanguageProvider";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import type { ComponentProps, ReactNode } from "react";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** Signed-out page: form on the left, brand panel on the right (hidden on phones). */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { t } = useLang();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 py-4 sm:px-10">
        <BrandMark />
        <LanguageSwitch />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-4">
        <div className="glass grid w-full max-w-md gap-5 rounded-4xl p-5 md:max-w-4xl md:grid-cols-2">
          <div className="flex flex-col justify-center gap-7 px-1 py-4 md:min-h-[540px] md:px-7">
            <div className="space-y-1.5">
              <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-[32px]">
                {title}
              </h1>
              {subtitle ? <p className="text-base text-muted-foreground">{subtitle}</p> : null}
            </div>
            {children}
          </div>
          <div className="hidden flex-col justify-between rounded-2xl bg-neutral-950 p-8 text-white md:flex">
            <p className="max-w-60 text-2xl font-semibold leading-tight tracking-tight">
              {t("login.slogan")}
            </p>
            <img src={carcatLogo} alt="" className="mx-auto w-4/5 invert" />
          </div>
        </div>
      </main>
    </div>
  );
}

interface AuthFieldProps extends ComponentProps<"input"> {
  id: string;
  label: string;
}

/** Input with its label inside the box. `children` go after the input, e.g. a show-password button. */
export function AuthField({ id, label, children, ...inputProps }: AuthFieldProps) {
  return (
    <div className="flex h-[60px] items-center gap-2 rounded-lg border border-input px-4 focus-within:border-ring focus-within:ring-1 focus-within:ring-ring">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-[13px] leading-[18px] text-muted-foreground">
          {label}
        </label>
        <input
          id={id}
          required
          className="w-full bg-transparent text-base leading-6 outline-none placeholder:text-muted-foreground/70"
          {...inputProps}
        />
      </div>
      {children}
    </div>
  );
}

export function AuthError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {children}
    </p>
  );
}

interface AuthSubmitProps {
  busy: boolean;
  children: ReactNode;
}

export function AuthSubmit({ busy, children }: AuthSubmitProps) {
  return (
    <Button type="submit" disabled={busy} className="mt-2 h-14 w-full text-base">
      {children}
    </Button>
  );
}
