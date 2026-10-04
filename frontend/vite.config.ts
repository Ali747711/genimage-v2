import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

/** The NestJS API, loopback only (PRD §9.1). */
const API_TARGET = "http://127.0.0.1:3001"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    proxy: {
      // Same-origin `/api` for the browser. The proxy forwards the browser's
      // Origin header unchanged (no `changeOrigin`, no header rewrites): the
      // backend accepts uploads and generations only from the exact local
      // app origins, so rewriting it would turn every mutation into a 403.
      "/api": { target: API_TARGET },
    },
  },
})
