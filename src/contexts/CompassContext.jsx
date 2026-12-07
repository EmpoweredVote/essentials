import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { makeOrientationWriter } from "../lib/orientationWriter";
import {
  sharedTopics,
  sharedLenses,
  fetchMyLenses,
  fetchUserAnswers,
  fetchSpokeOrientation,
  authedOrientation,
  putSpokeOrientation,
  orientationWriteFor,
  fetchSelectedTopics,
  sharedPoliticiansWithStances,
  fetchUserVerdicts,
  parseCompassFragment,
  convertGuestAnswersToApiFormat,
  applySharedAnswers,
  saveGuestCompass,
  loadGuestCompass,
  clearGuestCompass,
  getAppliedClearedAt,
  setAppliedClearedAt,
  shouldApplyClear,
  buildCompassPayload,
  saveGuestVerdicts,
  loadGuestVerdicts,
  clearGuestVerdicts,
  LENS_FALLBACKS,
  normalizeApiLens,
  normalizeUserLens,
  mergeLenses,
  pruneLensTopics,
  isLensCalibrated,
  saveLensSelection,
  loadLensSelection,
  loadLensPending,
  clearLensPending,
  buildHydrationEvent,
} from "../lib/compass";
import { getToken, publicFetch, initAuth, session, signOut } from "../lib/auth";
import { isPreviewSignedIn, previewAnswers } from "../mocks/previewSignedIn";
import { fetchMyRepresentatives } from "../lib/api";
import { evContext } from "@empoweredvote/ev-ui";
import { identify, track } from "@empoweredvote/analytics";

const CompassContext = createContext(null);

export function useCompass() {
  return useContext(CompassContext);
}

export function CompassProvider({ children }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState(null);
  const [userId, setUserId] = useState(null);
  const [userJurisdiction, setUserJurisdiction] = useState(null);
  const [userAnswers, setUserAnswers] = useState([]);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [allTopics, setAllTopics] = useState([]);
  const [politicianIdsWithStances, setPoliticianIdsWithStances] = useState(new Set());
  const [invertedSpokes, setInvertedSpokes] = useState({});
  const [verdicts, setVerdicts] = useState({});
  const [initialTopicId, setInitialTopicId] = useState(null);
  const [compassLoading, setCompassLoading] = useState(true);
  const [myRepresentatives, setMyRepresentatives] = useState(null);
  const [myRepresentativesAddress, setMyRepresentativesAddress] = useState(null);
  const [myLocationNotSet, setMyLocationNotSet] = useState(false);
  const [suggestedSaveAddress, setSuggestedSaveAddress] = useState(null);
  // Tracks whether compass answers + topics have finished loading (independent of compassLoading).
  // compassLoading gates auth/location UI; compassDataLoaded gates the compass chart/calibrate CTA.
  // For logged-in users, compassLoading can become false before loadCompassData() finishes
  // (they run concurrently). CompassCard reads compassDataLoaded to avoid prematurely showing
  // the "Calibrate your compass" prompt while the API fetch is still in flight.
  const [compassDataLoaded, setCompassDataLoaded] = useState(false);
  // True until the topic list and the "who has stances" id list arrive. Both reads are public,
  // so they start on mount instead of waiting behind the sign-in, ev-context and
  // my-representatives reads that hold compassLoading. The profile's CompassCard waits on this
  // flag, not on compassLoading, so a signed-in visitor no longer waits for their own address
  // lookup before a politician's stances can load.
  const [stancesIndexLoading, setStancesIndexLoading] = useState(true);
  // True once we know whether the visitor is signed in (before the slower ev-context and
  // my-representatives reads finish). CompassCard holds its calibrate prompt until then.
  const [authChecked, setAuthChecked] = useState(false);

  // Refs so compass load can access auth state without stale closures
  // One writer for the provider. Per-topic coalescing keeps two quick flips of one spoke
  // from landing out of order (see lib/orientationWriter.js).
  const orientationWriterRef = useRef(null);
  if (orientationWriterRef.current === null) {
    orientationWriterRef.current = makeOrientationWriter(putSpokeOrientation);
  }
  const authedUserRef = useRef(null);
  const compassLoadStartedRef = useRef(false);

  // ── Local Lens state ────────────────────────────────────────────────────
  // The lens default is derived per-office from districtScope (local offices →
  // Local Lens, everything else → the user's regular compass). `lensOverride` is
  // a SESSION-ONLY explicit user choice (null = use the per-office default). It is
  // intentionally NOT persisted to localStorage — a page reload resets to the smart
  // per-office default, which avoids the stale-global-toggle confusion.
  const [lensOverride, setLensOverride] = useState(null); // null | true | false

  // Available lenses come from TWO sources and are merged, never mixed in state:
  //   editorial — GET /compass/lenses, curated, public, carries colour + icon.
  //               LENS_FALLBACKS is the offline fallback until the fetch resolves.
  //   user      — GET /compass/my-lenses, the caller's own, authed-only, [] for a
  //               guest. Carries neither colour nor icon; normalizeUserLens adds
  //               both.
  // Kept apart so sign-out drops one without disturbing the other, and so the
  // merge/prune below re-derives whenever either side or the topic set changes.
  const [editorialLenses, setEditorialLenses] = useState(() => LENS_FALLBACKS);
  const [userLenses, setUserLenses] = useState([]);

  // The single array every consumer renders.
  //
  // Pruning is applied to USER lenses ONLY, deliberately. A user's lens is a
  // private snapshot of ids they picked once and cannot be asked to maintain, so
  // a retired topic there should just fall out. An editorial lens is curated: if
  // it names a topic this season does not ask, that is an editorial fact and it
  // should keep failing to calibrate rather than quietly shrinking its own
  // threshold — isLensCalibrated keys on min(8, topicIds.length), so pruning is
  // never cosmetic, it moves the bar.
  //
  // It lives in a memo rather than at the fetch because allTopics arrives
  // independently — as a memo it re-runs when topics land, where a one-shot
  // prune at fetch time would race them.
  const lenses = useMemo(
    () => mergeLenses(
      editorialLenses,
      pruneLensTopics(userLenses, allTopics.map((t) => t?.id)),
    ),
    [editorialLenses, userLenses, allTopics],
  );

  // ── Global lens selection (Req 11) ──────────────────────────────────────
  // Persisted, explicit lens key applied to every card on the grid. Default
  // 'custom' (Best Match). Unknown/stale persisted values degrade to 'custom'
  // (T-204-01 — loadLensSelection validates against the live lens-key set).
  const [activeLensKey, setActiveLensKey] = useState(() =>
    loadLensSelection(['custom', ...LENS_FALLBACKS.map((l) => l.key)])
  );

  const setActiveLens = useCallback((key) => {
    setActiveLensKey(key);
    saveLensSelection(key);
  }, []);

  // Effective lens for a given office scope. Consumers that know the politician's
  // districtScope (CompassCard, MiniCompass via Results/ElectionsView) call this.
  // Kept boolean (Local Lens on/off) for the elections grid + toggle.
  //
  // NOTE (Phase 204 / Req 8): the results GRID no longer consumes this per-office
  // auto-lensing — it now reads the single global `activeLensKey` instead (wired
  // in Plan 04). getEffectiveLens/getEffectiveLensKey/toggleLens/toggleLocalLens/
  // setLocalLens are kept exported and fully functional here ONLY as shims for the
  // out-of-scope profile CompassCard and ElectionsView consumers — do not remove.
  const getEffectiveLens = useCallback(
    (districtScope) => (lensOverride != null ? lensOverride : districtScope === 'local'),
    [lensOverride]
  );

  // Effective lens KEY for a given office scope: 'local' | 'federal' | null.
  // Auto-applies per office (local offices → Local, U.S. House/Senate → Federal),
  // honoring the session toggle. Judicial offices keep their dedicated section.
  const getEffectiveLensKey = useCallback(
    (districtScope) => {
      if (lensOverride === false) return null;               // user turned the lens off
      if (districtScope === 'federal') {
        return lenses.some((l) => l.key === 'federal') ? 'federal' : null;
      }
      if (lensOverride === true) return 'local';             // legacy force-on (grid)
      if (districtScope === 'local') return 'local';
      return null;
    },
    [lensOverride, lenses]
  );

  // Flip the lens relative to whatever the caller currently sees (its effective value).
  const toggleLens = useCallback((currentEffective) => {
    setLensOverride(!currentEffective);
  }, []);

  // ── Phase 2: compass data (topics, stances, user answers) ──────────────
  const loadCompassData = useCallback(async () => {
    if (compassLoadStartedRef.current) return;
    compassLoadStartedRef.current = true;

    const authedUser = authedUserRef.current;
    const fragment = parseCompassFragment();

    try {
      // Hydrate lenses from the API (non-blocking; keep fallback constants on failure).
      // Normalize each row so name/description/icon are guaranteed and color is
      // sanitized before it ever reaches an inline style (T-204-02).
      // Started before the topics, which it does not need.
      sharedLenses()
        .then((rows) => { if (Array.isArray(rows) && rows.length > 0) setEditorialLenses(rows.map(normalizeApiLens)); })
        .catch(() => { /* keep fallback */ });

      const topics = await sharedTopics();

      setAllTopics(topics);

      // The caller's own lenses. Authed-only by nature — the endpoint answers []
      // for a guest — so this is skipped entirely when signed out rather than
      // spending a request to be told nothing. Non-blocking and failure-tolerant
      // for the same reason as the editorial fetch: no lens list is worth
      // stalling or breaking the switcher over.
      if (authedUser) {
        fetchMyLenses()
          .then((rows) => { if (Array.isArray(rows)) setUserLenses(rows.map(normalizeUserLens)); })
          .catch(() => { /* editorial lenses still render */ });
      }

      let answers = [];
      let selected = [];
      let inverted = {};
      // What the hydrate decided, and what shared context held when we looked.
      // `sharedSeen` stays undefined in branches that never read the broker, so
      // the event can distinguish "read it, found nothing" from "never looked".
      let hydration = null;
      let sharedSeen;

      if (authedUser) {
        // SWR hydrate from authed ev-context slice (compass part)
        // Also kept as fallback if the API returns empty (cross-app calibration case)
        let evCachedAnswers = null;
        try {
          const authedSlice = await evContext.getAuthedSlice(authedUser.id);
          sharedSeen = authedSlice?.compass ?? null;
          if (authedSlice?.compass?.a && typeof authedSlice.compass.a === 'object') {
            const cached = convertGuestAnswersToApiFormat(authedSlice.compass.a, topics);
            if (cached.length > 0) {
              setUserAnswers(cached);
              if (authedSlice.compass.i && typeof authedSlice.compass.i === 'object') {
                setInvertedSpokes(authedSlice.compass.i);
              }
              evCachedAnswers = {
                answers: cached,
                selected: Array.isArray(authedSlice.compass.s) ? authedSlice.compass.s : [],
                inverted: authedSlice.compass.i && typeof authedSlice.compass.i === 'object' ? authedSlice.compass.i : {},
              };
            }
          }
        } catch { sharedSeen = null; /* broker offline */ }

        const [answersResult, selectedResult, orientationRows] = await Promise.all([
          fetchUserAnswers(),
          fetchSelectedTopics(),
          fetchSpokeOrientation(),
        ]);

        if (answersResult.length === 0) {
          if (evCachedAnswers) {
            // Compass calibrated in another app — API hasn't synced yet but ev-context has it
            hydration = { source: 'ev-context', reason: 'authed-empty-api' };
            answers = evCachedAnswers.answers;
            selected = evCachedAnswers.selected;
            inverted = Object.keys(evCachedAnswers.inverted).length
              ? evCachedAnswers.inverted
              : authedOrientation(authedUser.id, topics, orientationRows);
          } else {
            const guestCache = loadGuestCompass();
            if (guestCache) {
              hydration = { source: 'storage', reason: 'authed-guest-cache' };
              answers = convertGuestAnswersToApiFormat(guestCache.answers, topics);
              selected = guestCache.selectedTopics;
              inverted = guestCache.invertedSpokes || {};
            } else {
              hydration = { source: 'empty', reason: 'authed-no-data' };
              clearGuestCompass();
            }
          }
        } else {
          hydration = { source: 'api', reason: 'authed-api' };
          [answers, selected] = [answersResult, selectedResult];
          // Orientation is not in an API answer row. It is computed here: the
          // seed for the user's id over the FULL topic list (`topics`, from
          // sharedTopics(), never the selected set or a lens, because a
          // comparison draws whatever the official answered), with the
          // user's stored hand-flips laid over it. The broker slice is a cache
          // now, not the source. This also fixes what phase 2 did not set out
          // to: an authed user whose browser has no broker data (new device,
          // cleared cache) used to get {} here and see every spoke drawn the
          // same way round. A failed orientation fetch leaves the seed alone.
          inverted = authedOrientation(authedUser.id, topics, orientationRows);
          clearGuestCompass();
          const aMap = {};
          for (const row of answersResult) {
            const t = topics.find((tt) => tt.id === row.topic_id);
            if (t?.short_title) aMap[t.short_title] = row.value ?? 0;
          }
          if (Object.keys(aMap).length > 0) {
            // Only write selected topics (≤8) to ev-context — writing all answers crashes ev-ui (TDZ error)
            const selectedShorts = (Array.isArray(selectedResult) ? selectedResult : [])
              .map((id) => { const t = topics.find((tt) => String(tt.id) === String(id)); return t?.short_title; })
              .filter(Boolean);
            const selectedAMap = {};
            for (const s of selectedShorts) { if (aMap[s] !== undefined) selectedAMap[s] = aMap[s]; }
            evContext.get().then((current) => {
              // Carry forward `w` (write-ins) and any future keys we do not own.
              // evContext.set replaces the whole compass slice, so building the
              // payload from scratch silently deleted the user's write-ins from
              // shared state — which this app reads (see Results.jsx) but never
              // authors.
              const compassPayload = buildCompassPayload(current && current.compass, {
                a: selectedAMap,
                s: Array.isArray(selectedResult) ? selectedResult : [],
                i: inverted,
              });
              const next = { ...(current || {}), compass: compassPayload };
              evContext.set(next).catch(() => {});
            }).catch(() => {});
            if (authedUser?.id) {
              // Same rule as the guest slice above: setAuthedSlice replaces the
              // whole compass object, so a payload built from scratch deletes
              // every key this app does not author — write-ins among them.
              evContext.setAuthedSlice(authedUser.id, {
                compass: buildCompassPayload(sharedSeen, { a: selectedAMap, i: inverted }),
              }).catch(() => {});
            }
          }
        }
      } else if (fragment) {
        if (fragment.answers !== null) {
          hydration = { source: 'fragment', reason: 'guest-fragment' };
          answers = convertGuestAnswersToApiFormat(fragment.answers, topics);
          selected = fragment.selectedTopics;
          inverted = fragment.invertedSpokes || {};
          saveGuestCompass(fragment.answers, fragment.selectedTopics, inverted);
          try {
            const current = await evContext.get();
            // Same reasoning as the authed write above: preserve keys we do not own.
            const next = {
              ...(current || {}),
              compass: buildCompassPayload(current && current.compass, {
                a: fragment.answers, s: fragment.selectedTopics, i: inverted,
              }),
            };
            evContext.set(next).catch(() => {});
          } catch { /* broker offline */ }
        }
      } else if (isPreviewSignedIn()) {
        // Dev-only design preview (src/mocks/previewSignedIn.js).
        hydration = { source: 'dev-preview', reason: 'dev-preview' };
        ({ answers, selected } = previewAnswers(topics));
      } else {
        let shared = null;
        try { shared = await evContext.get(); } catch { shared = null; }
        const sharedCompass = shared && shared.compass;
        sharedSeen = sharedCompass ?? null;
        if (sharedCompass && sharedCompass.a && Object.keys(sharedCompass.a).length > 0) {
          hydration = { source: 'ev-context', reason: 'guest-cross-subdomain' };
          answers = convertGuestAnswersToApiFormat(sharedCompass.a, topics);
          selected = Array.isArray(sharedCompass.s) ? sharedCompass.s : [];
          inverted = sharedCompass.i || {};
          saveGuestCompass(sharedCompass.a, selected, inverted);
        } else {
          const cached = loadGuestCompass();
          if (cached) {
            hydration = { source: 'storage', reason: 'guest-cache' };
            answers = convertGuestAnswersToApiFormat(cached.answers, topics);
            selected = cached.selectedTopics;
            inverted = cached.invertedSpokes || {};
          } else {
            hydration = { source: 'empty', reason: 'guest-no-data' };
          }
        }
      }

      // Verdicts
      let newVerdicts = {};
      if (authedUser) {
        newVerdicts = await fetchUserVerdicts();
        clearGuestVerdicts();
      } else if (fragment && Object.keys(fragment.verdicts || {}).length > 0) {
        newVerdicts = fragment.verdicts;
        saveGuestVerdicts(newVerdicts);
      } else {
        newVerdicts = loadGuestVerdicts() || {};
      }

      setUserAnswers(answers);
      setSelectedTopics(selected);
      setInvertedSpokes(inverted);
      setVerdicts(newVerdicts);

      if (fragment?.topicId) {
        const match = topics.find((t) => t.topic_key === fragment.topicId);
        if (match) setInitialTopicId(String(match.id));
      }

      // One emit per successful hydrate, never from the catch below. The DEV log
      // prints the event itself so the console and the analytics cannot disagree.
      const hydrationProps = buildHydrationEvent({
        ...(hydration || {}),
        authed: !!authedUser,
        answers,
        selected,
        shared: sharedSeen,
      });
      if (import.meta.env.DEV) console.log('[CompassContext] hydrated', hydrationProps);
      // Analytics must never break the compass load: a throw here would land in
      // the catch below, which clears the guard and retries the whole hydrate.
      try { track('essentials_compass_hydrated', hydrationProps); } catch { /* never block hydrate */ }

      setCompassDataLoaded(true);
    } catch (err) {
      console.error("CompassContext compass load error:", err);
      compassLoadStartedRef.current = false; // allow retry on error
    }
  }, []); // stable — uses only refs and stable setters

  // ── Phase 1: auth + location (always runs on mount) ────────────────────
  useEffect(() => {
    let cancelled = false;

    async function loadAuth() {
      try {
        // The start-up sign-in check, shared with every other caller: the
        // accounts cookie only (audit F6-05). The token is kept in memory
        // only (security audit F6-04).
        await initAuth();

        // Auth check. publicFetch handles an expired token itself: a 401
        // asks the cookie for a new token and retries once.
        let authedUser = null;
        if (getToken()) {
          const authRes = await publicFetch('/account/me');
          if (authRes.ok) authedUser = await authRes.json();
        }

        if (authedUser) {
          authedUserRef.current = authedUser;
          loadCompassData();
          if (!cancelled) {
            setIsLoggedIn(true);
            setUserName(authedUser.display_name ?? null);
            if (authedUser.id) setUserId(authedUser.id);
            // Stitch this person across every EV app with analytics_id: an HMAC
            // of the account id made by the accounts API. Never the account id
            // itself (ev-cto P10-02). No analytics_id = no identify.
            if (authedUser.analytics_id) identify(authedUser.analytics_id);
            setUserJurisdiction(authedUser.jurisdiction ?? null);
            setAuthChecked(true);
          }

          // Address-only slice from ev-context (non-compass)
          if (authedUser?.id && !cancelled) {
            try {
              const authedSlice = await evContext.getAuthedSlice(authedUser.id);
              if (authedSlice?.address?.addr && typeof authedSlice.address.addr === 'string') {
                setMyRepresentativesAddress(authedSlice.address.addr);
              }
            } catch { /* broker offline */ }
          }

          // Location fetch (not compass-specific)
          const repsResult = await fetchMyRepresentatives();
          if (!cancelled) {
            if (!repsResult.error && repsResult.data.length > 0) {
              setMyRepresentatives(repsResult.data);
              setMyRepresentativesAddress(repsResult.formattedAddress || null);
              // Mirror address to ev-context
              if (repsResult.formattedAddress) {
                const stateMatch = repsResult.formattedAddress.match(/\b([A-Z]{2})\b\s*\d{5}/);
                const state = stateMatch ? stateMatch[1] : (authedUser?.jurisdiction?.state ?? null);
                if (state) {
                  const addrPayload = { addr: repsResult.formattedAddress, state, ts: Date.now() };
                  evContext.get().then((current) => {
                    const next = { ...(current || {}), address: addrPayload };
                    evContext.set(next).catch(() => {});
                  }).catch(() => {});
                  if (authedUser?.id) {
                    evContext.setAuthedSlice(authedUser.id, { address: addrPayload }).catch(() => {});
                  }
                }
              }
            } else if (repsResult.noLocation) {
              setMyLocationNotSet(true);
              // Surface ev-context address for "Save this address?" prompt
              evContext.get().then((shared) => {
                const a = shared && shared.address;
                if (cancelled || !a || typeof a.addr !== 'string') return;
                setSuggestedSaveAddress({ addr: a.addr, state: a.state || null });
              }).catch(() => {});
            }
          }
        } else {
          // Guest path: load compass answers from ev-context / localStorage / fragment
          // so profile pages show the radar chart without requiring the user to visit
          // the Results page and toggle compass mode first.
          loadCompassData();
          if (!cancelled) setAuthChecked(true);
        }
      // Must be awaited so compassLoading=false only fires after politicianIdsWithStances is set.
      await stancesIndex;
    } catch (err) {
      console.error("CompassContext auth load error:", err);
    } finally {
        if (!cancelled) {
          setAuthChecked(true);
          setCompassLoading(false);
        }
      }
    }

    // Always fetch topics + politician stances — needed to render CompassCard on profile
    // pages regardless of whether the user ever enables compass mode on the Results page.
    // Started here, in parallel with the auth chain, rather than at its end.
    const stancesIndex = Promise.all([sharedTopics(), sharedPoliticiansWithStances()])
      .then(([topics, ids]) => {
        if (!cancelled) {
          setAllTopics(topics);
          setPoliticianIdsWithStances(new Set(ids));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setStancesIndexLoading(false);
      });

    loadAuth();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Cross-subdomain live-sync — only active after compass data has been loaded
  useEffect(() => {
    if (!compassDataLoaded || isLoggedIn) return;
    const unsub = evContext.subscribe((shared) => {
      const c = shared && shared.compass;
      if (!c || typeof c !== 'object') return;
      // An explicit "Reset Compass" from another subdomain. Checked before the
      // shape guard below, because a reset arrives as an EMPTY payload and would
      // otherwise be discarded. Only a real reset carries a timestamp, so a peer
      // that has merely not hydrated yet can never clear us.
      if (shouldApplyClear(c, getAppliedClearedAt())) {
        setAppliedClearedAt(Number(c.clearedAt));
        setUserAnswers([]);
        setSelectedTopics([]);
        setInvertedSpokes({});
        clearGuestCompass();
        return;
      }
      if (typeof c.a !== 'object' || c.a === null) return;
      if (allTopics.length === 0) {
        try { saveGuestCompass(c.a, Array.isArray(c.s) ? c.s : [], c.i || {}); } catch { /* the guest cache is a convenience, not the source of truth */ }
        return;
      }
      // 🔴 NOT a replace. `c.a` is a PROJECTION — compassToPublish() caps it at
      // 16 topics — while the #compass= return fragment carries the COMPLETE
      // answer set. Replacing wholesale deleted every answer the payload was too
      // small to carry: calibrate 30 topics on Compass, return here via the
      // banner with all 30, then one broker echo cuts you to 16.
      //
      // A merge is not the fix either; CompassV2 documents why (#65). The
      // payload is authoritative for the topics it declares and silent about the
      // rest. See applySharedAnswers.
      const apiAnswers = convertGuestAnswersToApiFormat(c.a, allTopics);
      setUserAnswers((prev) => applySharedAnswers(prev, apiAnswers, Array.isArray(c.s) ? c.s : []));
      if (Array.isArray(c.s)) setSelectedTopics(c.s);
      if (c.i && typeof c.i === 'object') setInvertedSpokes(c.i);
      try { saveGuestCompass(c.a, Array.isArray(c.s) ? c.s : [], c.i || {}); } catch { /* the guest cache is a convenience, not the source of truth */ }
    });
    return unsub;
  }, [compassDataLoaded, isLoggedIn, allTopics]);

  // Auto-select the lens on return from calibration (D-12). The grid's onCalibrate
  // handler (Plan 04) writes `ev:compassLensPending` right before routing out to
  // compass.empowered.vote. Once compass data has loaded, if a pending lens is now
  // calibrated, adopt it as the active selection and clear the marker. If it's
  // still not calibrated, leave the marker for a later visit — do NOT auto-select.
  // clearLensPending() is the loop guard: once applied, the effect is a no-op on
  // every subsequent run until a new pending marker is written.
  useEffect(() => {
    if (!compassDataLoaded) return;
    const pendingKey = loadLensPending();
    if (!pendingKey) return;
    const pendingLens = lenses.find((l) => l.key === pendingKey);
    if (pendingLens && isLensCalibrated(pendingLens, userAnswers)) {
      setActiveLens(pendingKey);
      clearLensPending();
    }
  }, [compassDataLoaded, userAnswers, lenses, setActiveLens]);

  // A deliberate flip of one spoke. Its only caller is CompassCard, so every call here is
  // a gesture and persisting unconditionally is safe — unlike batchInvertSpokes below.
  const toggleInversion = useCallback((shortTitle) => {
    const next = { ...invertedSpokes, [shortTitle]: !invertedSpokes[shortTitle] };
    // Diff against the value in scope, NOT the prev inside the updater: StrictMode may
    // run the updater twice, and a write in there would go out twice.
    const items = orientationWriteFor({ isLoggedIn, prevMap: invertedSpokes, nextMap: next, allTopics });
    if (items.length) orientationWriterRef.current.write(items);
    setInvertedSpokes(next);
  }, [invertedSpokes, isLoggedIn, allTopics]);

  // 🔴 LOCAL ONLY — DOES NOT PERSIST, AND MUST NOT.
  // Results.jsx drives this from a useEffect that auto-applies Stance Max when the answer
  // count crosses 3. That is not a hand flip, and writing it would push ~60 rows to the
  // account from something the person never did. Deliberate gestures call
  // batchInvertSpokesPersisted instead.
  const batchInvertSpokes = useCallback((newMap) => {
    setInvertedSpokes(newMap);
  }, []);

  // The same change, made deliberately: Stance Max / Stance Min from a button.
  const batchInvertSpokesPersisted = useCallback((newMap) => {
    const items = orientationWriteFor({ isLoggedIn, prevMap: invertedSpokes, nextMap: newMap, allTopics });
    if (items.length) orientationWriterRef.current.write(items);
    setInvertedSpokes(newMap);
  }, [invertedSpokes, isLoggedIn, allTopics]);

  // Grid-level toggle (CompassControlsBar): force lens across the whole visible grid,
  // or return to the per-office auto default. Active styling reflects lensOverride === true.
  const toggleLocalLens = useCallback(() => {
    setLensOverride((prev) => (prev === true ? null : true));
  }, []);

  // Explicit grid-level setter for a labeled on/off toggle. Accepts:
  //   null  → smart per-office default (local offices lensed, state/federal full compass)
  //   true  → force the local lens on every office
  //   false → force the full compass on every office
  // The elections-page toggle uses null↔false so it never forces the local lens onto
  // state/federal races (which would filter out their topics and hide the compass).
  const setLocalLens = useCallback((value) => {
    setLensOverride(value === null ? null : (value ? true : false));
  }, []);

  const clearSignedInState = useCallback(() => {
    setIsLoggedIn(false);
    setUserName(null);
    setUserJurisdiction(null);
    setUserAnswers([]);
    setSelectedTopics([]);
    setVerdicts({});
    // Custom lenses belong to the account, not the browser — leaving them in
    // state would show the previous user's named lenses to whoever signs in next.
    setUserLenses([]);
    // A held write belongs to the account that made it; letting it go out after the
    // session ends is the same bug class as a read landing after sign-out.
    orientationWriterRef.current.reset();
  }, []);

  // Signed out elsewhere on the page: a 401 the accounts cookie could not fix,
  // or the cross-app session poll in App.jsx found no session.
  useEffect(() => session.subscribe((token) => {
    if (!token) clearSignedInState();
  }), [clearSignedInState]);

  const logout = useCallback(async () => {
    // Clears the accounts cookie, then the in-memory token (never throws).
    await signOut();
    clearSignedInState();
  }, [clearSignedInState]);

  const value = useMemo(
    () => ({
      isLoggedIn,
      userName,
      userId,
      userJurisdiction,
      userAnswers,
      selectedTopics,
      allTopics,
      invertedSpokes,
      verdicts,
      initialTopicId,
      politicianIdsWithStances,
      compassLoading,
      compassDataLoaded,
      stancesIndexLoading,
      authChecked,
      myRepresentatives,
      myRepresentativesAddress,
      myLocationNotSet,
      suggestedSaveAddress,
      dismissSuggestedSaveAddress: () => setSuggestedSaveAddress(null),
      enableCompass: loadCompassData,
      toggleInversion,
      batchInvertSpokes,
      batchInvertSpokesPersisted,
      // Global lens state — `localLensActive` reflects an explicit force-on override
      // (used by the grid controls bar styling). Scope-aware consumers should call
      // getEffectiveLens(districtScope) instead of reading localLensActive directly.
      lensOverride,
      localLensActive: lensOverride === true,
      lenses,
      getEffectiveLens,
      getEffectiveLensKey,
      toggleLens,
      toggleLocalLens,
      setLocalLens,
      // Global lens selection (Req 11) — the grid's single source of truth.
      activeLensKey,
      setActiveLens,
      isLensCalibrated,
      logout,
    }),
    [
      isLoggedIn,
      userName,
      userId,
      userJurisdiction,
      userAnswers,
      selectedTopics,
      allTopics,
      invertedSpokes,
      verdicts,
      initialTopicId,
      politicianIdsWithStances,
      compassLoading,
      compassDataLoaded,
      stancesIndexLoading,
      authChecked,
      myRepresentatives,
      myRepresentativesAddress,
      myLocationNotSet,
      suggestedSaveAddress,
      loadCompassData,
      toggleInversion,
      batchInvertSpokes,
      batchInvertSpokesPersisted,
      lensOverride,
      lenses,
      getEffectiveLens,
      getEffectiveLensKey,
      toggleLens,
      toggleLocalLens,
      setLocalLens,
      activeLensKey,
      setActiveLens,
      logout,
    ]
  );

  return (
    <CompassContext.Provider value={value}>{children}</CompassContext.Provider>
  );
}
