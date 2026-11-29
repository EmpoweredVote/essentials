// One page of a council member's roll-call votes (the profile's voting record table).

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/+$/, '')}/api`
  : '/api';

export const COUNCIL_VOTES_PAGE = 25;

/** Resolves to the API's `{ votes, total, yes_total, no_total, absent_total }`. Rejects on an HTTP error. */
export async function fetchCouncilVotes(politicianId, { offset = 0, filter = 'ALL' } = {}) {
  const voteParam = filter !== 'ALL' ? `&vote=${filter}` : '';
  const res = await fetch(
    `${API_BASE}/campaign-finance/politician/${politicianId}/council-votes?limit=${COUNCIL_VOTES_PAGE}&offset=${offset}${voteParam}`,
  );
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}
