import { createFileRoute, Link } from "@tanstack/react-router";
import { appHref } from "@/config";
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/components/admin/LanguageProvider";
import { AuthError, AuthField, AuthLayout, AuthSubmit } from "@/components/auth/AuthLayout";
import { login, panelEntryPath, saveLogin } from "@/lib/auth";
import { ArrivalCard } from "@/components/admin/BookingArrivals";
import { useTheme } from "@/components/admin/ThemeProvider";
export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Daxil ol — CarCat" },
      { name: "description", content: "CarCat idarə panelinə daxil olun." },
      { property: "og:title", content: "Daxil ol — CarCat" },
      { property: "og:description", content: "CarCat idarə panelinə giriş." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});
const previewCard = {
  bookingId: 1,
  ref: "CC-882345",
  bookingMode: "approval",
  status: "pending",
  day: "16.10.2026",
  start: "10:00",
  end: "10:30",
  brand: "HONDA",
  model: "Insight",
  plateNumber: "77 BU 669",
  vin: "19XZE4F54NE012640",
  customerName: "NEMƏT MİRZƏYEV",
  phone: "+994705757570",
  priceMin: 0,
  priceMax: 0,
  createdAt: "13.10.2026 15:00",
};

function LoginPage() {
  const { t } = useLang();
  const { setTheme } = useTheme();
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    const mode = new URLSearchParams(window.location.search).get("arrivalPreview");
    if (mode == null) return;
    setPreview(true);
    if (mode === "dark" || mode === "light") setTheme(mode);
  }, [setTheme]);
  const [loginValue, setLoginValue] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await login(loginValue, password);
      saveLogin(data, password);
      window.location.replace(appHref(panelEntryPath()));
    } catch (err) {
      setError(err.message || "");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <AuthLayout title={t("login.welcome")} subtitle={t("login.subtitle")}>
        <form className="space-y-3.5" onSubmit={onSubmit}>
          <AuthError>{error}</AuthError>
          <AuthField
            id="login"
            label={t("login.identity")}
            value={loginValue}
            onChange={(e) => setLoginValue(e.target.value)}
            type="text"
            autoComplete="username"
            placeholder={t("login.identityHint")}
          />

          <AuthField
            id="password"
            label={t("login.password")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type={passwordVisible ? "text" : "password"}
            autoComplete="current-password"
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setPasswordVisible((open) => !open)}
              aria-label={t(passwordVisible ? "login.hidePassword" : "login.showPassword")}
              aria-pressed={passwordVisible}
              className="-mr-2 text-muted-foreground"
            >
              {passwordVisible ? <EyeOff /> : <Eye />}
            </Button>
          </AuthField>
          <Link
            to="/forgot-password"
            className="ml-auto block w-fit text-sm font-semibold hover:underline"
          >
            {t("login.forgot")}
          </Link>

          <AuthSubmit busy={busy}>{t("login.submit")}</AuthSubmit>
        </form>

        <div className="text-center text-sm text-muted-foreground">
          {t("login.noAccount")}{" "}
          <a href="#" className="font-semibold text-foreground hover:underline">
            {t("login.request")}
          </a>
        </div>
      </AuthLayout>
      {preview ? (
        <div className="fixed bottom-3 right-3 z-50 w-[min(30rem,calc(100vw-1rem))] p-5">
          <ArrivalCard
            card={previewCard}
            t={t}
            exiting={false}
            onClose={() => {}}
            onAccept={() => {}}
            onReject={() => {}}
            onMute={() => {}}
          />
        </div>
      ) : null}
    </>
  );
}
