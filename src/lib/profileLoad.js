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
 * The top of the profile: the person, their active election, the judicial record (legal offices only) and
 * the record in office. `politician` is the pending fetchPolitician(id), shared with loadProfileSections.
 * Rejects only when the person cannot be loaded.
 */
export async function loadProfileCore(id, politician) {
  const [pol, elections, judicialRecord, record] = await Promise.all([
    politician,
    fetchElections(id),
    fetchJudicialRecord(id),
    fetchFullRecord(id).catch((err) => {
      console.error(`Record in office failed to load for ${id}:`, err);
      return null;
    }),
  ]);
  const isLegal = isLegalOffice(pol);
  return {
    id,
    pol,
    activeElection: (elections || []).find((e) => e.is_active && !e.withdrawn) || null,
    judicialRecord: isLegal ? judicialRecord : null,
    isLegal,
    record,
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
