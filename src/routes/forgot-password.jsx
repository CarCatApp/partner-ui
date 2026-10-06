import { createFileRoute, Link } from "@tanstack/react-router";
import { appHref } from "@/config";
import { Mail, KeyRound, Lock } from "lucide-react";
import { useState } from "react";
import { useLang } from "@/components/admin/LanguageProvider";
import {
  AuthError,
  AuthField,
  AuthLayout,
  AuthSubmit,
  authInputClass,
} from "@/components/auth/AuthLayout";
import { forgotPassword, resetPassword, savePasswordChanged, verifyResetOtp } from "@/lib/auth";
export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Şifrəni bərpa et — HyperServis" }] }),
  component: ForgotPasswordPage,
});
function ForgotPasswordPage() {
  const { t } = useLang();
  const [step, setStep] = useState("ask");
  const [loginValue, setLoginValue] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action) {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err.message || "");
    } finally {
      setBusy(false);
    }
  }

  function sendCode(e) {
    e.preventDefault();
    run(async () => {
      const data = await forgotPassword(loginValue);
      setNotice(data.message || "");
      setStep("otp");
    });
  }

  function checkOtp(e) {
    e.preventDefault();
    run(async () => {
      const data = await verifyResetOtp(loginValue, otp);
      setNotice(data.message || "");
      setResetToken(data.resetToken || "");
      setStep("password");
    });
  }

  function saveNewPassword(e) {
    e.preventDefault();
    run(async () => {
      const data = await resetPassword(resetToken, newPassword);
      savePasswordChanged(data);
      window.location.replace(appHref("/dashboard"));
    });
  }

  const back = (
    <div className="mt-6 text-center text-[12px] text-muted-foreground">
      <Link to="/login" className="text-foreground hover:underline">
        {t("forgot.back")}
      </Link>
    </div>
  );

  if (step === "otp") {
    return (
      <AuthLayout title={t("forgot.enterCode")} subtitle={notice}>
        <form className="mt-7 space-y-4" onSubmit={checkOtp}>
          <AuthError>{error}</AuthError>
          <AuthField label={t("forgot.code")} icon={KeyRound}>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              className={authInputClass}
            />
          </AuthField>
          <AuthSubmit busy={busy}>{t("forgot.confirm")}</AuthSubmit>
        </form>
        {back}
      </AuthLayout>
    );
  }

  if (step === "password") {
    return (
      <AuthLayout title={t("password.new")} subtitle={notice}>
        <form className="mt-7 space-y-4" onSubmit={saveNewPassword}>
          <AuthError>{error}</AuthError>
          <AuthField label={t("password.new")} icon={Lock}>
            <input
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              type="password"
              autoComplete="new-password"
              required
              className={authInputClass}
            />
          </AuthField>
          <AuthSubmit busy={busy}>{t("password.save")}</AuthSubmit>
        </form>
        {back}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t("forgot.title")} subtitle={t("forgot.subtitle")}>
      <form className="mt-7 space-y-4" onSubmit={sendCode}>
        <AuthError>{error}</AuthError>
        <AuthField label={t("login.identity")} icon={Mail}>
          <input
            value={loginValue}
            onChange={(e) => setLoginValue(e.target.value)}
            type="text"
            autoComplete="username"
            placeholder="+994XXXXXXXXX"
            required
            className={authInputClass}
          />
        </AuthField>
        <AuthSubmit busy={busy}>{t("forgot.send")}</AuthSubmit>
      </form>
      {back}
    </AuthLayout>
  );
}
