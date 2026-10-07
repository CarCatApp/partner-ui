import { createContext, useContext, useEffect, useState } from "react";
const order = ["light", "dark", "red"];
const ThemeCtx = createContext({
  theme: "light",
  toggle: () => {},
  setTheme: () => {},
});

function readStoredTheme() {
  if (typeof window === "undefined") return "light";
  try {
    const stored = localStorage.getItem("theme");
    return order.includes(stored) ? stored : "light";
  } catch {
    return "light";
  }
}

function applyTheme(theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("red", theme === "red");
}

function storeTheme(theme) {
  try {
    localStorage.setItem("theme", theme);
  } catch {}
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState("light");
  useEffect(() => {
    const stored = readStoredTheme();
    applyTheme(stored);
    setThemeState(stored);
  }, []);
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);
  const setTheme = (next) => {
    setThemeState(next);
    storeTheme(next);
  };
  const toggle = () =>
    setThemeState((current) => {
      const next = order[(order.indexOf(current) + 1) % order.length];
      storeTheme(next);
      return next;
    });
  return <ThemeCtx.Provider value={{ theme, toggle, setTheme }}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);
