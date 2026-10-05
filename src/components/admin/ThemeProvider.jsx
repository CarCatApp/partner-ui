import { createContext, useContext, useEffect, useState } from "react";
const order = ["light", "dark", "red"];
const ThemeCtx = createContext({
  theme: "light",
  toggle: () => {},
  setTheme: () => {},
});
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");
  useEffect(() => {
    const stored = (typeof window !== "undefined" && localStorage.getItem("theme")) || "light";
    setTheme(order.includes(stored) ? stored : "light");
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("red", theme === "red");
    try {
      localStorage.setItem("theme", theme);
    } catch {}
  }, [theme]);
  const toggle = () => setTheme((t) => order[(order.indexOf(t) + 1) % order.length]);
  return <ThemeCtx.Provider value={{ theme, toggle, setTheme }}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);
