import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { fetchPolitician } from '../lib/api';
import { loadProfileCore, loadProfileSections, compassKind } from '../lib/profileLoad';
import { useCompass } from '../contexts/CompassContext';
import { API_ORIGIN } from '../lib/apiOrigin';
import { fetchPoliticianQuotes } from '../components/CategorizedStances';
import { arrivingNote, buildSeatTransition, CASES } from '../lib/seatTransition';
import SeatTransition from '../components/SeatTransition';
import { shouldRender as transitionShouldRender } from '../components/SeatTransition';
import { PoliticianProfile } from '@empoweredvote/ev-ui';
import { Layout } from '../components/Layout';
import CompassCard from '../components/CompassCard';
import JudicialCompassSection from '../components/JudicialCompassSection';
import BarEvaluationSection from '../components/BarEvaluationSection';
import CampaignFinanceSection from '../components/CampaignFinance/CampaignFinanceSection';
import VotingRecordSection from '../components/VotingRecord/VotingRecordSection';
import RecordCard from '../components/RecordGuide/RecordCard';
import LegiScanAttribution from '../components/LegiScanAttribution';
import LegalDonorActivitySection from '../components/LegalDonorActivitySection';
import { getSeatBallotStatus } from '../utils/ballotStatus';
import { formatTermEnd } from '../utils/termDates';
import { useTheme } from '../hooks/useTheme';
import { stripSocials } from '../lib/stripSocials';
import { resultsBackTarget } from '../lib/backToResults';

function formatElectionDateFull(dateStr) {
  if (!dateStr) return '';
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T12:00:00` : dateStr;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

const SECTIONS_WAIT_MS = 2000;

function Profile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isDark } = useTheme();

  const { stancesIndexLoading, authChecked, compassDataLoaded } = useCompass();

  // The profile appears once, whole: the top (person, election, record in office) and the sections below
  // it are requested together when the page opens, and nothing shows until they are in. A section still
  // loading SECTIONS_WAIT_MS after the top is ready stops holding the page and loads in place instead.
  const [core, setCore] = useState(null);
  const [sections, setSections] = useState(null);
  const [waitedOut, setWaitedOut] = useState(null);
  const [shown, setShown] = useState(null);

  useEffect(() => {
    if (!id) return undefined;
    let live = true;
    const politician = fetchPolitician(id);
    loadProfileCore(id, politician)
      .catch((err) => {
        console.error(err);
        return { id, pol: {}, activeElection: null, judicialRecord: null, isLegal: false, record: null, lateRecord: null };
      })
      .then((c) => { if (live) setCore(c); });
    loadProfileSections(id, politician, { warmQuotes: () => fetchPoliticianQuotes(id, API_ORIGIN) })
      .then((s) => { if (live) setSections(s); });
    return () => { live = false; };
  }, [id]);

  const coreReady = Boolean(core && core.id === id);
  useEffect(() => {
    if (!coreReady) return undefined;
    const timer = setTimeout(() => setWaitedOut(id), SECTIONS_WAIT_MS);
    return () => clearTimeout(timer);
  }, [coreReady, id]);

  // 🔴 WITHOUT THIS THE DEADLINE WOULD BE A NEW WAY TO LOSE THE RECORD, NOT A FIX.
  // loadProfileCore stops waiting on a stalled record (RECORD_DEADLINE_MS) so the page can appear
  // at all, and hands the still-running request back as `lateRecord`. Dropping it on the floor here
  // would trade a blank page for a profile that silently has no record in office. It lands in place,
  // which is the same bargain SECTIONS_WAIT_MS already makes for the sections below.
  const lateRecord = coreReady ? core.lateRecord : null;
  useEffect(() => {
    if (!lateRecord) return undefined;
    let live = true;
    lateRecord.then((record) => {
      // Match on the promise, not the id: a second visit to the same person must not be overwritten.
      if (live) setCore((c) => (c && c.lateRecord === lateRecord ? { ...c, record, lateRecord: null } : c));
    });
    return () => { live = false; };
  }, [lateRecord]);

  // The compass card also reads the shared compass state: which people have stances, and the visitor's own compass.
  const compassReady = !stancesIndexLoading && authChecked && compassDataLoaded;
  const sectionsReady = Boolean(sections && sections.id === id) && (compassReady || (coreReady && compassKind(core.pol) === 'none'));
  // Fixed when the page first shows, so a section never receives its data after it has started loading itself.
  if (coreReady && (sectionsReady || waitedOut === id) && shown?.id !== id) {
    setShown({ id, sections: sectionsReady ? sections : null });
  }
  const loadingProfile = !(shown && shown.id === id && coreReady);
  const { pol = {}, activeElection = null, judicialRecord = null, isLegal: isLegalPolitician = false, record = null } =
    loadingProfile ? {} : core;
  const preloaded = (!loadingProfile && shown.sections) || {};

  return (
    <Layout>
    <div className="ev-soft min-h-screen bg-[var(--ev-bg-light)] dark:bg-ev-navy">

      <main className="w-full px-4 sm:px-8 lg:px-12 py-4 sm:py-8">
        {loadingProfile ? (
          <div className="flex justify-center items-center py-24">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-[var(--ev-teal)] border-t-transparent" />
          </div>
        ) : (
          <>
          <PoliticianProfile
            // Committee seats show in the record section below, with the rest of the record.
            politician={pol.is_judicial ? stripSocials(pol) : { ...stripSocials(pol), committees: [] }}
            imageFocalPoint={(() => {
              const defaultImg = pol.images?.find((img) => img.type === 'default');
              const img = defaultImg || pol.images?.[0];
              return img?.focal_point || undefined;
            })()}
            onBack={() => navigate(resultsBackTarget(searchParams.get('q')))}
            backLabel={
              (sessionStorage.getItem('ev:fromView') === 'elections')
                ? 'Elections'
                : 'Representatives'
            }
            banner={(() => {
              // ADR 0003: a seat whose holder cannot cast a floor vote MUST NOT be shown as an
              // ordinary one. Territory/DC delegates, DC's shadow senators and Maine's tribal
              // representatives all sit here. Rendered ABOVE and IN ADDITION TO the ballot banner
              // rather than instead of it — this is a permanent fact about the seat, not a
              // seasonal one, and it must never lose a race with an election notice.
              const powers = pol.voting_powers || 'full';
              // 🔴 CC_0458/CC_0460: the seat this person is ARRIVING into. 136 people hold a
              // future term and no current seat, so every office field above is null for them
              // and this page rendered as though they were nobody -- while being exactly the
              // page a voter reaches by clicking the incoming name on an address result.
              // 🔴 THE OPPOSITE QUESTION TO arrivingNote, AND BOTH CAN BE TRUE AT ONCE.
              // arrivingNote answers "what is this person about to hold"; this answers "who is
              // about to hold the seat they sit in now". A council member elected mayor has both.
              //
              // 🔴 buildSeatTransition, NOT buildTransitionModel. The group model needs sibling
              // rows to spread a multi-seat race across, and this route returns ONE person --
              // `seat_group` is null on every person-rooted read (verified live 2026-12-09, and
              // ev-accounts #2033 leaves it null there on purpose). buildTransitionModel would
              // fall straight through to NONE; the per-seat builder is the whole of what this
              // page can answer.
              const transition = buildSeatTransition(pol);
              const transitionBlock = transitionShouldRender(transition) ? (
                <div
                  style={{
                    borderLeft: '4px solid #00657c',
                    backgroundColor: isDark ? '#0a1f24' : '#f2fafb',
                    borderRadius: '0 8px 8px 0',
                    padding: '12px 16px',
                    marginTop: '16px',
                    fontFamily: "'Manrope', sans-serif",
                  }}
                >
                  <SeatTransition model={transition} inset />
                </div>
              ) : null;

              const arriving = arrivingNote(pol);
              const arrivingNoteBlock = arriving ? (
                <div
                  style={{
                    borderLeft: '4px solid #00657c',
                    backgroundColor: isDark ? '#0a1f24' : '#f2fafb',
                    borderRadius: '0 8px 8px 0',
                    padding: '12px 16px',
                    marginTop: '16px',
                    fontFamily: "'Manrope', sans-serif",
                  }}
                >
                  <p style={{ margin: 0, fontWeight: 700, fontSize: '15px', color: isDark ? '#59b0c4' : '#00657c' }}>
                    {arriving}
                  </p>
                </div>
              ) : null;

              const repNote = powers !== 'full' && pol.representation_note ? (
                <div
                  style={{
                    borderLeft: '4px solid #00657c',
                    backgroundColor: isDark ? '#0a1f24' : '#f2fafb',
                    borderRadius: '0 8px 8px 0',
                    padding: '12px 16px',
                    marginTop: '16px',
                    fontFamily: "'Manrope', sans-serif",
                  }}
                >
                  <p style={{ margin: 0, fontWeight: 700, fontSize: '15px', color: isDark ? '#59b0c4' : '#00657c' }}>
                    {powers === 'non_voting' ? 'Cannot vote on the floor' : 'Committee votes only'}
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', lineHeight: 1.5, color: isDark ? '#cbd5e0' : '#4a5568' }}>
                    {pol.representation_note}
                  </p>
                </div>
              ) : null;

              // When this seat is next decided. The API has carried term_end
              // and term_date_precision all along; this page read term_end
              // only as an input to getSeatBallotStatus and drew none of it.
              // Deliberately QUIET — neutral, not one of the tinted notice
              // colours above — because the end of a term is a standing fact
              // about the seat, not an alert competing with the successor block.
              //
              // 🔴 THE TERM START IS NOT SHOWN, ON PURPOSE. 880 of ~4,700
              // seated rows hold a TENURE start where a term start belongs,
              // 347 of the 429 sitting US House members among them, and
              // nothing on the wire separates the two shapes. Rendering it
              // would have claimed Maxine Waters is serving a 36-year term.
              // The full reasoning, and what would have to change to undo
              // this, is in src/utils/termDates.js — read it before adding
              // pol.term_start here.
              //
              // ⚠ The precision argument is load-bearing: without it a
              // year-precision row would print an invented day.
              //
              // Shown in EVERY branch below, including alongside a dated
              // handover: "Term ends · Dec 13, 2026" agrees with "leaves
              // office Dec 13" rather than contradicting it. It is the ballot
              // HEURISTIC that had to yield to a known next term, not the
              // stored dates.
              const termEnd = formatTermEnd(pol.term_end, pol.term_date_precision);
              const termBlock = termEnd ? (
                <div
                  style={{
                    borderLeft: `4px solid ${isDark ? '#4a5568' : '#cbd5e0'}`,
                    backgroundColor: isDark ? '#1a202c' : '#f7fafc',
                    borderRadius: '0 8px 8px 0',
                    padding: '12px 16px',
                    marginTop: '16px',
                    fontFamily: "'Manrope', sans-serif",
                  }}
                >
                  <p style={{ margin: 0, fontWeight: 700, fontSize: '13px', letterSpacing: '0.02em', color: isDark ? '#a0aec0' : '#718096' }}>
                    {termEnd.label}
                  </p>
                  <p style={{ margin: '2px 0 0', fontSize: '15px', color: isDark ? '#e2e8f0' : '#2d3748' }}>
                    {termEnd.value}
                  </p>
                </div>
              ) : null;

              // 🔴 A KNOWN NEXT TERM OUTRANKS THE "ON THE BALLOT" HEURISTIC, WHICH IS A GUESS.
              // getSeatBallotStatus falls back to "term ends within a year" when the DB carries
              // no future primary or general date. Karen Bass measured live 2026-12-09: term_end
              // 2026-12-13, both election dates empty, so the fallback fired and her page read
              // "This seat is on the ballot - Open seat" while the race was decided and her
              // successor takes office in five days. Shown together the page contradicts itself.
              // A dated term in office_next_term is a recorded fact; the fallback is arithmetic
              // on a term end. The fact wins.
              // ⚠ Only the DATED cases suppress it. A RESULT_* case is an election result that
              // may still be reversed in the canvass and carries no term date, so a seat still
              // genuinely on the ballot must keep saying so.
              const knowsNextTerm =
                transition.case === CASES.DATED_HANDOVER || transition.case === CASES.DATED_REELECTION;
              const ballotStatus = knowsNextTerm
                ? null
                : getSeatBallotStatus(pol.term_end, pol.term_date_precision, pol.next_primary_date, pol.next_general_date);

              if (ballotStatus) {
                return (
                  <>
                  {arrivingNoteBlock}
                  {transitionBlock}
                  {repNote}
                  {termBlock}
                  <div
                    style={{
                      borderLeft: '4px solid #f6ad55',
                      backgroundColor: isDark ? '#2d1f0a' : '#fffaf0',
                      borderRadius: '0 8px 8px 0',
                      padding: '12px 16px',
                      marginTop: '16px',
                      fontFamily: "'Manrope', sans-serif",
                    }}
                  >
                    <p style={{ margin: 0, fontWeight: 700, fontSize: '15px', color: isDark ? '#f3d89a' : '#2d3748' }}>
                      This seat is on the ballot
                    </p>
                    <p style={{ margin: '4px 0 0', fontSize: '13px', color: isDark ? '#b8a07a' : '#718096' }}>
                      {activeElection
                        ? `Incumbent is seeking reelection${activeElection.election_date ? ` · Election: ${formatElectionDateFull(activeElection.election_date)}` : ''}`
                        : 'Open seat'}
                    </p>
                  </div>
                  </>
                );
              }

              if (activeElection) {
                return (
                  <>
                  {arrivingNoteBlock}
                  {transitionBlock}
                  {repNote}
                  {termBlock}
                  <div
                    style={{
                      borderLeft: '4px solid #fed12e',
                      backgroundColor: isDark ? '#1f1a06' : '#fffef5',
                      borderRadius: '0 8px 8px 0',
                      padding: '12px 16px',
                      marginTop: '16px',
                      fontFamily: "'Manrope', sans-serif",
                    }}
                  >
                    <p style={{ margin: 0, fontWeight: 700, fontSize: '15px', color: isDark ? '#fde68a' : '#2d3748' }}>
                      Candidate for {activeElection.position_name || pol.office_title}
                    </p>
                    {activeElection.election_date && (
                      <p style={{ margin: '4px 0 0', fontSize: '13px', color: isDark ? '#a38a50' : '#718096' }}>
                        Election: {formatElectionDateFull(activeElection.election_date)}
                      </p>
                    )}
                  </div>
                  </>
                );
              }

              return (
                <>
                  {arrivingNoteBlock}
                  {transitionBlock}
                  {repNote}
                  {termBlock}
                </>
              );
            })()}
            // The record card below replaces ev-ui's built-in summary, in the record page's voter-guide style.
            legislativeSummary={null}
            judicialRecord={judicialRecord}
            politicianId={id}
            onNavigateToRecord={(href) => navigate(href)}
            darkMode={isDark}
            contactBadges
            brandMarks
          />

          {!pol.is_judicial && <RecordCard politicianId={id} pol={pol} record={record} />}

          <div className="mt-3 mb-1">
            <Link to={`/politician/${id}/citations`} className="inline-flex items-center min-h-[44px] text-sm text-[var(--ev-teal)] dark:text-ev-teal-light hover:underline">
              View sources &amp; evidence &rarr;
            </Link>
          </div>

          {(() => {
            // Plan C: explicit treatment for offices where compass doesn't apply
            const engagement = pol.policy_engagement_level || 'full';

            // Administrative offices — no compass comparison applies
            if (engagement === 'none') {
              return (
                <section className="mt-8">
                  <h2 className="text-2xl font-bold mb-4" style={{ fontFamily: "'Manrope', sans-serif" }}>
                    Compass &amp; Issues
                  </h2>
                  <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 text-center">
                    <p className="text-gray-600 dark:text-gray-300" style={{ fontSize: '15px', lineHeight: 1.6, margin: 0 }}>
                      This is an administrative office — it doesn't take policy positions,
                      so no compass comparison applies. See the role description and contact
                      information above.
                    </p>
                  </div>
                </section>
              );
            }

            // Derive compass scope from district_type for topic filtering
            const districtScope = (() => {
              const dt = pol.district_type || '';
              if (dt === 'LOCAL' || dt === 'LOCAL_EXEC' || dt === 'COUNTY') return 'local';
              if (dt.startsWith('STATE_')) return 'state';
              if (dt === 'JUDICIAL' || dt === 'NATIONAL_JUDICIAL') return 'judicial';
              if (dt.startsWith('NATIONAL_')) return 'federal';
              return null; // cross-cutting / unknown — show all topics
            })();

            // Route judicial profiles to JudicialCompassSection; all others get CompassCard
            if (districtScope === 'judicial') {
              return (
                <JudicialCompassSection
                  officeTitle={pol.office_title || ''}
                  politicianId={id}
                />
              );
            }

            // Default: render the existing CompassCard
            return (
              <CompassCard
                politicianId={id}
                preloaded={preloaded.compass}
                politicianName={pol.first_name ? `${pol.first_name} ${pol.last_name}` : ''}
                politicianTitle={pol.office_title || ''}
              />
            );
          })()}
          <BarEvaluationSection judicialRecord={judicialRecord} />
          {isLegalPolitician && <LegalDonorActivitySection politicianId={id} preloaded={preloaded.legalDonor} />}
          <div className="mt-6">
            <CampaignFinanceSection politicianId={id} preloaded={preloaded.finance} politicianName={pol.first_name ? `${pol.first_name} ${pol.last_name}` : ''} />
          </div>
          <div className="mt-6">
            <VotingRecordSection politicianId={id} preloaded={preloaded.councilVotes} />
          </div>
          <LegiScanAttribution bills={record?.bills} votes={record?.votes} />
          </>
        )}
      </main>
    </div>
    </Layout>
  );
}

export default Profile;
