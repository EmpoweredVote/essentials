// One request per key for the life of the tab. The app shell and a page that both need the same
// reference data (compass topics, the compass list, lenses) then share one request instead of each
// sending its own. A rejected request is forgotten, so the next caller tries again.

const requests = new Map();

export function sharedRequest(key, load) {
  if (!requests.has(key)) {
    const request = Promise.resolve().then(load);
    request.catch(() => requests.delete(key));
    requests.set(key, request);
  }
  return requests.get(key);
}

/** For tests: forget every stored request. */
export function clearSharedRequests() {
  requests.clear();
}
