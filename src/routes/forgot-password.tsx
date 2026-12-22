import { createFileRoute, Link } from "@tanstack/react-router";
import { appHref } from "@/config";
import { useState } from "react";
import { useLang } from "@/components/admin/LanguageProvider";
import { AuthError, AuthField, AuthLayout, AuthSubmit } from "@/components/auth/AuthLayout";
import { forgotPassword, resetPassword, savePasswordChanged, verifyResetOtp } from "@/lib/auth";
import { errorMessage } from "@/lib/utils";
import type { FormEvent } from "react";
export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Şifrəni bərpa et — CarCat" }] }),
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

  async function run(action: () => Promise<void>) {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function sendCode(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      const data = await forgotPassword(loginValue);
      setNotice(data.message || "");
      setStep("otp");
    });
  }

  function checkOtp(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      const data = await verifyResetOtp(loginValue, otp);
      setNotice(data.message || "");
      setResetToken(data.resetToken || "");
      setStep("password");
    });
  }

  function saveNewPassword(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      const data = await resetPassword(resetToken, newPassword);
      savePasswordChanged(data);
      window.location.replace(appHref("/dashboard"));
    });
  }

  const back = (
    <div className="text-center text-sm text-muted-foreground">
      <Link to="/login" className="font-semibold text-foreground hover:underline">
        {t("forgot.back")}
      </Link>
    </div>
  );

  if (step === "otp") {
    return (
      <AuthLayout title={t("forgot.enterCode")} subtitle={notice}>
        <form className="space-y-3.5" onSubmit={checkOtp}>
          <AuthError>{error}</AuthError>
          <AuthField
            id="code"
            label={t("forgot.code")}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
          />
          <AuthSubmit busy={busy}>{t("forgot.confirm")}</AuthSubmit>
        </form>
        {back}
      </AuthLayout>
    );
  }

  if (step === "password") {
    return (
      <AuthLayout title={t("password.new")} subtitle={notice}>
        <form className="space-y-3.5" onSubmit={saveNewPassword}>
          <AuthError>{error}</AuthError>
          <AuthField
            id="new-password"
            label={t("password.new")}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            type="password"
            autoComplete="new-password"
          />
          <AuthSubmit busy={busy}>{t("password.save")}</AuthSubmit>
        </form>
        {back}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t("forgot.title")} subtitle={t("forgot.subtitle")}>
      <form className="space-y-3.5" onSubmit={sendCode}>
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
        <AuthSubmit busy={busy}>{t("forgot.send")}</AuthSubmit>
      </form>
      {back}
    </AuthLayout>
  );
}
