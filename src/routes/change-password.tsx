import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useLang } from "@/components/admin/LanguageProvider";
import { appHref } from "@/config";
import { AuthError, AuthField, AuthLayout, AuthSubmit } from "@/components/auth/AuthLayout";
import {
  changePassword,
  panelEntryPath,
  readSession,
  redirectIfAccessExpired,
  savePasswordChanged,
  watchAccessExpiry,
} from "@/lib/auth";
import { errorMessage } from "@/lib/utils";
import type { FormEvent } from "react";
export const Route = createFileRoute("/change-password")({
  head: () => ({ meta: [{ title: "Şifrəni yeniləyin — CarCat" }] }),
  component: ChangePasswordPage,
});
function ChangePasswordPage() {
  const { t } = useLang();
  const [session, setSession] = useState<ReturnType<typeof readSession> | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (redirectIfAccessExpired()) return;
    const current = readSession();
    if (!current.token) {
      window.location.href = appHref("/login");
      return;
    }
    setSession(current);
    return watchAccessExpiry();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setError("");
    setBusy(true);
    try {
      const data = await changePassword(session.token, session.currentPassword, newPassword);
      savePasswordChanged(data);
      window.location.replace(appHref(panelEntryPath()));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!session) return null;

  return (
    <AuthLayout title={t("password.update")} subtitle={t("password.updateLead")}>
      <form className="space-y-3.5" onSubmit={onSubmit}>
        <AuthError>{error}</AuthError>
        <AuthField
          id="current-password"
          label={t("password.current")}
          value={session.currentPassword}
          type="text"
          readOnly
        />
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
    </AuthLayout>
  );
}
