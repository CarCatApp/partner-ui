// Local replacement for @lovable.dev/vite-tanstack-config: the same plugins and
// settings Lovable uses (TanStack Start, React, Tailwind, "@" alias, dedupe,
// lightningcss), minus the Lovable sandbox/deploy parts.
import { fileURLToPath, URL } from "node:url";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  // Production is served at https://digital-innovation.agency/partner/
  // Local `vite dev` stays at http://localhost:5173/ so the proxy below is unchanged.
  base: command === "build" ? "/partner/" : "/",
  // UI runs on localhost:5173. API calls use the public gateway paths
  // (see .env.development), proxied here so the browser is not blocked by CORS.
  server: {
    port: 5173,
    open: true,
    proxy: {
      "/auth/server": {
        target: "https://digital-innovation.agency",
        changeOrigin: true,
        secure: true,
      },
      "/carland/server-carland": {
        target: "https://digital-innovation.agency",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  css: { transformer: "lightningcss" },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
    ],
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      // Static files for nginx. The shell is dist/client/index.html; inner URLs
      // are the same file (see the deploy workflow). Dev stays on the SSR server.
      ...(command === "build"
        ? {
            spa: {
              enabled: true,
              prerender: { outputPath: "/index", crawlLinks: false },
            },
          }
        : {}),
      // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
      server: { entry: "server" },
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
    viteReact(),
  ],
}));
