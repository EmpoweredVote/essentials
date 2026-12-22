// src/lib/compass.js
import { apiFetch, publicFetch } from './auth';
import { sharedRequest } from './sharedRequest';
import { inversionSeed, seedInversions } from './spokeOrientation';

// All topics (full topic objects: { id, short_title, stances, ... })
// Uses publicFetch — topics are public and must not redirect unauthenticated guests.
export async function fetchTopics() {
  const res = await publicFetch('/compass/topics');
  if (!res || !res.ok) throw new Error(`fetchTopics failed: ${res?.status ?? 'network error'}`);
  return res.json();
}
// Compass lenses: [{ key, name, description, color, icon, autoDistrictTypes, topicIds }]
// publicFetch — lenses are public reference data. Returns [] on any failure so
// callers fall back to the bundled *_LENS_TOPICS constants below.
export async function fetchLenses() {
  try {
    const res = await publicFetch('/compass/lenses');
    if (!res || !res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}
// The caller's OWN custom lenses: [{ key, name, topicIds, needsRecalibration, ... }]
// apiFetch (authed) — the endpoint is optionalAuth and answers [] for a guest, so
// a signed-out visitor simply gets no custom lenses. Returns [] on any failure,
// matching fetchUserAnswers: a lens list that cannot load must degrade to the
// editorial lenses, never break the switcher.
export async function fetchMyLenses() {
  try {
    const res = await apiFetch('/compass/my-lenses');
    if (!res || !res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

// Politician answers: [{ topic_id, value }, ...]
// Uses publicFetch — politician stances are public and must not redirect unauthenticated guests.
export async function fetchPoliticianAnswers(politicianId) {
  const res = await publicFetch(`/compass/politicians/${politicianId}/answers`);
  if (!res.ok) throw new Error(`fetchPoliticianAnswers failed: ${res.status}`);
  return res.json();
}

// Stage 5 research states: [{ topic_id, outcome: 'doesnt-fit' | 'no-stance', researched_on, passages }].
// The topics this person was researched on and holds no position on. Any failure returns [], so the
// profile renders exactly as it did before research states existed.
export async function fetchResearchStates(politicianId) {
  try {
    const res = await publicFetch(`/compass/politicians/${politicianId}/research-states`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// The topics in `scopedTopics` (kept in its order) that get a research-state row: no position from the
// person, and either no stance found or own words that passed the quote check. Mirrors StanceAccordion,
// which renders a doesnt-fit state with no passage as a plain topic.
export function researchedTopics(scopedTopics, polAnswers, researchStates) {
  if (!Array.isArray(researchStates) || researchStates.length === 0) return [];
  const seated = new Set((polAnswers ?? []).filter((a) => a.value > 0).map((a) => String(a.topic_id)));
  const shown = new Set(
    researchStates
      .filter((st) => st.outcome === 'no-stance' || (st.outcome === 'doesnt-fit' && st.passages?.length > 0))
      .map((st) => String(st.topic_id))
  );
  return scopedTopics.filter((t) => shown.has(String(t.id)) && !seated.has(String(t.id)));
}

// What the profile's compass card shows. 'full' for someone in the compass id list (radar + breakdown).
// 'research-only' for someone Stage 5 researched who is not in that list — an official with no answer
// rows, or a candidate whose answers are all blank — so the card holds the breakdown alone. The id list
// stays "has a compass", because the results and ballot grids draw a radar for everyone in it.
// 'wait' while either read is in flight; 'hidden' when no research state would make a row.
export function compassCardMode({ compassLoading, hasStances, scopedTopics, researchStates }) {
  if (compassLoading) return 'wait';
  if (hasStances) return 'full';
  if (researchStates === null) return 'wait';
  return researchedTopics(scopedTopics, [], researchStates).length > 0 ? 'research-only' : 'hidden';
}

// User's compass answers: [{ topic_id, value, write_in_text }, ...]
// Returns [] if the user is not logged in (401) or on any network error.
export async function fetchUserAnswers() {
  try {
    const res = await apiFetch('/compass/answers');
    if (!res) return []; // 401 handled by apiFetch (redirects); treat as empty
    if (!res.ok) throw new Error(`fetchUserAnswers failed: ${res.status}`);
    return res.json();
  } catch (err) {
    console.error("fetchUserAnswers error:", err);
    return [];
  }
}

// The caller's stored hand-flips: [{ topic_id, inverted }, ...]
// Returns [] when signed out (a null body), on a failed request, or on any network
// error, so a failed read leaves the seeded orientation alone. The write half is
// putSpokeOrientation below.
export async function fetchSpokeOrientation() {
  try {
    const res = await apiFetch('/compass/orientation');
    if (res && !res.ok) console.error('fetchSpokeOrientation failed:', res.status);
    if (!res || !res.ok) return [];
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  } catch (err) {
    console.error("fetchSpokeOrientation error:", err);
    return [];
  }
}

// Store the caller's hand-flips. `items` is camelCase `{ topicId, inverted }` — the
// writer's shape — and this is the ONE place it becomes the API's snake_case. Note the
// asymmetry: the request is WRAPPED in `{ items: [...] }` while the response is a bare
// array (EV-Accounts #1933).
//
// Never throws. A flip is fire-and-forget and the batch paths carry ~60 spokes, so a
// failure is silent to the person and loud only in the console: surfacing it would mean
// up to sixty messages for one gesture. An explicit `false` is sent as a real `false`,
// because absence means "the seed decides" and the seed may say `true`.
export async function putSpokeOrientation(items) {
  if (!Array.isArray(items) || items.length === 0) return;
  try {
    const res = await apiFetch('/compass/orientation', {
      method: 'PUT',
      // The PUT must outlive the page. Results.jsx sends the person to Compass with a
      // hard window.location.assign, and apiFetch is async, so a flip made a moment
      // earlier is still in flight when the document unloads. Without this the browser
      // may abort it and the flip is lost silently — on the one journey this feature
      // exists to make consistent. CompassV2 sets it on the same PUT.
      keepalive: true,
      body: JSON.stringify({
        items: items.map(({ topicId, inverted }) => ({ topic_id: topicId, inverted: !!inverted })),
      }),
    });
    // null is apiFetch's 401 path, which has already redirected.
    if (!res) { console.error('putSpokeOrientation: no response (signed out?)'); return; }
    if (!res.ok) console.error('putSpokeOrientation failed:', res.status);
  } catch (err) {
    console.error('putSpokeOrientation error:', err);
  }
}

// The spokes a gesture actually changed, as the writer's camelCase items.
//
// Both maps are keyed on `short_title`, where ABSENCE means "not flipped" — so an
// undone flip must come back as an explicit `inverted: false`, never as an omission:
// the server falls back to the seed for a topic with no row, and the seed may say
// `true`. A stored `false` and an absent key mean the same thing, hence the `!!`.
//
// Only changed topics are returned, so a write names nothing the person did not touch —
// that is what stops a gesture here reverting a flip made in another tab or in Compass.
// A `short_title` with no topic in `allTopics` (retired, or not promoted this season) is
// skipped rather than sent as `topic_id: undefined`.
export function orientationItemsForChange(prevMap, nextMap, allTopics) {
  const prev = prevMap || {};
  const next = nextMap || {};
  const idByTitle = new Map((allTopics || []).map((t) => [t.short_title, t.id]));
  const items = [];
  for (const title of new Set([...Object.keys(prev), ...Object.keys(next)])) {
    if (!!prev[title] === !!next[title]) continue;
    const topicId = idByTitle.get(title);
    if (!topicId) continue;
    items.push({ topicId, inverted: !!next[title] });
  }
  return items;
}

// What a gesture should send, or nothing at all when signed out.
//
// Guests have no server rows, so a guest flip is session-only — the SAME known gap
// Compass has today. Closing it means persisting overrides to localStorage in BOTH apps,
// which is its own change. Until then a signed-out gesture makes NO request: the route
// would answer 200 null, but asking at all would be noise on every flip.
export function orientationWriteFor({ isLoggedIn, prevMap, nextMap, allTopics }) {
  if (!isLoggedIn) return [];
  return orientationItemsForChange(prevMap, nextMap, allTopics);
}

// Orientation for a signed-in user: the seed for EVERY topic in `allTopics`, with the
// user's stored hand-flips (`rows` from fetchSpokeOrientation) laid over it.
// `allTopics` must be the FULL topic list, never the selected set or a lens: a
// comparison draws whichever topics the official answered, and any topic left out
// here would be drawn upright, all the same way round.
export function authedOrientation(userId, allTopics, rows) {
  const shortById = new Map((allTopics || []).map((t) => [String(t.id), t.short_title]));
  const overrides = {};
  for (const row of Array.isArray(rows) ? rows : []) {
    const title = shortById.get(String(row.topic_id));
    if (title) overrides[title] = !!row.inverted;
  }
  return seedInversions(inversionSeed({ isLoggedIn: true, userId }), allTopics, {}, overrides);
}

// User's selected topic IDs: string[]
// Returns [] if the user is not logged in (401) or on any network error.
export async function fetchSelectedTopics() {
  try {
    const res = await apiFetch('/compass/selected-topics');
    if (!res) return []; // 401 handled by apiFetch (redirects); treat as empty
    if (!res.ok) throw new Error(`fetchSelectedTopics failed: ${res.status}`);
    return res.json();
  } catch (err) {
    console.error("fetchSelectedTopics error:", err);
    return [];
  }
}

// Ids of politicians that have compass stances: string[]
// Public endpoint — returns [] on any error.
//
// Reads /compass/politicians/ids (~165 KB, cached 5 min). The full
// /compass/politicians list is ~3.3 MB and only its ids were ever used here.
// If the ids route fails (e.g. this build reached users before the API that
// serves it), falls back to the full list, so either side can deploy first.
export async function fetchPoliticiansWithStances() {
  try {
    const res = await publicFetch('/compass/politicians/ids');
    if (res && res.ok) {
      const ids = await res.json();
      if (Array.isArray(ids)) return ids.map(String);
    }
  } catch {
    // fall through to the full list
  }
  try {
    const res = await publicFetch('/compass/politicians');
    if (!res) throw new Error('fetchPoliticiansWithStances failed: Unauthorized');
    if (!res.ok) throw new Error(`fetchPoliticiansWithStances failed: ${res.status}`);
    const pols = await res.json();
    return pols.map((p) => String(p.id));
  } catch (err) {
    console.error("fetchPoliticiansWithStances error:", err);
    return [];
  }
}

// Shared copies of the public compass reference data: the app shell and the profile page read the
// same request instead of each sending its own (see sharedRequest).
export const sharedTopics = () => sharedRequest('compass:topics', fetchTopics);
export const sharedLenses = () => sharedRequest('compass:lenses', fetchLenses);
export const sharedPoliticiansWithStances = () => sharedRequest('compass:politician-ids', fetchPoliticiansWithStances);

/**
 * Build { [short_title]: value } only for the allowed short titles.
 * Any missing answers default to 0.
 */
export function buildAnswerMapByShortTitle(
  allTopics,
  allAnswers,
  allowedShorts
) {
  const allowed = new Set(allowedShorts.map((s) => s.toLowerCase()));
  const shortById = new Map(allTopics.map((t) => [t.id, t.short_title]));

  // Initialize with 0 for each allowed short title (in allowedShorts order to preserve spoke layout)
  const out = {};
  const topicByShortLower = new Map(allTopics.map((t) => [t.short_title.toLowerCase(), t]));
  for (const s of allowedShorts) {
    const t = topicByShortLower.get(s.toLowerCase());
    if (t) out[t.short_title] = 0;
  }

  // Fill in any provided answers that match our allowed set
  for (const a of allAnswers) {
    const st = shortById.get(a.topic_id);
    if (!st) continue;
    if (allowed.has(String(st).toLowerCase())) {
      out[st] = a.value ?? 0;
    }
  }

  // Return topics in the same order as allowedShorts (preserves user's spoke layout)
  const topicByShort = new Map(allTopics.map((t) => [t.short_title.toLowerCase(), t]));
  const topicsFiltered = allowedShorts
    .map((s) => topicByShort.get(s.toLowerCase()))
    .filter(Boolean);

  return { topicsFiltered, answersByShort: out };
}

// ─── Guest compass bridge utilities ──────────────────────────────────────────

/** localStorage key for guest compass cache */
export const GUEST_COMPASS_KEY = "guestCompass";

/**
 * Reads window.location.hash for a compass fragment.
 * Fragment format: #compass=BASE64(JSON.stringify({ a: {[short_title]: value}, s: [uuid, ...], v: {[quote_id]: 'agreed'|'disagreed'} }))
 *
 * Returns { answers, selectedTopics, invertedSpokes, verdicts } on success,
 * or null if hash is missing, malformed, or has no useful data.
 *
 * - answers/selectedTopics/invertedSpokes are null/[] if compass data is absent (verdict-only fragment)
 * - verdicts is {} if v key is absent
 *
 * Side effect: strips the fragment from the URL via history.replaceState on successful parse.
 */
export function parseCompassFragment() {
  try {
    const hash = window.location.hash;
    if (!hash.startsWith("#compass=")) return null;

    const base64str = hash.slice("#compass=".length);
    if (!base64str) return null;

    const decoded = JSON.parse(atob(base64str));
    if (!decoded || typeof decoded !== 'object') return null;

    // Extract verdicts regardless of whether compass data is present
    const verdicts =
      decoded.v && typeof decoded.v === 'object' ? decoded.v : {};

    // Extract optional topic deep-link
    const topicId = typeof decoded.t === 'string' ? decoded.t : null;

    // Compass data is optional — only validate if present
    const hasCompassData =
      typeof decoded.a === 'object' &&
      decoded.a !== null &&
      Array.isArray(decoded.s);

    // Strip fragment from URL (same behavior as before)
    history.replaceState(null, '', window.location.pathname + window.location.search);

    // Return null only if there's nothing useful
    if (!hasCompassData && Object.keys(verdicts).length === 0) return null;

    return {
      answers: hasCompassData ? decoded.a : null,
      selectedTopics: hasCompassData ? decoded.s : [],
      invertedSpokes: decoded.i || {},
      verdicts,
      topicId,
    };
  } catch {
    return null;
  }
}

/**
 * Converts guest answers from { [short_title]: value } format (CompassV2 localStorage)
 * to the API format [{ topic_id, value, write_in_text }] used by CompassContext.
 *
 * @param {Object} guestAnswers - { [short_title]: number }
 * @param {Array}  allTopics    - full topic objects from fetchTopics()
 * @returns {Array} - [{ topic_id, value, write_in_text: "" }, ...]
 */
export function convertGuestAnswersToApiFormat(guestAnswers, allTopics) {
  const result = [];
  for (const [shortTitle, value] of Object.entries(guestAnswers)) {
    const topic = allTopics.find((t) => t.short_title === shortTitle);
    if (topic) {
      result.push({ topic_id: topic.id, value, write_in_text: "" });
    }
  }
  return result;
}

/**
 * Apply a cross-subdomain answer payload on top of the answers already held.
 *
 * 🔴 NEITHER A REPLACE NOR A MERGE. The shared payload is a PROJECTION —
 * compassToPublish() caps `a` at 16 topics and says so — while the `#compass=`
 * return fragment carries the COMPLETE answer set. Two channels, two fidelities.
 *
 *   A plain replace deletes every answer the payload was too small to carry.
 *     A guest calibrates 30 topics on Compass, returns here via the banner with
 *     all 30 in the fragment, then one broker echo cuts them to 16.
 *   A plain merge can never remove an answer.
 *     A stance cleared on another subdomain comes straight back.
 *
 * So: the payload is AUTHORITATIVE for the topics it declares (`scopeIds`, the
 * sender's `s`) and SILENT about every other topic. Same rule CompassV2's own
 * subscribe uses — see its CompassContext and the #65 regression behind it.
 *
 * ⚠ An empty scope deletes nothing. A peer that has not hydrated yet publishes
 * `s: []`, and that is silence, not "the user has no answers" — the asymmetry
 * shouldApplyClear() protects one layer up, for the same reason.
 *
 * Returns the SAME array reference when nothing changed: this feeds React state,
 * and a new-but-equal array re-renders every consumer and can re-trigger the
 * publish effect into an echo loop.
 *
 * @param {Array}  localAnswers  - [{ topic_id, value, write_in_text }, ...]
 * @param {Array}  incoming      - same shape, converted from the payload's `a`
 * @param {Array}  scopeIds      - topic ids the payload declares (its `s`)
 * @returns {Array}
 */
export function applySharedAnswers(localAnswers, incoming, scopeIds) {
  const local = Array.isArray(localAnswers) ? localAnswers : [];
  const rows = Array.isArray(incoming) ? incoming : [];
  const scope = new Set((Array.isArray(scopeIds) ? scopeIds : []).map(String));

  const next = [];
  const seen = new Set();

  // Everything the payload declares wins, in its own order.
  for (const row of rows) {
    if (!row || row.topic_id == null) continue;
    const id = String(row.topic_id);
    if (seen.has(id)) continue;
    seen.add(id);
    next.push(row);
  }

  // Then whatever the payload was silent about. In scope and absent means
  // cleared; out of scope means the sender simply could not carry it.
  for (const row of local) {
    if (!row || row.topic_id == null) continue;
    const id = String(row.topic_id);
    if (seen.has(id) || scope.has(id)) continue;
    seen.add(id);
    next.push(row);
  }

  const unchanged =
    next.length === local.length &&
    next.every((row, i) => {
      const was = local[i];
      return was
        && String(was.topic_id) === String(row.topic_id)
        && was.value === row.value
        && (was.write_in_text || '') === (row.write_in_text || '');
    });

  return unchanged ? local : next;
}

/**
 * Saves guest compass data to localStorage.
 * @param {Object} answers        - { [short_title]: value }
 * @param {Array}  selectedTopics - [uuid, ...]
 */
export function saveGuestCompass(answers, selectedTopics, invertedSpokes = {}) {
  localStorage.setItem(
    GUEST_COMPASS_KEY,
    JSON.stringify({ a: answers, s: selectedTopics, i: invertedSpokes })
  );
}

/**
 * Reads guest compass data from localStorage.
 * Returns { answers, selectedTopics } or null if missing/invalid.
 */
export function loadGuestCompass() {
  try {
    const raw = localStorage.getItem(GUEST_COMPASS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed.a !== "object" ||
      parsed.a === null ||
      !Array.isArray(parsed.s)
    ) {
      return null;
    }
    return { answers: parsed.a, selectedTopics: parsed.s, invertedSpokes: parsed.i || {} };
  } catch {
    return null;
  }
}

/**
 * Removes guest compass cache from localStorage.
 */
export function clearGuestCompass() {
  localStorage.removeItem(GUEST_COMPASS_KEY);
}

/** localStorage key for the last compass reset this browser has applied. */
export const COMPASS_CLEARED_AT_KEY = "compassClearedAt";

/**
 * Timestamp of the most recent "Reset Compass" this browser has already applied.
 *
 * Compass publishes `compass.clearedAt` when the user resets. The shared payload
 * cannot express a reset through its contents alone — `a` only carries the ≤8
 * topics on the compass, so an empty payload is indistinguishable from a tab
 * that has not hydrated yet — so the timestamp is what makes a reset explicit.
 * A writer that has never reset sends no timestamp, and so can never clear us.
 */
export function getAppliedClearedAt() {
  return Number(localStorage.getItem(COMPASS_CLEARED_AT_KEY)) || 0;
}

export function setAppliedClearedAt(value) {
  localStorage.setItem(COMPASS_CLEARED_AT_KEY, String(value));
}

/**
 * True when an incoming shared-compass payload represents a reset we have not
 * applied yet.
 *
 * The rule that matters is the negative one: a payload with no `clearedAt` never
 * clears anything, no matter how empty it looks. That is what makes it safe for
 * a peer to publish before it has hydrated.
 *
 * @param {Object|null} compass          - the shared `compass` slice
 * @param {number}      appliedClearedAt - newest reset this browser has applied
 */
export function shouldApplyClear(compass, appliedClearedAt) {
  const incoming = Number(compass && compass.clearedAt) || 0;
  return incoming > (Number(appliedClearedAt) || 0);
}

/**
 * Builds the `compass` slice to publish, preserving any keys this app does not
 * own.
 *
 * evContext.set() replaces the whole slice, so composing a payload from scratch
 * drops everything not named — which silently deleted the user's write-ins (`w`),
 * a field this app reads but never authors.
 *
 * @param {Object|null} prior - the `compass` slice currently in shared context
 * @param {Object}      owned - the keys this app is authoritative for
 */
export function buildCompassPayload(prior, owned) {
  return { ...(prior && typeof prior === "object" ? prior : {}), ...owned };
}

/** The ways a compass can reach this app, in the order the hydrate tries them. */
export const HYDRATION_SOURCES = ["api", "ev-context", "storage", "fragment", "empty"];

/**
 * Assembles the props for the `essentials_compass_hydrated` event.
 *
 * `shared` is deliberately three-valued:
 *   • omitted — this branch never read shared context, so both broker props are
 *     left off the event. "Missing" then honestly means "not applicable".
 *   • null    — we read the broker and it held no compass.
 *   • object  — the `compass` slice the broker held.
 *
 * Collapsing the first two into a single null is what made an earlier event
 * impossible to verify: there was no way to tell a silent bug from a branch
 * that never had the data to report.
 *
 * @param {Object} input
 * @param {string} input.source   - one of HYDRATION_SOURCES
 * @param {string} input.reason   - which branch within that source won
 * @param {boolean} input.authed  - whether a user was signed in
 * @param {Array} input.answers   - the answers the hydrate resolved
 * @param {Array} input.selected  - the selected topic ids it resolved
 * @param {Object|null} [input.shared] - the broker's compass slice, if read
 */
export function buildHydrationEvent({
  source, reason, authed, answers, selected, shared,
} = {}) {
  const props = {
    source: HYDRATION_SOURCES.includes(source) ? source : "unknown",
    reason,
    authed: !!authed,
    answer_count: Array.isArray(answers) ? answers.length : 0,
    selected_count: Array.isArray(selected) ? selected.length : 0,
  };
  if (shared !== undefined) {
    const a = shared && typeof shared === "object" ? shared.a : null;
    const carried = a && typeof a === "object" ? Object.keys(a).length : 0;
    props.had_shared_payload = carried > 0;
    props.shared_answer_count = carried;
    // Compass publishes `n` — what was in scope before its cap — so truncation
    // is derivable here. A publisher too old to send it is NOT the same fact as
    // a payload that was not truncated, so an absent or non-numeric count omits
    // both props rather than defaulting to false.
    const n = shared && typeof shared === "object" ? shared.n : undefined;
    if (typeof n === "number" && Number.isFinite(n)) {
      props.shared_scope_count = n;
      props.shared_truncated = n > carried;
    }
  }
  return props;
}

// ─── Guest verdict bridge utilities ──────────────────────────────────────────

/** localStorage key for guest verdict cache */
export const GUEST_VERDICTS_KEY = "guestVerdicts";

/**
 * Saves guest verdicts to localStorage.
 * @param {Object} verdicts - { [quote_id]: 'agreed' | 'disagreed' }
 */
export function saveGuestVerdicts(verdicts) {
  localStorage.setItem(GUEST_VERDICTS_KEY, JSON.stringify(verdicts));
}

/**
 * Reads guest verdicts from localStorage.
 * Returns { [quote_id]: 'agreed' | 'disagreed' } or null if missing/invalid.
 */
export function loadGuestVerdicts() {
  try {
    const raw = localStorage.getItem(GUEST_VERDICTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Removes guest verdict cache from localStorage.
 */
export function clearGuestVerdicts() {
  localStorage.removeItem(GUEST_VERDICTS_KEY);
}

// ─── Cross-subdomain address bridge (ev-context) ──────────────────────────────
// Written by essentials/src/pages/Results.jsx after a successful address search.
// Read by CompassV2 InlinePoliticianPicker for state pre-selection.
// Backed by the ev-context broker (https://ev-context.empowered.vote) under the
// top-level `address` key: { addr: string, state: string, ts: epoch ms }.
// 30-day staleness check is enforced at read time by callers as needed.

/**
 * Saves the user's last-searched address to ev-context for cross-subdomain
 * sharing. Other EV apps (compass, read-rank, etc.) pick this up live via
 * evContext.subscribe().
 *
 * Always writes the guest top-level `address` slice for back-compat. When a
 * `userId` is supplied (authed user, 260426-mc5), additionally mirrors into
 * the userId-stamped authed slice so cross-subdomain hydration for that user
 * is namespaced and won't leak across user switches.
 *
 * @param {string} addr   - Full formatted address string
 * @param {string} state  - USPS 2-letter state code (e.g. 'IN', 'CA')
 * @param {string=} userId - Optional authed user id; when present, also writes authed slice
 */
export function saveUserAddress(addr, state, userId) {
  if (!state || typeof state !== 'string') return;
  // Also clear the legacy .empowered.vote cookie if any device still has it
  // from a prior visit — prevents stale cookie data from out-living the broker write.
  try {
    document.cookie = 'evUserAddress=; domain=.empowered.vote; path=/; max-age=0; SameSite=Lax; Secure';
  } catch { /* noop */ }
  const addrPayload = { addr, state, ts: Date.now() };
  // Async, fire-and-forget; broker offline is non-fatal but means the write is lost.
  import('@empoweredvote/ev-ui').then(({ evContext }) => {
    evContext.get().then((current) => {
      const next = { ...(current || {}), address: addrPayload };
      evContext.set(next).catch(() => {});
    }).catch(() => {});
    if (userId) {
      evContext.setAuthedSlice(userId, { address: addrPayload }).catch(() => {});
    }
  }).catch(() => {});
}

/**
 * Async read of the cross-subdomain address bridge from ev-context.
 * Returns { addr, state } | null. Honors a 30-day TTL.
 *
 * When `userId` is provided (260426-mc5), prefers the userId-stamped authed
 * slice and falls back to the guest slice on miss / mismatch.
 */
export async function loadUserAddressFromContext({ ttlMs = 30 * 24 * 60 * 60 * 1000, userId } = {}) {
  try {
    const { evContext } = await import('@empoweredvote/ev-ui');
    if (userId) {
      const slice = await evContext.getAuthedSlice(userId);
      const a = slice && slice.address;
      if (a && typeof a.addr === 'string' && typeof a.state === 'string') {
        if (!a.ts || Date.now() - a.ts <= ttlMs) {
          return { addr: a.addr, state: a.state };
        }
      }
    }
    const shared = await evContext.get();
    const a = shared && shared.address;
    if (!a || typeof a.addr !== 'string' || typeof a.state !== 'string') return null;
    if (a.ts && Date.now() - a.ts > ttlMs) return null;
    return { addr: a.addr, state: a.state };
  } catch {
    return null;
  }
}

/**
 * Clears the cross-subdomain address from ev-context. Also nukes the legacy
 * .empowered.vote cookie in case it's still present from before the migration.
 */
export async function clearUserAddress() {
  try {
    document.cookie = 'evUserAddress=; domain=.empowered.vote; path=/; max-age=0; SameSite=Lax; Secure';
  } catch { /* noop */ }
  try {
    const { evContext } = await import('@empoweredvote/ev-ui');
    const current = await evContext.get();
    if (current && current.address) {
      const next = { ...current };
      delete next.address;
      await evContext.set(next);
    }
  } catch { /* noop */ }
}

/**
 * Fetches the authenticated user's verdicts from the backend.
 * Returns { [quote_id]: 'agreed' | 'disagreed' } shape.
 * Returns {} on error or non-ok response.
 * Must only be called inside an authRes.ok guard.
 */
export async function fetchUserVerdicts() {
  try {
    const res = await apiFetch('/compass/verdicts');
    if (!res || !res.ok) return {};
    const list = await res.json(); // [{ quote_id, supported, rank, session_size, ... }]
    const map = {};
    for (const item of list) {
      map[item.quote_id] = item.supported === true ? 'agreed' : 'disagreed';
    }
    return map;
  } catch {
    return {};
  }
}

// ─── Local Lens preset ────────────────────────────────────────────────────────

/**
 * The 8 curated topic UUIDs that define the Local Lens preset.
 * Order matches the user-approved sequence:
 * Housing, Homelessness, Residential Zoning, Civil Rights,
 * Public Safety Approach, Local Immigration Enforcement,
 * Economic Development Incentives, Transportation Priorities
 */
export const LOCAL_LENS_TOPICS = [
  '669cac97-66a6-4087-b036-936fbe62efb3', // Housing
  '4938766b-b45a-46e3-93bd-b8b30651271a', // Homelessness
  'd4f18138-a2e0-4110-b925-7387d9d0d16d', // Residential Zoning
  '0bc588c6-39e1-4084-b5de-cac909b8b762', // Civil Rights
  'e9ebefcd-c496-45e8-b816-a79f8442ba85', // Public Safety Approach
  'b9ccee94-ad96-4f10-b655-889d8e5abe92', // Local Immigration Enforcement
  'eb3d1247-0de1-4b7f-baec-7259861efd53', // Economic Development Incentives
  'ba59337e-30e2-4aba-a39a-426b3366eb27', // Transportation Priorities
];

/** localStorage keys for Local Lens state */
export const LOCAL_LENS_ACTIVE_KEY = 'ev:localLensActive';
export const LOCAL_LENS_SNAPSHOT_KEY = 'ev:localLensSnapshot';

/**
 * Judicial Lens — 8 topics for judges, DAs, and public defenders.
 * Mirrors JUDICIAL_LENS.topicIds in EV-CompassV2/src/lib/lenses.js.
 */
export const JUDICIAL_LENS_TOPICS = [
  '1fab5edf-6151-4da0-9704-a7f2113ba54c', // Bail & Pretrial
  '9d45acaf-1ba4-4cb8-95e1-5ed985223b91', // Court Access
  '9db07b16-1076-4b7d-ad89-ebe7b51f4336', // Criminal Justice
  'e5e48f0e-8f3a-40e1-8080-889fea389603', // Government Deference
  '448b1c9a-b6f3-42b8-8f39-d3bbb5bfa9ee', // Interpretation
  'c267e137-0ff9-4e7d-9d13-e3cea1756cd0', // Jail Capacity
  '6674d87e-999d-433a-aab7-3f626f59fd5f', // Legal Transparency
  'abb99d95-cbb1-4617-8f8b-f220ef6028ca', // Prosecution
];

/**
 * Federal Lens — 8 issues most U.S. House & Senate members and candidates have answered.
 * Mirrors FEDERAL_LENS.topicIds in EV-CompassV2/src/lib/lenses.js. Offline fallback;
 * live source is GET /compass/lenses.
 */
export const FEDERAL_LENS_TOPICS = [
  'e8dad4a8-eb93-4931-91f5-d8fb5d7dd529', // Healthcare
  'f7e5678d-dadd-4556-a2fc-446e24642ceb', // Taxes
  '4e2c69ce-591e-4197-9cd5-7aceff79d390', // Immigration
  'af2fdfd6-02c4-49df-b09c-cf8536f4773f', // Abortion
  'f1e44d66-5d27-4b51-b54f-b7ace86f6a3c', // Climate Change
  '44905f3b-e105-4f6c-afc7-5d223813dbac', // Deportation
  'cab61e8a-64fe-4bbd-bc08-fe9914d0091b', // Medicare/aid
  'a22215c3-6693-4bc2-b248-01aebba14570', // Fossil Fuels
];

/**
 * Persists Local Lens activation state and pre-lens snapshot to localStorage.
 * @param {boolean} isActive
 * @param {{ selectedTopics: string[], invertedSpokes: object } | null} snapshot
 */
export function saveLocalLensState(isActive, snapshot) {
  try {
    localStorage.setItem(LOCAL_LENS_ACTIVE_KEY, isActive ? 'true' : 'false');
    if (snapshot) {
      localStorage.setItem(LOCAL_LENS_SNAPSHOT_KEY, JSON.stringify(snapshot));
    } else {
      localStorage.removeItem(LOCAL_LENS_SNAPSHOT_KEY);
    }
  } catch { /* storage unavailable — non-fatal */ }
}

/**
 * Reads Local Lens state from localStorage.
 * @returns {{ active: boolean, snapshot: { selectedTopics: string[], invertedSpokes: object } | null }}
 */
export function loadLocalLensState() {
  try {
    const active = localStorage.getItem(LOCAL_LENS_ACTIVE_KEY) === 'true';
    const raw = localStorage.getItem(LOCAL_LENS_SNAPSHOT_KEY);
    return { active, snapshot: raw ? JSON.parse(raw) : null };
  } catch {
    return { active: false, snapshot: null };
  }
}

// ─── Lens metadata, calibration, and persisted-selection helpers ────────────

/**
 * Per-lens display metadata fallback (name/description/color) — mirrors
 * EV-CompassV2's LOCAL_LENS/FEDERAL_LENS/JUDICIAL_LENS objects verbatim.
 * This is the offline fallback; the live source of truth is GET /compass/lenses.
 */
export const LENS_FALLBACKS = [
  {
    key: 'local',
    name: 'Local Lens',
    description: '8 questions most local candidates have already answered',
    color: '#5A9A6E',
    topicIds: LOCAL_LENS_TOPICS,
    autoDistrictTypes: ['LOCAL', 'LOCAL_EXEC', 'COUNTY', 'SCHOOL'],
  },
  {
    key: 'federal',
    name: 'Federal Lens',
    description: '8 issues most U.S. House & Senate members and candidates have answered',
    color: '#1E3A5F',
    topicIds: FEDERAL_LENS_TOPICS,
    autoDistrictTypes: ['NATIONAL_EXEC', 'NATIONAL_UPPER', 'NATIONAL_LOWER'],
  },
  {
    key: 'judicial',
    name: 'Judicial Lens',
    description: '8 questions for judicial and DA candidates',
    color: '#C2440A',
    topicIds: JUDICIAL_LENS_TOPICS,
    autoDistrictTypes: ['JUDICIAL', 'NATIONAL_JUDICIAL'],
  },
];

/** Default fallback color used when an API-supplied lens color is missing or invalid. */
const DEFAULT_LENS_COLOR = '#94A3B8';

/** Matches #RGB or #RRGGBB hex colors only. */
const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * Returns `color` only when it is a valid #RGB/#RRGGBB hex string; otherwise
 * returns `fallback`. Guards against non-hex/injection strings (e.g.
 * `javascript:alert(1)`, `url(...)`) from reaching an inline style (T-204-02).
 */
export function sanitizeLensColor(color, fallback = DEFAULT_LENS_COLOR) {
  return typeof color === 'string' && HEX_COLOR_RE.test(color) ? color : fallback;
}

/** Title-cases a lens key (e.g. 'federal' -> 'Federal') for use as a name fallback. */
function titleCaseKey(key) {
  return String(key || '')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Normalizes a GET /compass/lenses API row into a defensive, render-safe shape.
 * Mirrors EV-CompassV2's lenses.js normalizeApiLens (name/description/color/icon
 * + array-coerced topicIds/autoDistrictTypes), plus hex color sanitization.
 */
export function normalizeApiLens(l) {
  return {
    key: l?.key,
    name: l?.name || titleCaseKey(l?.key),
    description: l?.description || '',
    color: sanitizeLensColor(l?.color),
    icon: l?.icon,
    topicIds: Array.isArray(l?.topicIds) ? l.topicIds : [],
    autoDistrictTypes: Array.isArray(l?.autoDistrictTypes) ? l.autoDistrictTypes : [],
  };
}

/**
 * The accent for user-authored lenses.
 *
 * Deliberately NOT #7C3AED, the violet EV-CompassV2 gives them. That hex already
 * means "needs calibration" on this app's chip borders (LensChipRow), so reusing
 * it here would make an uncalibrated custom lens indistinguishable from a
 * calibrated one. Teal is the app's own accent token, distinct from Best Match
 * coral / federal navy / local green / judicial rust, and LensChipRow's
 * lightenForDark handles it in dark mode with no special case.
 */
export const USER_LENS_COLOR = '#00657C';

/**
 * Normalizes a GET /compass/my-lenses row into the same render-safe shape the
 * chip row already consumes for editorial lenses.
 *
 * inform.compass_user_lenses stores identity, not presentation — there is no
 * colour or icon column — so both are supplied here rather than defaulted from
 * an absent field. `color` is assigned, never read from the row: it reaches an
 * inline style, and a closed door is worth more than a trusted absence.
 */
export function normalizeUserLens(l) {
  return {
    key: l?.key,
    name: l?.name || titleCaseKey(l?.key),
    description: l?.description || '',
    color: USER_LENS_COLOR,
    icon: 'tag',
    topicIds: Array.isArray(l?.topicIds) ? l.topicIds : [],
    autoDistrictTypes: [],
    isUser: true,
    // Editorial's recalibration prompts for this lens, reduced to a count — the
    // chip shows a marker, the explanation lives on Compass.
    flagCount: Array.isArray(l?.needsRecalibration) ? l.needsRecalibration.length : 0,
  };
}

/**
 * Combines editorial and user lenses into the single array the switcher renders.
 *
 * 🔴 AN EDITORIAL KEY ALWAYS WINS A COLLISION. Every lookup downstream is
 * `.find(l => l.key === activeLensKey)` — first match wins — so a user row
 * sharing a key would silently retarget an editorial chip. The server restricts
 * user keys to /^u_[a-z0-9]{4,32}$/, which should make this unreachable; the
 * check is here because the chip row is a shared key namespace and that property
 * should hold structurally, not because validation elsewhere is trusted.
 */
export function mergeLenses(editorialLenses, userLenses) {
  const editorial = Array.isArray(editorialLenses) ? editorialLenses : [];
  const user = Array.isArray(userLenses) ? userLenses : [];

  const out = [];
  const seen = new Set();
  for (const lens of [...editorial, ...user]) {
    const key = lens?.key;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(lens);
  }
  return out;
}

/**
 * Drops topic ids a lens still names but the topic set no longer contains.
 *
 * Not cosmetic: isLensCalibrated thresholds on min(8, topicIds.length), so a
 * lens holding a retired topic asks for one more answer than it can ever
 * receive and never lights up. Pruning restores the honest threshold.
 *
 * ⚠ An empty/absent `knownTopicIds` returns the lenses UNTOUCHED. Topics load
 * asynchronously, and pruning against a not-yet-loaded set would empty every
 * lens on first render — which the same threshold then reads as a lens needing
 * zero answers. Absence of the topic list is not evidence a topic is gone.
 */
export function pruneLensTopics(lenses, knownTopicIds) {
  const list = Array.isArray(lenses) ? lenses : [];
  const known = Array.isArray(knownTopicIds) ? knownTopicIds : [];
  if (known.length === 0) return list;

  const knownSet = new Set(known.map(String));
  return list.map((lens) => {
    const topicIds = Array.isArray(lens?.topicIds) ? lens.topicIds : [];
    const kept = topicIds.filter((id) => knownSet.has(String(id)));
    return kept.length === topicIds.length ? lens : { ...lens, topicIds: kept };
  });
}

/**
 * A lens is "calibrated" (ready/LIT) once the user has answered (value > 0)
 * at least min(8, lens.topicIds.length) of its topics (Req 4).
 * Custom/"Best Match" readiness (>=3 answers) is decided by the caller — this
 * function is only for named lenses that carry a topicIds array.
 */
export function isLensCalibrated(lens, userAnswers) {
  const topicIds = Array.isArray(lens?.topicIds) ? lens.topicIds : [];
  if (topicIds.length === 0) return false;
  const idSet = new Set(topicIds.map(String));
  const answered = Array.isArray(userAnswers) ? userAnswers : [];
  let count = 0;
  for (const a of answered) {
    if (a && a.value > 0 && idSet.has(String(a.topic_id))) count += 1;
  }
  return count >= Math.min(8, topicIds.length);
}

/** localStorage keys for the persisted lens selection (Req 11). */
export const LENS_SELECTION_KEY = 'ev:compassLens';
export const LENS_PENDING_KEY = 'ev:compassLensPending';

/**
 * Static per-tab default lens keys for the four-tab officials view (Req CMP-02).
 * 'education' has no LENS_FALLBACKS entry yet (scaffolding-only, Phase 209 deferred) —
 * resolveTabLens degrades that to 'custom' generically via its missing-lens check.
 */
export const TAB_DEFAULTS = {
  representatives: 'custom',
  educators: 'education',
  judges: 'judicial',
};

/**
 * Resolves the compass lens key that should be active for a given people-tab —
 * an explicitly-remembered pick (tabMemory[tabKey]) takes precedence over the
 * tab's static default (TAB_DEFAULTS[tabKey]); either way, the resolved candidate
 * must be a real, calibrated lens present in `lenses` or it degrades to 'custom'
 * (Best Match) so the switcher/chip row always has a valid, lit key (T-210-01).
 * Pure — composes isLensCalibrated (defined just above) rather than re-deriving
 * its readiness threshold, and adds no localStorage/sessionStorage of its own.
 * @param {string} tabKey
 * @param {Record<string, string>} tabMemory
 * @param {Array<{key: string, topicIds?: string[]}>} lenses
 * @param {Array<{topic_id: string, value: number}>} userAnswers
 * @returns {string} a lens key guaranteed to exist in `lenses`, or 'custom'
 */
export function resolveTabLens(tabKey, tabMemory, lenses, userAnswers) {
  const candidate = tabMemory?.[tabKey] ?? TAB_DEFAULTS[tabKey] ?? 'custom';
  if (candidate === 'custom') return 'custom';
  const lens = (lenses || []).find((l) => l.key === candidate);
  if (!lens || !isLensCalibrated(lens, userAnswers)) return 'custom';
  return candidate;
}

/**
 * Persists the user's explicitly-selected lens key.
 * @param {string} key
 */
export function saveLensSelection(key) {
  try {
    localStorage.setItem(LENS_SELECTION_KEY, key);
  } catch { /* storage unavailable — non-fatal */ }
}

/**
 * Reads the persisted lens selection, validated against a set of known keys.
 * Falls back to 'custom' (Best Match) when the stored value is missing or is
 * not one of `knownKeys` (T-204-01 — never trust a persisted key blindly).
 * @param {string[]} knownKeys
 * @returns {string}
 */
export function loadLensSelection(knownKeys) {
  try {
    const stored = localStorage.getItem(LENS_SELECTION_KEY);
    const known = Array.isArray(knownKeys) ? knownKeys : [];
    return stored && known.includes(stored) ? stored : 'custom';
  } catch {
    return 'custom';
  }
}

/**
 * Persists a "pending calibration" lens key — set right before the user is
 * routed out to compass.empowered.vote for a specific lens, so the app can
 * auto-select that lens on return (D-12) once it reflects as calibrated.
 * @param {string} key
 */
export function saveLensPending(key) {
  try {
    localStorage.setItem(LENS_PENDING_KEY, key);
  } catch { /* storage unavailable — non-fatal */ }
}

/**
 * Reads the pending-calibration lens key, or null if none is set.
 * @returns {string|null}
 */
export function loadLensPending() {
  try {
    return localStorage.getItem(LENS_PENDING_KEY) || null;
  } catch {
    return null;
  }
}

/** Clears the pending-calibration lens key. */
export function clearLensPending() {
  try {
    localStorage.removeItem(LENS_PENDING_KEY);
  } catch { /* storage unavailable — non-fatal */ }
}

// ─── Shared spoke-selection algorithm ────────────────────────────────────────

/**
 * Pure function: computes which topic IDs to display as compass spokes.
 *
 * Used by CompassCard (profile page) and MiniCompass (elections tile).
 * Extracted from CompassCard.jsx §2 spoke-selection algorithm so both
 * components stay in lockstep without code duplication.
 *
 * @param {object} params
 * @param {string[]}  params.selectedTopics   - Topic UUIDs from user calibration (may exceed maxSpokes — capped internally)
 * @param {Array}     params.userAnswers       - [{ topic_id, value }, ...] — any value counts
 * @param {Array}     params.polAnswers        - [{ topic_id, value }, ...] — null/undefined safe
 * @param {Array}     params.scopedTopics      - Topic objects already filtered by districtScope
 * @param {number}    [params.maxSpokes=8]     - Hard cap on displayed spokes (default 8)
 * @param {boolean}   [params.localLensActive=false] - When true, preferredIds = LOCAL_LENS_TOPICS
 *
 * Best Match (Req 9): when neither an explicit `lensTopicIds` nor `localLensActive`
 * is set and the user has `selectedTopics`, candidates = topics both sides answered,
 * within scope. If more than `maxSpokes` such candidates exist, the user's own
 * selectedTopics (both-answered, in-scope) come first in selectedTopics order, then
 * remaining slots are filled from the other both-answered in-scope topics ordered by
 * descending |userValue - polValue| (biggest disagreement first), ties broken by
 * `scopedTopics` display order. The explicit-lens and localLensActive branches, and
 * the no-preferred-set fallback, are unaffected by this fill pass.
 *
 * @returns {{
 *   displayTopicIds: string[],
 *   replacedSpokes: { [short_title]: boolean },
 *   hasEnoughSpokes: boolean,
 * }}
 */
export function computeDisplaySpokes({
  selectedTopics,
  userAnswers,
  polAnswers,
  scopedTopics,
  maxSpokes = 8,
  localLensActive = false,
  lensTopicIds = null,
}) {
  // Fast path: no politician answers or no scoped topics
  if (!polAnswers || scopedTopics.length === 0) {
    return { displayTopicIds: [], replacedSpokes: {}, hasEnoughSpokes: false };
  }

  // Build answer sets — String() coercion is defensive (UUIDs but kept from original)
  const polAnsweredSet = new Set(polAnswers.filter((a) => a.value > 0).map((a) => String(a.topic_id)));
  const userAnsweredSet = new Set(userAnswers.map((a) => String(a.topic_id)));

  const displayTopicIds = [];
  // No auto-substitution: spokes are driven strictly by the chosen topic set
  // (Local Lens topics when the lens is on, or the user's selected compass when off).
  // replacedSpokes is kept in the return shape for API compatibility but stays empty.
  const replacedSpokes = {};

  const inScope = new Set(scopedTopics.map((t) => String(t.id)));

  // The preferred set defines exactly which topics to compare on:
  //   • Local Lens ON  → the curated local-issue topics.
  //   • Local Lens OFF → the user's own selected/regular compass topics.
  // Each candidate is shown only when BOTH the user and the politician answered it
  // and it's within the provided scope. When too few overlap, the caller renders the
  // "not enough shared topics" state — that is the intended, honest outcome.
  let preferredIds = null;
  // True only for the "Best Match" (custom overlap) case: no explicit lens, local
  // lens off, and the user has a selected compass — this is the sole branch the
  // Req 9 biggest-disagreement fill pass applies to.
  const isBestMatchCase =
    !(lensTopicIds && lensTopicIds.length > 0) &&
    !localLensActive &&
    !!(selectedTopics && selectedTopics.length > 0);

  if (lensTopicIds && lensTopicIds.length > 0) {
    // Explicit lens (e.g. Federal) — its curated topic set defines the spokes.
    preferredIds = lensTopicIds.slice(0, maxSpokes);
  } else if (localLensActive) {
    preferredIds = LOCAL_LENS_TOPICS.slice(0, maxSpokes);
  } else if (selectedTopics && selectedTopics.length > 0) {
    // Cap at maxSpokes — post-calibration bug can set all 36 topics as selected.
    preferredIds = selectedTopics.slice(0, maxSpokes);
  }

  const chosen = new Set();

  if (preferredIds !== null) {
    for (const id of preferredIds) {
      const sid = String(id);
      if (
        !chosen.has(sid) &&
        inScope.has(sid) &&
        userAnsweredSet.has(sid) &&
        polAnsweredSet.has(sid)
      ) {
        chosen.add(sid);
        displayTopicIds.push(sid);
      }
      if (displayTopicIds.length >= maxSpokes) break;
    }
  } else {
    // No preferred set at all (e.g. lens off and the user has no selected topics):
    // fall back to every bilaterally-answered in-scope topic so something renders.
    for (const t of scopedTopics) {
      const sid = String(t.id);
      if (userAnsweredSet.has(sid) && polAnsweredSet.has(sid)) {
        displayTopicIds.push(sid);
      }
      if (displayTopicIds.length >= maxSpokes) break;
    }
  }

  // Best Match fill pass (Req 9): the compass-first collection above may leave
  // room under maxSpokes — fill remaining slots from other both-answered,
  // in-scope candidates, biggest disagreement first, ties by scopedTopics order.
  if (isBestMatchCase && displayTopicIds.length < maxSpokes) {
    const userValueById = new Map(userAnswers.map((a) => [String(a.topic_id), a.value]));
    const polValueById = new Map(
      polAnswers.filter((a) => a.value > 0).map((a) => [String(a.topic_id), a.value])
    );

    const remaining = [];
    scopedTopics.forEach((t, idx) => {
      const sid = String(t.id);
      if (chosen.has(sid) || !userAnsweredSet.has(sid) || !polAnsweredSet.has(sid)) return;
      const diff = Math.abs((userValueById.get(sid) ?? 0) - (polValueById.get(sid) ?? 0));
      remaining.push({ sid, diff, idx });
    });

    remaining.sort((a, b) => (b.diff !== a.diff ? b.diff - a.diff : a.idx - b.idx));

    for (const candidate of remaining) {
      if (displayTopicIds.length >= maxSpokes) break;
      chosen.add(candidate.sid);
      displayTopicIds.push(candidate.sid);
    }
  }

  const hasEnoughSpokes = displayTopicIds.length >= 3;

  return { displayTopicIds, replacedSpokes, hasEnoughSpokes };
}

/**
 * Compute a new invertedSpokes map after applying Stance Max or Stance Min.
 *
 * Works from each topic's own number of stances (five when none are loaded).
 * Max: spokes in the inner half are flipped outward (display ≤ 2 of five, ≤ 2 of four).
 * Min: spokes in the outer half are flipped inward (display ≥ 4 of five, ≥ 3 of four).
 * The middle stance of an odd count is always left untouched.
 * Stored answer values are never modified — only the inversion state changes.
 *
 * Formula: displayValue = isInverted ? (count + 1 - storedValue) : storedValue
 */
export function computeStanceSpokes(direction, userAnswers, allTopics, invertedSpokes) {
  const newMap = { ...invertedSpokes };
  for (const answer of userAnswers) {
    const v = Number(answer.value);
    if (!v) continue;
    const topic = allTopics.find(t => t.id === answer.topic_id);
    if (!topic?.short_title) continue;
    const short = topic.short_title;
    const isInv = !!newMap[short];
    const count = topic.stances?.length || 5;
    const inner = Math.floor(count / 2);
    const display = isInv ? (count + 1 - v) : v;
    if (direction === 'max' && display <= inner) newMap[short] = !isInv;
    else if (direction === 'min' && display >= count + 1 - inner) newMap[short] = !isInv;
  }
  return newMap;
}
