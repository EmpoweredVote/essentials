/**
 * Can this race be shown? A race with candidates can. An empty one can only when it carries a
 * published filing window, which says the seat is confirmed and nobody has filed yet. Without
 * one, "no candidates" may only mean we have not loaded them.
 */
export function isShowableRace(race) {
  return (race?.candidates || []).length > 0 || Boolean(race?.filing_closes);
}

/**
 * Where a race stands in its filing window, or null when it has none.
 * Compares calendar days in the reader's own timezone; both filing days are inclusive.
 *
 * @returns {'before'|'open'|'closed'|null}
 */
export function filingPhase(race, now = new Date()) {
  if (!race?.filing_closes) return null;
  const pad = (n) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  if (today > race.filing_closes) return 'closed';
  if (race.filing_opens && today < race.filing_opens) return 'before';
  return 'open';
}

/**
 * Merge every upcoming election for an address into a single ballot.
 *
 * A voter's ballot is split across several election records (city, county, state,
 * federal). Surfacing only one record silently dropped whole levels — e.g. an LA
 * address returns the county general and the statewide/federal general as two
 * separate records on the same day, and only the first used to survive. This merges
 * them so every level shows together.
 *
 * Rules:
 *  - Consider only elections dated today or later ("upcoming").
 *  - Merge all upcoming elections' races into one list.
 *  - After it, list the most recent past GENERAL election, marked `is_past`, for as long
 *    as the API serves it. With nothing upcoming, the most recent past election of any
 *    type is listed. Records that share its date are merged, as the upcoming ones are.
 *  - An election none of whose races can be shown (see isShowableRace) does not count:
 *    otherwise a seeded shell would hide the last real ballot and leave the tab blank.
 *  - A seat that appears in more than one upcoming election (a primary and a general
 *    for the same office) is shown once — the soonest instance, which is the voter's
 *    next action for that seat. Dedupe ACROSS elections only, never within one, so
 *    distinct same-titled races on a single ballot are preserved.
 *  - Each surviving race carries its own election_type/election_date so mixed-date
 *    and primary races still label correctly downstream.
 *
 * The payload has no office_id, so a seat is keyed by district_type + normalized
 * position name, which is stable across a seat's primary and general.
 *
 * @param {Array<object>|null|undefined} elections - raw election records from the API
 * @param {Date} [now=new Date()] - injectable "today", for testing
 * @returns {Array<object>} zero to two synthetic elections ({ election_id, is_past, races, ... })
 */
export function mergeUpcomingBallot(elections, now = new Date()) {
  if (!elections || elections.length === 0) return [];

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const dated = elections.filter((e) => e.election_date && (e.races || []).some(isShowableRace));
  const upcoming = dated
    .filter((e) => new Date(e.election_date + 'T12:00:00') >= today)
    .sort((a, b) => new Date(a.election_date) - new Date(b.election_date));

  const past = dated
    .filter((e) => !upcoming.includes(e))
    .filter((e) => upcoming.length === 0 || e.election_type === 'general')
    .sort((a, b) => new Date(b.election_date) - new Date(a.election_date));
  const lastHeld = past.filter((e) => e.election_date === past[0].election_date);
  const pastBallot = lastHeld.length
    ? [{ ...lastHeld[0], is_past: true, races: lastHeld.flatMap((e) => e.races || []) }]
    : [];

  if (upcoming.length === 0) return pastBallot;

  const seatKeyOf = (r) =>
    `${r.district_type || ''}|${String(r.position_name || '').toLowerCase().trim()}`;

  const seenSeats = new Set();
  const merged = [];
  for (const e of upcoming) {
    const seatsThisElection = new Set();
    for (const race of e.races || []) {
      const seatKey = seatKeyOf(race);
      // Skip only if this seat already came from an EARLIER (sooner) upcoming election.
      if (seenSeats.has(seatKey) && !seatsThisElection.has(seatKey)) continue;
      seatsThisElection.add(seatKey);
      merged.push({
        ...race,
        election_type: race.election_type ?? e.election_type,
        election_date: race.election_date ?? e.election_date,
      });
    }
    for (const k of seatsThisElection) seenSeats.add(k);
  }

  const nearest = upcoming[0];
  return [
    {
      election_id: 'ballot',
      election_type: nearest.election_type,
      election_date: nearest.election_date,
      is_past: false,
      races: merged,
    },
    ...pastBallot,
  ];
}
