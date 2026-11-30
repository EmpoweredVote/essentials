import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';

/**
 * Security audit F6-04: Essentials kept the visitor's access token in
 * localStorage (`ev_token`), where any script on the page could copy it. It
 * now keeps it in memory and restores it from the accounts API's httpOnly
 * cookie (`/api/auth/session`).
 *
 * Each start-up test plants a recognisable token in every place the old code
 * could get one (both storage areas, the address, the session reply)
 * and then reads every value in both storage areas. The first assertion of the
 * first test is the positive control: the scan does see a planted value.
 *
 * The test environment is node (no jsdom): `window`, both storage areas and
 * `fetch` are small stubs below.
 */

const SECRET = 'AT-SECRET-must-never-be-stored';

function fakeStorage() {
  const m = new Map();
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    clear: () => m.clear(),
  };
}

function fakeWindow(href) {
  const location = {};
  const go = (url) => {
    const u = new URL(url, 'http://localhost:5173');
    Object.assign(location, { href: u.href, origin: u.origin, pathname: u.pathname, search: u.search, hash: u.hash });
  };
  go(href);
  return {
    location,
    history: { replaceState: (_s, _t, url) => go(url) },
  };
}

function storedValues() {
  const out = [];
  for (const store of [localStorage, sessionStorage]) {
    for (let i = 0; i < store.length; i++) out.push(store.getItem(store.key(i)) ?? '');
    out.push(store.getItem('ev_token') ?? '');
  }
  return out;
}
const holdsSecret = () => storedValues().some((v) => v.includes(SECRET));

const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

let routes;
let fetchMock;

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('localStorage', fakeStorage());
  vi.stubGlobal('sessionStorage', fakeStorage());
  vi.stubGlobal('window', fakeWindow('http://localhost:5173/results'));
  routes = [
    (url) => (url.endsWith('/auth/session') ? json(200, { access_token: SECRET, refresh_token: 'RT' }) : undefined),
    (url) => (url.endsWith('/account/me') ? json(200, { id: 'user-1', display_name: 'Ada' }) : undefined),
  ];
  fetchMock = vi.fn(async (input, init) => {
    const url = String(input);
    for (const r of routes) {
      const res = r(url, init);
      if (res instanceof Error) throw res;
      if (res) return res;
    }
    return json(404, {});
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const loadAuth = () => import('./auth');
const sessionCalls = () => fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/auth/session'));

describe('Essentials keeps the access token out of browser storage (audit F6-04)', () => {
  it('restores the session from the cookie, deletes the old stored token and stores nothing', async () => {
    localStorage.setItem('ev_token', SECRET);
    sessionStorage.setItem('ev_token', SECRET);
    expect(holdsSecret()).toBe(true); // positive control: the scan sees a planted token

    // Only functions the old module also had, so this test fails on the old
    // code for what it does (the token stays in storage), not for a missing name.
    const auth = await loadAuth();
    const res = await auth.publicFetch('/account/me');
    expect(res.ok).toBe(true);
    expect(auth.getToken()).toBe(SECRET);
    expect(holdsSecret()).toBe(false);
    expect(localStorage.getItem('ev_token')).toBeNull();
    expect(sessionStorage.getItem('ev_token')).toBeNull();
  });

  it('refuses a token in the address (audit F6-05)', async () => {
    window.history.replaceState(null, '', `/results?q=1#access_token=${SECRET}`);
    routes.unshift((url) => (url.endsWith('/auth/session') ? json(401, {}) : undefined));
    const auth = await loadAuth();
    expect(await auth.initAuth()).toBe('signed_out');
    await auth.publicFetch('/account/me');
    expect(auth.getToken()).toBeNull();
    const sentSecret = fetchMock.mock.calls.some(([, init]) => JSON.stringify(init?.headers ?? {}).includes(SECRET));
    expect(sentSecret).toBe(false);
    expect(window.location.hash).toBe('');
    expect(window.location.search).toBe('?q=1');
    expect(holdsSecret()).toBe(false);
  });

  it('runs one shared session check, with credentials, however many callers ask', async () => {
    const auth = await loadAuth();
    await Promise.all([auth.initAuth(), auth.initAuth(), auth.publicFetch('/compass/topics'), auth.apiFetch('/essentials/politicians/1')]);
    expect(sessionCalls()).toHaveLength(1);
    expect(sessionCalls()[0][1]?.credentials).toBe('include');
  });

  it('a 401 gets a new token from the cookie and retries, storing nothing', async () => {
    const auth = await loadAuth();
    await auth.publicFetch('/account/me'); // start-up
    auth.setToken('stale');
    routes.unshift((url, init) => {
      if (!url.endsWith('/thing')) return undefined;
      return init?.headers?.Authorization === `Bearer ${SECRET}` ? json(200, { ok: true }) : json(401, {});
    });
    const res = await auth.apiFetch('/thing');
    expect(res?.status).toBe(200);
    expect(auth.getToken()).toBe(SECRET);
    expect(window.location.pathname).toBe('/results'); // no sign-in redirect

    auth.setToken('stale-again');
    const pub = await auth.publicFetch('/thing');
    expect(pub.status).toBe(200);
    expect(holdsSecret()).toBe(false);
  });

  it('a server error from the session check does NOT sign the visitor out', async () => {
    const auth = await loadAuth();
    await auth.publicFetch('/account/me'); // start-up
    auth.setToken('still-good');
    routes.unshift((url) => (url.endsWith('/auth/session') ? json(503, {}) : undefined));
    routes.unshift((url) => (url.endsWith('/thing') ? json(401, {}) : undefined));
    expect(await auth.apiFetch('/thing')).toBeNull();
    expect(auth.getToken()).toBe('still-good');
    expect(window.location.pathname).toBe('/results'); // no sign-in redirect
  });

  it('a network failure on the session check (the 60s poll) does NOT sign the visitor out', async () => {
    const auth = await loadAuth();
    await auth.publicFetch('/account/me'); // start-up
    auth.setToken('still-good');
    routes.unshift((url) => (url.endsWith('/auth/session') ? new TypeError('Failed to fetch') : undefined));
    const result = await auth.session.refresh();
    expect(result.status).toBe('unavailable');
    expect(auth.getToken()).toBe('still-good');
  });

  it('a real "no session" answer signs the visitor out and sends them to sign in', async () => {
    const auth = await loadAuth();
    await auth.publicFetch('/account/me'); // start-up
    auth.setToken('revoked');
    routes.unshift((url) => (url.endsWith('/auth/session') ? json(401, {}) : undefined));
    routes.unshift((url) => (url.endsWith('/thing') ? json(401, {}) : undefined));
    expect(await auth.apiFetch('/thing')).toBeNull();
    expect(auth.getToken()).toBeNull();
    expect(window.location.href).toContain('/dev-sign-in?redirect=');
  });

  it('sign-out clears the cookie on the accounts API, then memory', async () => {
    const auth = await loadAuth();
    await auth.publicFetch('/account/me'); // start-up
    await auth.signOut();
    const call = fetchMock.mock.calls.find(([u]) => String(u).endsWith('/auth/logout'));
    expect(call?.[1]).toMatchObject({ method: 'POST', credentials: 'include' });
    expect(call?.[1]?.headers?.Authorization).toBe(`Bearer ${SECRET}`);
    expect(auth.getToken()).toBeNull();
  });
});

// ── No signed-out flash ───────────────────────────────────────────────────
// The header's account menu (which holds "Sign in") must not render until the
// start-up sign-in check has finished.
let headerProps;
let compassState;
vi.mock('@empoweredvote/ev-ui', () => ({
  Header: (props) => { headerProps = props; return null; },
  SiteFooter: () => null,
}));
vi.mock('../contexts/CompassContext', () => ({ useCompass: () => compassState }));
vi.mock('../hooks/useTheme', () => ({ useTheme: () => ({ isDark: false }) }));
vi.mock('../components/ThemeToggle', () => ({ ThemeToggle: () => null }));

describe('Layout shows no signed-out menu before the sign-in check (audit F6-04)', () => {
  const render = async () => {
    const { Layout } = await import('../components/Layout');
    headerProps = undefined;
    renderToString(<Layout />);
    return headerProps;
  };
  const labels = (menu) => (menu?.items ?? []).map((i) => i.label);

  it('renders no account menu while the check is running', async () => {
    compassState = { isLoggedIn: false, userName: null, logout: () => {}, authChecked: false };
    const props = await render();
    expect(props).toBeDefined();
    expect(props.profileMenu).toBeUndefined();
  });

  it('shows "Sign in" once the check says signed out', async () => {
    compassState = { isLoggedIn: false, userName: null, logout: () => {}, authChecked: true };
    expect(labels((await render()).profileMenu)).toContain('Sign in');
  });

  it('shows the account menu once the check says signed in', async () => {
    compassState = { isLoggedIn: true, userName: 'Ada', logout: () => {}, authChecked: true };
    const menu = (await render()).profileMenu;
    expect(menu.label).toBe('Ada');
    expect(labels(menu)).toContain('Sign out');
    expect(labels(menu)).not.toContain('Sign in');
  });
});
