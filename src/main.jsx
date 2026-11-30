import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { PostHogProvider } from "posthog-js/react";
import { init, getClient } from "@empoweredvote/analytics";
import { AppErrorBoundary } from "@empoweredvote/analytics/react";
import "./index.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
// 400/500 are used by ev-ui body text (bio, contact details, links); without
// them the browser falls back to 600 and that text renders semibold.
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import App from "./App.jsx";

// Shared analytics: app + environment auto-stamped, key env-gated (unset locally
// = no-op), cross-subdomain identity, exception capture + noise filter. See the
// @empoweredvote/analytics package. NOTE: the deployed env MUST set
// VITE_POSTHOG_KEY, otherwise analytics runs in no-op mode (nothing sends).
init({
  app: "essentials",
  key: import.meta.env.VITE_POSTHOG_KEY,
  captureDeadClicks: true,
});

const root = createRoot(document.getElementById("root"));

// Local development only: the local copy of the sign-in page (security audit
// F6-04). The real sign-in page never sends anyone back to localhost, so in dev
// "Sign in" opens this page instead. `import.meta.env.DEV` is false in a build,
// so the build drops this branch and never contains the page.
if (import.meta.env.DEV && window.location.pathname.endsWith("/dev-sign-in")) {
  import("@empoweredvote/ev-ui/dev-sign-in").then(({ DevSignIn }) => {
    root.render(<DevSignIn />);
  });
} else root.render(
  <PostHogProvider client={getClient()}>
    <AppErrorBoundary>
      <BrowserRouter basename={import.meta.env.VITE_BASENAME || "/"}>
        <StrictMode>
          <App />
        </StrictMode>
      </BrowserRouter>
    </AppErrorBoundary>
  </PostHogProvider>
);
