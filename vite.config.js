import { defineConfig } from "vite";
import { configDefaults } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";
import fs from "fs";
import { liveApiProxy } from "@empoweredvote/ev-ui/dev";

// Use local ev-ui build when it exists alongside this repo (dev only).
const localEvUi = path.resolve(import.meta.dirname, "../ev-ui/dist");
const useLocalEvUi = fs.existsSync(localEvUi);

// PostHog source-map upload. Inert unless POSTHOG_API_KEY and POSTHOG_PROJECT_ID
// are set at build time (CI / Render build env). See ERROR_TRACKING.md.
const posthogSourcemapsEnabled = Boolean(
  process.env.POSTHOG_API_KEY && process.env.POSTHOG_PROJECT_ID,
);

// https://vite.dev/config/
export default defineConfig(async () => {
  const plugins = [react()];
  if (posthogSourcemapsEnabled) {
    const { default: posthogSourcemaps } = await import("@posthog/rollup-plugin");
    plugins.push(
      posthogSourcemaps({
        personalApiKey: process.env.POSTHOG_API_KEY,
        projectId: process.env.POSTHOG_PROJECT_ID,
        host: process.env.POSTHOG_HOST || "https://us.i.posthog.com",
        sourcemaps: { enabled: true, releaseName: "essentials" },
      }),
    );
  }

  return {
    plugins,
    resolve: {
      // Exact match only, so subpaths (ev-ui/session, ev-ui/dev-sign-in) still
      // resolve from the package.
      alias: useLocalEvUi
        ? [{ find: /^@empoweredvote\/ev-ui$/, replacement: localEvUi }]
        : [],
      dedupe: ["react", "react-dom", "@react-spring/web", "@floating-ui/react"],
    },
    server: {
      proxy: {
        // ev-ui's liveApiProxy: the live API, with the Origin header stripped.
        // The prod backend's CORS allow-list doesn't include localhost, and it
        // THROWS (→ 500) on a disallowed Origin, so POSTs from localhost 500
        // without this. It also stores the live sign-in cookie for localhost,
        // so the local sign-in page (/dev-sign-in, src/main.jsx) and the
        // session check work with no setup (security audit F6-04). Dev-only.
        ...liveApiProxy(),
      },
    },
    // 'hidden' emits maps for upload without a sourceMappingURL comment in the
    // shipped bundles; the plugin deletes them after upload by default.
    build: { sourcemap: posthogSourcemapsEnabled ? 'hidden' : false },
    // e2e/ holds the Playwright browser journeys (npm run e2e), not unit tests.
    test: { exclude: [...configDefaults.exclude, "e2e/**"] },
  };
});
