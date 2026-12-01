import { useState, useEffect, useCallback, useRef } from 'react';
import { donorContributionsQuery } from '../../../lib/donorTransactions';

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/+$/, '')}/api`
  : '/api';

/** The cycle the section opens on: this year when even, else last year. */
export function defaultFinanceCycle(now = new Date()) {
  const y = now.getFullYear();
  return String(y % 2 === 0 ? y : y - 1);
}

/** One cycle's summary: `{ summary, updatedAt }`. Throws on an HTTP error. */
export async function fetchFinanceSummary(politicianId, cycle) {
  const res = await fetch(`${API_BASE}/campaign-finance/politician/${politicianId}/summary?cycle=${cycle}`);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }
  const updatedAt = res.headers.get('X-Data-Updated-At');
  return { summary: await res.json(), updatedAt };
}

/**
 * The summary the section opens with: the default cycle, or the newest cycle on file when the default has none
 * (the same switch the section makes). Never throws: `{ id, cycle, summary, updatedAt, error }`.
 */
export async function loadFinanceSummary(politicianId) {
  let cycle = defaultFinanceCycle();
  try {
    let { summary, updatedAt } = await fetchFinanceSummary(politicianId, cycle);
    const cycles = summary?.available_cycles || [];
    if (cycles.length > 0 && !cycles.includes(cycle)) {
      cycle = cycles[0];
      ({ summary, updatedAt } = await fetchFinanceSummary(politicianId, cycle));
    }
    return { id: politicianId, cycle, summary, updatedAt, error: null };
  } catch (err) {
    return { id: politicianId, cycle, summary: null, updatedAt: null, error: err.message };
  }
}

/**
 * useCampaignFinance — fetches campaign finance summary eagerly,
 * and provides lazy contribution loading for the expanded view.
 *
 * @param {string} politicianId  — politician UUID
 * @param {string|null} cycle    — election cycle string (e.g., "2024")
 * @returns {{
 *   summary: object|null,
 *   contributions: object|null,
 *   loading: boolean,
 *   error: string|null,
 *   dataUpdatedAt: string|null,
 *   fetchContributions: (cursor?: string) => void,
 *   fetchMoreContributions: () => void,
 *   fetchDonorContributions: (donorName: string, cursor?: string) => Promise<object>,
 * }}
 */
export function useCampaignFinance(politicianId, cycle, preloaded = null) {
  // `preloaded` (from loadFinanceSummary) is the opening summary, loaded with the rest of the profile.
  const first = preloaded && preloaded.id === politicianId && preloaded.cycle === cycle ? preloaded : null;
  const [summary, setSummary] = useState(first ? first.summary : null);
  const [contributions, setContributions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(first ? first.error : null);
  const [dataUpdatedAt, setDataUpdatedAt] = useState(first ? first.updatedAt : null);
  // The summary the preload already holds; the effect skips fetching it again.
  const preloadedKey = useRef(first ? `${politicianId}|${cycle}` : null);

  // Track end_cursor for pagination
  const endCursorRef = useRef(null);
  // Track the politician currently loaded, so we only clear the summary when the
  // politician changes (not on a cycle change). Keeping the summary across cycle
  // changes avoids the section flashing out while the new cycle loads.
  const loadedPidRef = useRef(politicianId);

  // Fetch summary eagerly on politicianId / cycle change
  useEffect(() => {
    if (!politicianId || !cycle) return;
    if (preloadedKey.current === `${politicianId}|${cycle}`) return;
    preloadedKey.current = null;

    let cancelled = false;
    setLoading(true);
    setError(null);
    if (loadedPidRef.current !== politicianId) {
      setSummary(null);
      loadedPidRef.current = politicianId;
    }
    setContributions(null);
    endCursorRef.current = null;

    (async () => {
      try {
        const { summary: data, updatedAt: freshness } = await fetchFinanceSummary(politicianId, cycle);
        if (!cancelled) {
          setSummary(data);
          if (freshness) setDataUpdatedAt(freshness);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [politicianId, cycle]);

  // Lazy fetch contributions — called only when user expands the card
  const fetchContributions = useCallback(
    async (cursor = null) => {
      if (!politicianId || !cycle) return;

      try {
        const cursorParam = cursor ? `&cursor=${encodeURIComponent(cursor)}` : '';
        const res = await fetch(
          `${API_BASE}/campaign-finance/politician/${politicianId}/contributions?cycle=${cycle}&limit=20${cursorParam}`
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }
        const data = await res.json();

        setContributions((prev) => {
          if (!prev || !cursor) {
            // Initial load or full refresh
            endCursorRef.current = data.page_info?.end_cursor || null;
            return data;
          }
          // Append page
          endCursorRef.current = data.page_info?.end_cursor || null;
          return {
            ...data,
            results: [...(prev.results || []), ...(data.results || [])],
          };
        });
      } catch (err) {
        setError(err.message);
      }
    },
    [politicianId, cycle]
  );

  // Fetch next page using stored end_cursor
  const fetchMoreContributions = useCallback(() => {
    if (endCursorRef.current) {
      fetchContributions(endCursorRef.current);
    }
  }, [fetchContributions]);

  // One page of a single top donor's transactions. Returns the response instead of storing it:
  // the caller keeps each donor's pages apart from the shared list. Throws on HTTP errors.
  const fetchDonorContributions = useCallback(
    async (donorName, cursor = null) => {
      const res = await fetch(
        `${API_BASE}/campaign-finance/politician/${politicianId}/contributions?${donorContributionsQuery(cycle, donorName, cursor)}`
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      return res.json();
    },
    [politicianId, cycle]
  );

  return {
    summary,
    contributions,
    loading,
    error,
    dataUpdatedAt,
    fetchContributions,
    fetchMoreContributions,
    fetchDonorContributions,
  };
}
