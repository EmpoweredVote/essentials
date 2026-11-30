import "./App.css";
import { useEffect, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { loadUserAddressFromContext } from "./lib/compass";
import { pageview, pageleave, reset } from "@empoweredvote/analytics";
import Landing from "./pages/Landing";
import Results from "./pages/Results";
import Profile from "./pages/Profile";
import LegislativeRecord from "./pages/LegislativeRecord";
import JudicialRecord from "./pages/JudicialRecord";
import Citations from "./pages/Citations";
import CandidateProfile from "./pages/CandidateProfile";
import UnresolvedQueue from "./pages/admin/UnresolvedQueue";
import StagingQueue from "./pages/admin/StagingQueue";
import DiscoveryDashboard from "./pages/admin/DiscoveryDashboard";
import { CompassProvider, useCompass } from "./contexts/CompassContext";
import { getToken, redirectToLogin, initAuth, session } from "./lib/auth";

// Start the sign-in check on every page load: it restores the session from the
// accounts cookie only, and strips (never uses) a `#access_token=` in the
// address (audit F6-05). The token is kept in memory only (audit F6-04).
initAuth();

// One-time cleanup of legacy localStorage keys from pre-refactor code (Oct 2025)
localStorage.removeItem('lastZip');

function PostHogPageview() {
  const location = useLocation();
  useEffect(() => {
    pageview();
    return () => pageleave();
  }, [location.pathname]);
  return null;
}

// React Router does not reset scroll on navigation, so navigating from a
// scrolled list (e.g. Results) into a tall page like a profile left the window
// at the old offset — landing mid-page inside the campaign-finance section.
// Reset to top on every path change EXCEPT /results, which restores its own
// grid scroll position when you return from a profile (see Results.jsx).
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname === '/results') return;
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function RequireAuth({ children }) {
  // Wait for the start-up sign-in check: the token is in memory now (audit
  // F6-04), so it is not there yet on the first render.
  const { authChecked } = useCompass();
  const signedIn = Boolean(getToken());
  useEffect(() => {
    if (authChecked && !signedIn) redirectToLogin();
  }, [authChecked, signedIn]);
  if (!authChecked || !signedIn) return null;
  return children;
}

function ElectionsRedirect() {
  const [to, setTo] = useState(null);
  useEffect(() => {
    let cancelled = false;
    loadUserAddressFromContext().then((stored) => {
      if (cancelled) return;
      if (stored?.addr) {
        setTo(`/results?prefilled=true&view=elections&q=${encodeURIComponent(stored.addr)}`);
      } else {
        setTo('/results?prefilled=true&view=elections');
      }
    }).catch(() => {
      if (!cancelled) setTo('/results?prefilled=true&view=elections');
    });
    return () => { cancelled = true; };
  }, []);
  if (to === null) return null;
  return <Navigate to={to} replace />;
}

function App() {
  // Cross-app logout sync — detect ev_session cookie cleared by another app.
  // The session check refreshes the in-memory token; only a real "no session"
  // answer signs the visitor out. A server or network failure keeps the token.
  useEffect(() => {
    const poll = async () => {
      if (!getToken()) return; // skip if not logged in
      if (document.visibilityState !== 'visible') return;
      const { status } = await session.refresh();
      if (status === 'signed_out') {
        // Logged out (session cleared, possibly by another app) — drop the
        // PostHog identity so a shared device doesn't blend two people.
        reset();
      }
    };
    const id = setInterval(poll, 60_000);
    return () => clearInterval(id);
  }, []);

  return (
    <CompassProvider>
      <PostHogPageview />
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/results" element={<Results />} />
        <Route path="/politician/:id" element={<Profile />} />
        <Route path="/politician/:id/record" element={<LegislativeRecord />} />
        <Route path="/politician/:id/judicial-record" element={<JudicialRecord />} />
        <Route path="/politician/:id/citations" element={<Citations />} />
        <Route path="/candidate/:id" element={<CandidateProfile />} />
        <Route path="/admin/unresolved" element={<RequireAuth><UnresolvedQueue /></RequireAuth>} />
        <Route path="/admin/staging" element={<RequireAuth><StagingQueue /></RequireAuth>} />
        <Route path="/admin/discovery" element={<RequireAuth><DiscoveryDashboard /></RequireAuth>} />
        <Route path="/elections" element={<ElectionsRedirect />} />
      </Routes>
    </CompassProvider>
  );
}

export default App;
