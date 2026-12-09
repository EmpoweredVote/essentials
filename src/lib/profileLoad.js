// Everything the politician profile shows, requested at once when the page opens, so the page can appear
// whole instead of section by section. Each section still loads on its own when it is used without this.
import { fetchJudicialRecord, fetchFullRecord, fetchLegalDonorActivity } from './api';
import { apiFetch } from './auth';
import { fetchPoliticianAnswers, fetchResearchStates, sharedLenses, sharedPoliticiansWithStances } from './compass';
import { fetchCouncilVotes } from './councilVotes';
import { loadFinanceSummary } from '../components/CampaignFinance/hooks/useCampaignFinance';

/** Judges, justices and prosecutors: their profile adds the judicial record and legal-donor sections. */
export function isLegalOffice(pol) {
  const title = (pol.office_title || '').toLowerCase();
  return (
    pol.district_type === 'JUDICIAL' ||
    pol.district_type === 'NATIONAL_JUDICIAL' ||
    title.includes('city attorney') ||
    title.includes('district attorney') ||
    title.includes('judge') ||
    title.includes('justice')
  );
}

/** Which compass section the profile shows: 'none' (administrative office), 'judicial', or 'card'. */
export function compassKind(pol) {
  if ((pol.policy_engagement_level || 'full') === 'none') return 'none';
  const dt = pol.district_type || '';
  return dt === 'JUDICIAL' || dt === 'NATIONAL_JUDICIAL' ? 'judicial' : 'card';
}

async function fetchElections(id) {
  try {
    const res = await apiFetch(`/essentials/politicians/${id}/elections`);
    if (!res || !res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

/**
 * How long the record in office may hold the whole page back before the page appears without it.
 *
 * 🔴 NOT A PERFORMANCE BUDGET -- IT IS THE ONLY THING STANDING BETWEEN A STALLED REQUEST AND A
 * BLANK PAGE. Profile.jsx shows a bare spinner until loadProfileCore resolves, and `fetchFullRecord`
 * fans out to six calls, one of them the paginated council record. On essentials CI 2026-12-09 that
 * call took 15,413 ms while every other call on the same profile answered in 28-300 ms, and the
 * page was still a spinner when the journeys gave up at 15 s. A rejection was already survivable
 * (it falls back to null below); a request that never settles was not.
 *
 * ⚠ DO NOT TIGHTEN THIS TOWARD THE 5 s CONTENT BUDGET. A profile opened right after a results page
 * measured 4-7 s on production (see e2e/support.js), so a tighter deadline would start dropping
 * records that were going to load perfectly well. This is the "something is wrong" line, and it
 * sits below the 15 s limit a user is held at, not below the speed we want.
 */
export const RECORD_DEADLINE_MS = 8000;

const TIMED_OUT = Symbol('timed out');

/** `promise`, or TIMED_OUT if it has not settled within `ms`. Never rejects on the deadline path. */
function withDeadline(promise, ms) {
  let timer;
  const deadline = new Promise((resolve) => { timer = setTimeout(() => resolve(TIMED_OUT), ms); });
  return Promise.race([promise.then((value) => { clearTimeout(timer); return value; }), deadline]);
}

/**
 * The top of the profile: the person, their active election, the judicial record (legal offices only) and
 * the record in office. `politician` is the pending fetchPolitician(id), shared with loadProfileSections.
 * Rejects only when the person cannot be loaded.
 *
 * `lateRecord` is the still-running record request when the deadline fired, else null. Giving up on
 * the wait is not giving up on the record: the caller renders the page at once and fills the record
 * in when it lands, the same bargain loadProfileSections already strikes with SECTIONS_WAIT_MS.
 */
export async function loadProfileCore(id, politician) {
  // One request, awaited twice: once against the deadline, and again by the caller if it is late.
  const recordRequest = fetchFullRecord(id).catch((err) => {
    console.error(`Record in office failed to load for ${id}:`, err);
    return null;
  });
  const [pol, elections, judicialRecord, recordOrTimeout] = await Promise.all([
    politician,
    fetchElections(id),
    fetchJudicialRecord(id),
    withDeadline(recordRequest, RECORD_DEADLINE_MS),
  ]);
  const stalled = recordOrTimeout === TIMED_OUT;
  if (stalled) console.warn(`Record in office for ${id} passed ${RECORD_DEADLINE_MS} ms; showing the page without it`);
  const isLegal = isLegalOffice(pol);
  return {
    id,
    pol,
    activeElection: (elections || []).find((e) => e.is_active && !e.withdrawn) || null,
    judicialRecord: isLegal ? judicialRecord : null,
    isLegal,
    record: stalled ? null : recordOrTimeout,
    lateRecord: stalled ? recordRequest : null,
  };
}

/**
 * This person's compass answers and research states, for the compass card. `answers` is null for someone
 * with no stances (the card then shows research rows or nothing). Also waits for the lens list, so the
 * card's lens chips are final when it appears, and starts the quote list through `warmQuotes`.
 * The answers and quotes are requested alongside the list of people with stances, not after it: that
 * list is large and slow, and waiting on it would hold the whole page.
 */
async function loadCompass(id, warmQuotes) {
  const [ids, researchStates, , answers] = await Promise.all([
    sharedPoliticiansWithStances(),
    fetchResearchStates(id),
    sharedLenses(),
    fetchPoliticianAnswers(id).catch(() => []),
    warmQuotes ? warmQuotes() : null,
  ]);
  return { id, answers: ids.includes(String(id)) ? answers : null, researchStates };
}

// The type faces the profile sets text in (see main.jsx). A browser fetches a face only once text uses it,
// so without this they arrive just after the page appears and the text reflows (about 25 px in the record).
const PROFILE_FONTS = ['400 1em Inter', '600 1em Inter', '500 1em Manrope', '600 1em Manrope', '700 1em Manrope'];

/** Resolves once the profile's type faces are loaded (or failed). Never rejects. */
export function loadProfileFonts() {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return Promise.resolve();
  return Promise.all(PROFILE_FONTS.map((f) => document.fonts.load(f).catch(() => null))).then(() => undefined);
}

/**
 * The sections below the record: compass, campaign finance, council votes and legal-donor activity, plus
 * the page's type faces.
 * Each part settles on its own and never rejects; a part that failed comes back so its section can say so
 * or hide, exactly as it does when it loads itself.
 */
export async function loadProfileSections(id, politician, { warmQuotes } = {}) {
  const pol = politician.catch(() => null);
  const [compass, finance, councilVotes, legalDonor] = await Promise.all([
    pol.then((p) => (p && compassKind(p) === 'card' ? loadCompass(id, warmQuotes) : null)),
    loadFinanceSummary(id),
    fetchCouncilVotes(id)
      .then((data) => ({ id, data, error: null }))
      .catch((err) => ({ id, data: null, error: err.message })),
    pol.then((p) => (p && isLegalOffice(p) ? fetchLegalDonorActivity(id).then((data) => ({ id, data })) : null)),
    loadProfileFonts(),
  ]);
  return { id, compass, finance, councilVotes, legalDonor };
}
