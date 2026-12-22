export const authBaseUrl = import.meta.env.VITE_AUTH_BASE_URL ?? "";
export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "";

/** Full browser path. Dev is `/login`. The live panel is `/partner/login`. */
export function appHref(path: string) {
  const base = import.meta.env.BASE_URL ?? "/";
  const suffix = path.startsWith("/") ? path : `/${path}`;
  if (base === "/") return suffix;
  return `${base.replace(/\/$/, "")}${suffix}`;
}
