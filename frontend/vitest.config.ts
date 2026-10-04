import { defineConfig, mergeConfig } from "vitest/config"

import viteConfig from "./vite.config.ts"

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // Pure logic only: storage, fetch and timers are injected or faked.
      environment: "node",
      include: ["src/**/*.test.ts"],
      restoreMocks: true,
      coverage: {
        provider: "v8",
        include: [
          "src/lib/api/**/*.ts",
          "src/lib/generation/**/*.ts",
          "src/lib/session/**/*.ts",
        ],
        exclude: ["src/**/*.test.ts", "src/lib/session/browser-session.ts"],
        reporter: ["text", "text-summary"],
      },
    },
  })
)
