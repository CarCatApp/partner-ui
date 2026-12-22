// Staff auth against carland_auth (login, forgot password, own password).
// Same API calls and session keys as the tested partner-ui login; only the
// helpers Lovable's layout uses (isAuthed, signOut) sit on top of it.
import { appHref, authBaseUrl } from "@/config";
import type { LoginResponse, PasswordResetResponse } from "@/types/api";

const TOKEN = "staffAccess";
const MUST_CHANGE = "staffMustChange";
const CURRENT = "staffCurrentPassword";
const NAME = "staffName";
const ROLE = "staffRole";
const BRANCH = "staffBranchId";
const HEAD_SCOPE = "headScopeBranchId";

function storage() {
  return typeof window === "undefined" ? null : window.sessionStorage;
}

function readLang() {
  if (typeof window === "undefined") return "az";
  try {
    return localStorage.getItem("lang") || "az";
  } catch {
    return "az";
  }
}

export function readSession() {
  const s = storage();
  return {
    token: s?.getItem(TOKEN) || "",
    mustChange: s?.getItem(MUST_CHANGE) === "1",
    currentPassword: s?.getItem(CURRENT) || "",
    name: s?.getItem(NAME) || "",
    role: s?.getItem(ROLE) || "",
  };
}

/** Signed in and no pending first-login password change. */
export function isAuthed() {
  const session = readSession();
  return Boolean(session.token) && !session.mustChange;
}

export function needsPasswordChange() {
  const session = readSession();
  return Boolean(session.token) && session.mustChange;
}

export function saveLogin(data: LoginResponse, password: string) {
  const s = window.sessionStorage;
  s.setItem(TOKEN, data.accessToken || "");
  s.setItem(MUST_CHANGE, data.mustChangePassword ? "1" : "0");
  if (data.mustChangePassword) {
    s.setItem(CURRENT, password);
  } else {
    s.removeItem(CURRENT);
  }
  const name = [data.name, data.surname].filter(Boolean).join(" ");
  if (name) s.setItem(NAME, name);
  if (data.role) s.setItem(ROLE, data.role);
  s.removeItem(BRANCH);
  s.removeItem(HEAD_SCOPE);
}

export function savePasswordChanged(data: LoginResponse) {
  const s = window.sessionStorage;
  s.setItem(TOKEN, data.accessToken || "");
  s.setItem(MUST_CHANGE, "0");
  s.removeItem(CURRENT);
}

export function clearSession() {
  const s = storage();
  if (!s) return;
  s.removeItem(TOKEN);
  s.removeItem(MUST_CHANGE);
  s.removeItem(CURRENT);
  s.removeItem(NAME);
  s.removeItem(ROLE);
  s.removeItem(BRANCH);
  s.removeItem(HEAD_SCOPE);
}

export function readSelectedBranchId() {
  const raw = storage()?.getItem(BRANCH) || "";
  if (!/^\d+$/.test(raw)) return null;
  return Number(raw);
}

export function saveSelectedBranch(branchId: number) {
  const s = storage();
  if (!s || branchId == null) return;
  s.setItem(BRANCH, String(branchId));
}

export function clearSelectedBranch() {
  storage()?.removeItem(BRANCH);
}

/** Head admin view: empty is every branch. Tab session only. Old single id still reads. */
export function readHeadScopeBranchIds() {
  const raw = storage()?.getItem(HEAD_SCOPE) || "";
  if (!raw) return [];
  const ids = raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part))
    .map(Number);
  return [...new Set(ids)];
}

export function readHeadScopeBranchId() {
  const ids = readHeadScopeBranchIds();
  return ids.length === 1 ? ids[0] : null;
}

export function saveHeadScopeBranchIds(branchIds: number[]) {
  const s = storage();
  if (!s) return;
  const ids = [
    ...new Set((branchIds || []).map(Number).filter((id) => Number.isFinite(id) && id > 0)),
  ];
  if (!ids.length) {
    s.removeItem(HEAD_SCOPE);
    return;
  }
  s.setItem(HEAD_SCOPE, ids.join(","));
}

export function saveHeadScopeBranchId(branchId: number | null) {
  saveHeadScopeBranchIds(branchId == null ? [] : [branchId]);
}

export function clearHeadScopeBranchId() {
  storage()?.removeItem(HEAD_SCOPE);
}

export function isHeadAdmin() {
  return readSession().role === "HEAD_ADMIN";
}

/** First screen after a valid staff session. Partner admin picks a branch before the panel. */
export function panelEntryPath() {
  const session = readSession();
  if (session.mustChange) return "/change-password";
  if (session.role === "HEAD_ADMIN") return "/dashboard";
  if (session.role === "PARTNER_ADMIN" && readSelectedBranchId() == null) return "/branches";
  return "/dashboard";
}

export function signOut() {
  clearSession();
}

/**
 * New tab with this tab's session. A plain target=_blank link starts empty
 * sessionStorage, so the panel sends that tab to login.
 */
export function openInNewTab(url: string) {
  const child = window.open("", "_blank");
  if (!child) {
    window.location.assign(url);
    return;
  }
  try {
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      const value = key ? sessionStorage.getItem(key) : null;
      if (key && value != null) child.sessionStorage.setItem(key, value);
    }
    child.opener = null;
  } catch {
    child.close();
    window.location.assign(url);
    return;
  }
  child.location.replace(url);
}

function decodeJwtPayload(token: string): { exp?: unknown } | null {
  const part = String(token || "").split(".")[1];
  if (!part) return null;
  try {
    const padded = part.replace(/-/g, "+").replace(/_/g, "/");
    const base64 = padded.padEnd(padded.length + ((4 - (padded.length % 4)) % 4), "=");
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

/** Milliseconds since epoch, or null when the token has no exp claim. */
export function accessTokenExpiryMs(token: string) {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return null;
  return payload.exp * 1000;
}

export function accessTokenExpired(token: string) {
  const expMs = accessTokenExpiryMs(token);
  if (!expMs) return false;
  return expMs <= Date.now();
}

const COOPERATION_SUSPENDED = [
  "Əməkdaşlıq dayandırılıb",
  "Cooperation has been suspended",
  "Сотрудничество приостановлено",
];

export function isCooperationSuspended(message: string) {
  return COOPERATION_SUSPENDED.includes(String(message || "").trim());
}

export function redirectToLogin() {
  clearSession();
  if (typeof window === "undefined") return;
  const loginPath = appHref("/login").replace(/\/$/, "");
  const here = window.location.pathname.replace(/\/$/, "") || "/";
  if (here === loginPath) return;
  window.location.href = appHref("/login");
}

/** Clears a dead access token and leaves the panel. Returns true when it redirected. */
export function redirectIfAccessExpired() {
  const token = readSession().token;
  if (!token || !accessTokenExpired(token)) return false;
  redirectToLogin();
  return true;
}

/** Sends the user to login when the current access token reaches exp. */
export function watchAccessExpiry() {
  if (redirectIfAccessExpired()) return () => {};
  const expMs = accessTokenExpiryMs(readSession().token);
  if (!expMs) return () => {};
  const remaining = expMs - Date.now();
  const timer = window.setTimeout(
    () => redirectToLogin(),
    Math.max(0, Math.min(remaining, 2147483647)),
  );
  return () => window.clearTimeout(timer);
}

function identityFields(login: string): { email?: string; phoneNumber?: string } {
  const value = login.trim();
  if (value.includes("@")) {
    return { email: value };
  }
  return { phoneNumber: value.replace(/[\s-]/g, "") };
}

function identityBody(login: string, password: string) {
  return { ...identityFields(login), password };
}

async function readError(res: Response): Promise<string> {
  let message = "";
  try {
    const data = await res.json();
    message = data.message || "";
  } catch {
    message = "";
  }
  if (isCooperationSuspended(message)) {
    redirectToLogin();
  }
  return message;
}

export async function login(loginValue: string, password: string): Promise<LoginResponse> {
  const res = await fetch(`${authBaseUrl}/api/v1/staff/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept-Language": readLang(),
    },
    body: JSON.stringify(identityBody(loginValue, password)),
  });
  if (!res.ok) {
    throw new Error(await readError(res));
  }
  return res.json();
}

export async function forgotPassword(loginValue: string): Promise<PasswordResetResponse> {
  const fields = identityFields(loginValue);
  const res = await fetch(`${authBaseUrl}/api/v1/staff/password/forgot`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept-Language": readLang(),
    },
    body: JSON.stringify({
      ...fields,
      channel: fields.email ? "EMAIL" : "SMS",
    }),
  });
  if (!res.ok) {
    throw new Error(await readError(res));
  }
  return res.json();
}

export async function verifyResetOtp(
  loginValue: string,
  otp: string,
): Promise<PasswordResetResponse> {
  const res = await fetch(`${authBaseUrl}/api/v1/staff/password/verify-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept-Language": readLang(),
    },
    body: JSON.stringify({ ...identityFields(loginValue), otp: otp.trim() }),
  });
  if (!res.ok) {
    throw new Error(await readError(res));
  }
  return res.json();
}

export async function resetPassword(
  resetToken: string,
  newPassword: string,
): Promise<LoginResponse> {
  const res = await fetch(`${authBaseUrl}/api/v1/staff/password/reset`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept-Language": readLang(),
    },
    body: JSON.stringify({ resetToken, newPassword }),
  });
  if (!res.ok) {
    throw new Error(await readError(res));
  }
  return res.json();
}

export async function changePassword(
  token: string,
  currentPassword: string,
  newPassword: string,
): Promise<LoginResponse> {
  const res = await fetch(`${authBaseUrl}/api/v1/staff/me/own-password`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Accept-Language": readLang(),
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  if (res.status === 401) {
    redirectToLogin();
    return new Promise<never>(() => {});
  }
  if (!res.ok) {
    throw new Error(await readError(res));
  }
  return res.json();
}
