import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { useLang } from "@/components/admin/LanguageProvider";
import { appHref } from "@/config";
import {
  AuthError,
  AuthField,
  AuthLayout,
  AuthSubmit,
  authInputClass,
} from "@/components/auth/AuthLayout";
import {
  changePassword,
  readSession,
  redirectIfAccessExpired,
  savePasswordChanged,
  watchAccessExpiry,
} from "@/lib/auth";
export const Route = createFileRoute("/change-password")({
  head: () => ({ meta: [{ title: "Şifrəni yeniləyin — HyperServis" }] }),
  component: ChangePasswordPage,
});
function ChangePasswordPage() {
  const navigate = useNavigate();
  const { t } = useLang();
  const [session, setSession] = useState(null);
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

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await changePassword(session.token, session.currentPassword, newPassword);
      savePasswordChanged(data);
      navigate({ to: "/" });
    } catch (err) {
      setError(err.message || "");
    } finally {
      setBusy(false);
    }
  }

  if (!session) return null;

  return (
    <AuthLayout title={t("password.update")} subtitle={t("password.updateLead")}>
      <form className="mt-7 space-y-4" onSubmit={onSubmit}>
        <AuthError>{error}</AuthError>
        <AuthField label={t("password.current")} icon={Lock}>
          <input value={session.currentPassword} type="text" readOnly className={authInputClass} />
        </AuthField>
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
    </AuthLayout>
  );
}
