import {
  accountsApiBase,
  createAccessTokenHolder,
  purgeStoredTokens,
  takeHashToken,
  signOutSession,
} from '@empoweredvote/ev-ui/session';

export const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/+$/, '')}/api`
  : '/api';

export const AUTH_HUB_URL = 'https://accounts.empowered.vote';

/**
 * ⚠ THE ACCESS TOKEN IS KEPT IN MEMORY ONLY (security audit F6-04).
 *
 * It used to live in localStorage as `ev_token`, where any script on the page
 * could copy it. The accounts API keeps the session in an httpOnly cookie that
 * no script can read, and `/api/auth/session` trades it for a fresh token. So
 * this page asks the cookie on load and on a 401, and stores nothing.
 *
 * Local dev: the `/api` proxy in vite.config.js stores that cookie for
 * localhost, and "Sign in" opens the local copy of the sign-in page
 * (`/dev-sign-in`, src/main.jsx). No setup.
 */
export const LEGACY_TOKEN_KEYS = ['ev_token'];

// The session check goes to the same API as every other call: VITE_API_URL when
// a build sets it, otherwise the dev proxy (dev) or the live API (build).
const SESSION_API_BASE = import.meta.env.VITE_API_URL
  ? API_BASE
  : accountsApiBase(import.meta.env.DEV);

export const session = createAccessTokenHolder({ apiBase: SESSION_API_BASE });

let ready = null;

/**
 * Start-up, once per page: delete what older builds stored, strip any
 * `#access_token=` from the address without using it, then ask the cookie.
 * Every caller shares the one check.
 * @returns {Promise<'authenticated' | 'signed_out' | 'unavailable'>}
 */
export function initAuth() {
  ready ??= (async () => {
    purgeStoredTokens(LEGACY_TOKEN_KEYS);
    // Audit F6-05: never accept a token from the address. A fragment carries no proof of who
    // put it there, so a link holding someone else's token would sign the visitor into that
    // account. Strip it (so it does not stay in the address bar, history or analytics) and
    // sign in from the cookie only.
    takeHashToken();
    return (await session.refresh()).status;
  })();
  return ready;
}

/** For tests: forget the start-up check. */
export function resetAuthForTests() {
  ready = null;
  session.clear();
}

export function getToken() {
  return session.get();
}

export function clearToken() {
  session.clear();
}

export function setToken(token) {
  session.set(token);
}

/** The sign-in page: the real one in production, the local copy in dev. */
export function loginUrl(returnUrl = window.location.href) {
  const redirectParam = encodeURIComponent(returnUrl);
  return import.meta.env.DEV
    ? `/dev-sign-in?redirect=${redirectParam}`
    : `${AUTH_HUB_URL}/login?redirect=${redirectParam}`;
}

export function redirectToLogin(returnUrl = window.location.href) {
  window.location.href = loginUrl(returnUrl);
}

/** Ends the session: the accounts API clears its cookie, then memory is cleared. */
export async function signOut() {
  await signOutSession({ apiBase: SESSION_API_BASE, accessToken: getToken() });
  session.clear();
}

const send = (path, options, token) =>
  fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

/**
 * A 401 on a request that carried a token: ask the cookie for a new token and
 * retry once. Returns the retry, or null when the cookie could not help
 * (`signedOut` says whether the session check answered "no session").
 */
async function refreshAndRetry(path, options) {
  const refreshed = await session.refresh();
  if (refreshed.status !== 'authenticated') {
    return { res: null, signedOut: refreshed.status === 'signed_out' };
  }
  const retry = await send(path, options, refreshed.accessToken);
  return { res: retry, signedOut: false };
}

/**
 * Authenticated fetch. A 401 first asks the cookie for a new token and retries
 * once. Only a real "no session" answer from the session check signs the
 * visitor out and sends them to sign in (as does a 401 on a request that had
 * no token, unchanged). If the session check itself fails (server down,
 * offline), or a fresh token still gets a 401, the token is kept and this
 * returns null.
 */
export async function apiFetch(path, options = {}) {
  await initAuth();
  const token = getToken();
  const res = await send(path, options, token);
  if (res.status !== 401) return res;

  if (token) {
    const { res: retry, signedOut } = await refreshAndRetry(path, options);
    if (retry) return retry.status === 401 ? null : retry;
    // The session check failed (server down, offline): stay signed in.
    if (!signedOut) return null;
  }

  clearToken();
  redirectToLogin();
  return null;
}

/**
 * Fetch that works signed in or out. Sends the token when there is one; a 401
 * on a signed-in request asks the cookie for a new token and retries once.
 * Never redirects; returns the response either way.
 */
export async function publicFetch(path, options = {}) {
  await initAuth();
  const token = getToken();
  const res = await send(path, options, token);
  if (res.status !== 401 || !token) return res;
  const { res: retry } = await refreshAndRetry(path, options);
  return retry ?? res;
}
