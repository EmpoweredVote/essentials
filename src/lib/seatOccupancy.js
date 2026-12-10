/**
 * seatOccupancy — is this row a person, or an empty seat?
 *
 * PURE LOGIC. No JSX, no DOM, no fetch, so the decision is testable without a browser —
 * the same reason seatTransition.js exists beside it.
 *
 * 🔴 READ `seat_status`, NEVER `is_vacant`. They are different questions and they disagree,
 * in BOTH directions, and the API says so in terms (essentialsService.ts, the `seat_status`
 * field doc, and "The `is_vacant` trap" in EV-Accounts' backend/migrations/CLAUDE.md):
 *
 *   · `is_vacant` is a CACHED FLAG on the office. Some offices carry a current term while
 *     still flagged vacant — rendering those off the flag hides a sitting officeholder
 *     behind an empty card.
 *   · Some genuinely empty seats were never flagged at all — rendering those off the flag
 *     shows a card with no name on it instead of saying the seat is empty.
 *
 * `seat_status` is derived at read time from whether a holder actually resolved
 * (`row.id ? 'held' : 'vacant'`), so it answers the question a renderer actually has.
 *
 * 🔑 THIS IS ALSO WHAT MAKES A VACANCY ARRIVE ON ITS OWN DATE. A seat whose term_end has
 * passed stops resolving a holder by date comparison alone, with nothing written and nothing
 * deployed, so the card flips on the morning it should. The cached flag cannot do that: no
 * trigger fires merely because the calendar advanced. Caching "current" is the mistake the
 * whole temporal model (ADR 0002) exists to avoid.
 *
 * The flag is still load-bearing UPSTREAM — the address-search filter ends
 * `AND (p.is_active = true OR o.is_vacant = true)`, so it is what keeps a vacant seat in the
 * result set at all. It decides whether the row is SENT; this decides how it READS.
 */

/**
 * @param {object} pol a politician/seat row from the API
 * @returns {boolean} true when the row describes an empty seat rather than a person
 */
export function isSeatVacant(pol) {
  if (!pol) return false;
  // Back-compat: not every endpoint sent seat_status when this was written. Where it is
  // absent the cached flag is the only signal there is.
  if (pol.seat_status === undefined || pol.seat_status === null) return !!pol.is_vacant;
  return pol.seat_status === 'vacant';
}
