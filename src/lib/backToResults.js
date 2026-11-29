// Where a profile's "Back to Representatives / Elections" button goes.
//
// Results.jsx saves the exact results address (path + query) the moment a card
// is clicked. That covers every way of reaching results: a street address
// (?q=...), a place search or browse (?browse_geo_id=...), a ZIP (?zip=...),
// state and federal lists, and coordinates. Before this, the button only knew
// about ?q= searches, so a place search like "Bloomington, IN" sent users home.

const RETURN_KEY = 'ev:resultsReturnTo';

export function rememberResultsPage(location = window.location) {
  try {
    sessionStorage.setItem(RETURN_KEY, `${location.pathname}${location.search}`);
  } catch { /* storage blocked: the fallbacks below still work */ }
}

// fallbackQuery: the profile page's own ?q=, used when nothing was saved.
export function resultsBackTarget(fallbackQuery) {
  const fromView = safeGet('ev:fromView') || 'representatives';
  const saved = safeGet(RETURN_KEY);
  if (saved && saved.startsWith('/results')) return saved;

  const viewParam = fromView === 'elections' ? '&view=elections' : '';
  try {
    const cached = safeGet('ev:results');
    const query = cached && JSON.parse(cached).query;
    if (query) return `/results?q=${encodeURIComponent(query)}${viewParam}`;
  } catch { /* fall through */ }
  if (fallbackQuery) return `/results?q=${encodeURIComponent(fallbackQuery)}${viewParam}`;
  return '/';
}

function safeGet(key) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
