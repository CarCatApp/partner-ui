import { createFileRoute, Link } from "@tanstack/react-router";
import { appHref } from "@/config";
import { Mail, Lock, ArrowRight } from "lucide-react";
import { useState } from "react";
import { useLang } from "@/components/admin/LanguageProvider";
import {
  AuthError,
  AuthField,
  AuthLayout,
  AuthSubmit,
  authInputClass,
} from "@/components/auth/AuthLayout";
import { login, saveLogin } from "@/lib/auth";
export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Daxil ol — HyperServis" },
      { name: "description", content: "HyperServis idarə panelinə daxil olun." },
      { property: "og:title", content: "Daxil ol — HyperServis" },
      { property: "og:description", content: "HyperServis idarə panelinə giriş." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});
function LoginPage() {
  const { t } = useLang();
  const [loginValue, setLoginValue] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await login(loginValue, password);
      saveLogin(data, password);
      window.location.replace(appHref(data.mustChangePassword ? "/change-password" : "/dashboard"));
    } catch (err) {
      setError(err.message || "");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={t("login.welcome")} subtitle={t("login.subtitle")}>
      <form className="mt-7 space-y-4" onSubmit={onSubmit}>
        <AuthError>{error}</AuthError>
        <AuthField label={t("login.identity")} icon={Mail}>
          <input
            value={loginValue}
            onChange={(e) => setLoginValue(e.target.value)}
            type="text"
            autoComplete="username"
            placeholder="admin@hyperservis.az"
            required
            className={authInputClass}
          />
        </AuthField>

        <AuthField
          label={t("login.password")}
          icon={Lock}
          action={
            <Link to="/forgot-password" className="text-[11.5px] text-primary hover:underline">
              {t("login.forgot")}
            </Link>
          }
        >
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            autoComplete="current-password"
            required
            className={authInputClass}
          />
        </AuthField>

        <AuthSubmit busy={busy}>
          {t("login.submit")} <ArrowRight className="h-4 w-4" />
        </AuthSubmit>
      </form>

      <div className="mt-6 text-center text-[12px] text-muted-foreground">
        {t("login.noAccount")}{" "}
        <a href="#" className="text-foreground hover:underline">
          {t("login.request")}
        </a>
      </div>
    </AuthLayout>
  );
}
