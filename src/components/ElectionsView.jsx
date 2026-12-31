import { useEffect, useMemo, useState } from 'react';
import {
  useFloating, useHover, useFocus, useDismiss, useRole, useInteractions,
  FloatingPortal, offset, flip, shift, autoUpdate,
} from '@floating-ui/react';
import { GovernmentBodySection, SubGroupSection, PoliticianCard, CompassKey, useMediaQuery, tierColors } from '@empoweredvote/ev-ui';
import IconOverlay from './IconOverlay';
import MiniCompass from './MiniCompass';
import SectionBanner from './SectionBanner.jsx';
import { getBranch } from '../utils/branchType';
import { getOfficeDescription } from '../utils/officeDescriptions';
import { useCompass } from '../contexts/CompassContext';
import { fetchPoliticianAnswers } from '../lib/compass';
import { buildBannerProps } from '../lib/bannerProps';
import { isShowableRace, filingPhase } from '../lib/ballot';

const COMPASS_URL = import.meta.env.VITE_COMPASS_URL || 'https://compass.empowered.vote';

/** Derive scope-filtered topic pool from a race's districtType */
/** Timezone-safe days-until helper */
/** Seeded shuffle for antipartisan candidate ordering */
function seededShuffle(candidates, seed) {
  const hash = (s) =>
    s.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 0);
  return [...candidates].sort(
    (a, b) => hash(seed + a.candidate_id) - hash(seed + b.candidate_id)
  );
}

/** Format election date: "May 6, 2026" */
/** Word-number mapping for ordinal district names */
const WORD_TO_NUM = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5,
  sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
  eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15,
  sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20,
};

/** Normalize position names for consistent display.
 *  - Strips leading zeros: "District 060" → "District 60"
 *  - Abbreviates federal titles: "United States Representative" → "US Representative"
 *  - Converts ordinal words: "Ninth District" → "District 9"  */
export function cleanPositionName(name) {
  if (!name) return name;
  let cleaned = name;
  // Strip leading zeros from district numbers
  cleaned = cleaned.replace(/District\s+0+(\d+)/gi, 'District $1');
  // Abbreviate federal titles
  cleaned = cleaned.replace(/United States Representative/gi, 'US Representative');
  cleaned = cleaned.replace(/United States Senator/gi, 'US Senator');
  // Convert "Ninth District" → "District 9" (word-form ordinals)
  cleaned = cleaned.replace(
    /,?\s+(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth|Thirteenth|Fourteenth|Fifteenth|Sixteenth|Seventeenth|Eighteenth|Nineteenth|Twentieth)\s+District/gi,
    (_, word) => `, District ${WORD_TO_NUM[word.toLowerCase()]}`
  );
  return cleaned;
}

/** Ordinal suffix: 1 → "1st", 2 → "2nd", 5 → "5th", 11 → "11th". */
function ordinal(n) {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

/**
 * State-qualified, congressional-convention office heading for the blue section title.
 * Only NATIONAL_* and STATE_* offices get reformatted (they were state-less and redundant);
 * Local / County / Judicial / School positions already name their jurisdiction and pass through.
 *   NATIONAL_LOWER → "Louisiana's 5th Congressional District"
 *   NATIONAL_UPPER → "U.S. Senator — Louisiana"
 *   NATIONAL_EXEC  → "President of the United States"
 *   STATE_EXEC     → "Governor of Colorado" / "Lieutenant Governor of Colorado" / "Colorado Attorney General"
 *   STATE_UPPER    → "Colorado State Senate District 14"
 *   STATE_LOWER    → "Colorado State House District 60" (or "State Assembly" where applicable)
 */
export function formatOfficeHeading(cleanedPosition, districtType, stateFull) {
  const pos = cleanedPosition || '';
  const dt = districtType || '';
  const st = stateFull || '';
  const distNum = (pos.match(/District\s+(\d+)/i) || [])[1];

  if (dt === 'NATIONAL_LOWER') {
    if (distNum) return st ? `${st}'s ${ordinal(+distNum)} Congressional District` : `${ordinal(+distNum)} Congressional District`;
    return st ? `${st} At-Large Congressional District` : 'At-Large Congressional District';
  }
  if (dt === 'NATIONAL_UPPER') return st ? `U.S. Senator — ${st}` : 'U.S. Senator';
  if (dt === 'NATIONAL_EXEC') return 'President of the United States';

  if (dt === 'STATE_EXEC') {
    if (/lieutenant governor/i.test(pos)) return st ? `Lieutenant Governor of ${st}` : pos;
    if (/governor/i.test(pos)) return st ? `Governor of ${st}` : pos;
    return st ? `${st} ${pos}` : pos; // Attorney General, Secretary of State, Treasurer, etc.
  }
  if (dt === 'STATE_UPPER') {
    return st ? `${st} State Senate${distNum ? ` District ${distNum}` : ''}` : pos;
  }
  if (dt === 'STATE_LOWER') {
    const chamber = /assembly/i.test(pos) ? 'State Assembly' : 'State House';
    return st ? `${st} ${chamber}${distNum ? ` District ${distNum}` : ''}` : pos;
  }
  return pos; // Local / County / Judicial / School / Other — unchanged
}

/** Long election date for the grey subtitle: "2026-11-03" → "November 3, 2026". */
function formatElectionDateLong(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

/**
 * Heading for one block of the tab. A merged ballot can hold races from several dates; the
 * heading names a date only when every race shares it.
 */
export function electionHeading(election) {
  const dates = new Set((election.races || []).map((r) => r.election_date ?? election.election_date));
  const date = dates.size === 1 ? formatElectionDateLong([...dates][0]) : '';
  if (election.is_past) return { title: 'Past election', date, note: 'This election is over.' };
  return { title: dates.size > 1 ? 'Upcoming elections' : 'Upcoming election', date, note: null };
}

/** What an empty race says, by filing phase. Never claims that nobody filed: we may lag the city. */
export function filingNotice(race, now = new Date()) {
  const opens = formatElectionDateLong(race?.filing_opens);
  const closes = formatElectionDateLong(race?.filing_closes);
  switch (filingPhase(race, now)) {
    case 'before':
      return {
        title: `Candidates can file from ${opens}`,
        body: `Filing closes ${closes}. We will list candidates here after they file.`,
      };
    case 'open':
      return {
        title: `Candidates can file until ${closes}`,
        body: 'We will list candidates here after they file.',
      };
    case 'closed':
      return { title: `Filing closed ${closes}`, body: 'We have not added the candidates yet.' };
    default:
      return null;
  }
}

/** Map district_type to tier name */
function getTier(districtType) {
  if (!districtType) return 'Other';
  if (districtType.startsWith('NATIONAL')) return 'Federal';
  if (districtType.startsWith('STATE')) return 'State';
  return 'Local';
}

/** Derive government body accordion key and sub-group label from a race's position and district type */
function deriveBodyAndSubGroup(positionName, districtType) {
  const pos = positionName || '';
  const dt = districtType || '';

  // Federal — each office is its own body (like Local) to enable per-office ordering
  if (dt.startsWith('NATIONAL')) {
    return { body: pos, subgroup: pos };
  }

  // State — each office is its own body to enable per-office ordering
  if (dt.startsWith('STATE')) {
    return { body: pos, subgroup: pos };
  }

  // Judicial - derive court name from position
  // e.g., "Judge of the Monroe Circuit Court, 10th Judicial Circuit, No. 5"
  //   → body: "Monroe Circuit Court", subgroup: "Judge, Division 5"
  if (dt === 'JUDICIAL') {
    const courtMatch = pos.match(/^(?:Judge of the\s+)?(.+?Court)/i);
    const divisionMatch = pos.match(/No\.\s*(\d+)/i) || pos.match(/Division\s*(\d+)/i) || pos.match(/Seat\s*(\d+)/i);
    const body = courtMatch ? courtMatch[1] : 'Courts';
    const subgroup = divisionMatch ? `Judge, Division ${divisionMatch[1]}` : 'Judge';
    return { body, subgroup };
  }

  // County
  if (dt === 'COUNTY') {
    const countyMatch = pos.match(/^(.+?\s+County)\s+(.+)$/i);
    if (countyMatch) {
      return { body: countyMatch[1], subgroup: countyMatch[2] };
    }
    return { body: pos, subgroup: pos };
  }

  // Local/Township
  if (dt === 'LOCAL' || dt === 'LOCAL_EXEC') {
    const townshipMatch = pos.match(/^(.+?\s+Township)\s+(.+)$/i);
    if (townshipMatch) {
      return { body: townshipMatch[1], subgroup: townshipMatch[2] };
    }
    return { body: pos, subgroup: pos };
  }

  // School
  if (dt === 'SCHOOL') {
    return { body: pos, subgroup: pos };
  }

  return { body: 'Other', subgroup: pos };
}

/** Small ⓘ icon that shows the office's responsibilities on hover */
function RoleInfoTooltip({ description }) {
  const [isOpen, setIsOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    open: isOpen,
    onOpenChange: setIsOpen,
    middleware: [offset(6), flip(), shift({ padding: 6 })],
    whileElementsMounted: autoUpdate,
  });
  const hover = useHover(context);
  const focus = useFocus(context);
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: 'tooltip' });
  const { getReferenceProps, getFloatingProps } = useInteractions([hover, focus, dismiss, role]);

  return (
    <>
      <span
        ref={refs.setReference}
        tabIndex={0}
        aria-label="About this office"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          cursor: 'default',
          opacity: 0.5,
          textTransform: 'none',
          letterSpacing: 'normal',
          lineHeight: 1,
          marginLeft: '3px',
          verticalAlign: 'middle',
        }}
        {...getReferenceProps()}
      >
        <svg width="10" height="10" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
          <rect x="7.25" y="7" width="1.5" height="5" rx="0.75" fill="currentColor" />
          <rect x="7.25" y="4" width="1.5" height="1.5" rx="0.75" fill="currentColor" />
        </svg>
      </span>
      {isOpen && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={{
              ...floatingStyles,
              zIndex: 70,
              background: '#2F3237',
              color: '#EBEDEF',
              padding: '8px 10px',
              borderRadius: '6px',
              fontSize: '13px',
              fontFamily: "'Manrope', sans-serif",
              pointerEvents: 'none',
              maxWidth: '260px',
              lineHeight: 1.45,
              textTransform: 'none',
              letterSpacing: 'normal',
              fontWeight: 400,
            }}
            {...getFloatingProps()}
          >
            {description}
          </div>
        </FloatingPortal>
      )}
    </>
  );
}

export default function ElectionsView({
  elections,
  loading,
  tierFilter = 'All',
  hideWithdrawn = false,
  compassMode = false,
  onCandidateClick,
  isDark = false,
  buildingImageMap = {},
  featureIconMap = {},
  populationMap = {},
  representingCity = null,
  userState = null,
  stateNames = {},
}) {
  const { allTopics, userAnswers: rawUserAnswers, invertedSpokes, politicianIdsWithStances, getEffectiveLens, selectedTopics } = useCompass();
  const userAnswers = useMemo(() => (rawUserAnswers || []).map(a => {
    if (a.topic?.short_title) return a;
    const topic = allTopics.find(t => t.id === a.topic_id);
    return topic ? { ...a, topic } : a;
  }), [rawUserAnswers, allTopics]);
  const isWideForVertical = useMediaQuery('(min-width: 1080px)');
  const isWideForThree = useMediaQuery('(min-width: 1500px)');
  // On phones the 190px side-overlay compass crowds the candidate name off the
  // card. Below this width we stack the compass beneath the card content instead.
  const isMobile = useMediaQuery('(max-width: 767px)');

  // Per-candidate stances cache for compass overlay on the new vertical card.
  const [stancesByPolId, setStancesByPolId] = useState({});
  // Use politician_id (when linked) since stance data is keyed to politicians,
  // not candidates. Some candidates have no politician link (challengers without
  // a record yet) — they simply won't have a stance overlay.
  const visibleCandidateIds = useMemo(() => {
    const ids = new Set();
    if (!elections) return ids;
    for (const el of elections) {
      for (const race of (el.races || [])) {
        for (const c of (race.candidates || [])) {
          if (c.politician_id) ids.add(String(c.politician_id));
        }
      }
    }
    return ids;
  }, [elections]);

  useEffect(() => {
    if (!compassMode) return;
    if (allTopics.length === 0 || visibleCandidateIds.size === 0) return;
    const topicById = new Map(allTopics.map(t => [t.id, t]));
    const targets = [...visibleCandidateIds].filter(id => politicianIdsWithStances.has(id) && !stancesByPolId[id]);
    if (targets.length === 0) return;
    let cancelled = false;
    Promise.all(
      targets.map(id =>
        fetchPoliticianAnswers(id)
          .then(rows => {
            const map = {};
            for (const r of rows) {
              const t = topicById.get(r.topic_id);
              if (t?.short_title) map[t.short_title] = r.value ?? 0;
            }
            return [id, map];
          })
          .catch(() => [id, {}])
      )
    ).then(pairs => {
      if (cancelled) return;
      setStancesByPolId(prev => {
        const next = { ...prev };
        for (const [id, m] of pairs) next[id] = m;
        return next;
      });
    });
    return () => { cancelled = true; };
  }, [compassMode, visibleCandidateIds, allTopics, politicianIdsWithStances]); // eslint-disable-line react-hooks/exhaustive-deps

  // Session seed for stable candidate randomization
  const sessionSeed = useMemo(() => {
    let seed = sessionStorage.getItem('ev:election-seed');
    if (!seed) {
      seed = Math.random().toString(36).substring(2);
      sessionStorage.setItem('ev:election-seed', seed);
    }
    return seed;
  }, []);

  // Pre-process elections: group races by tier → government body → sub-group (position + party)
  const processedElections = useMemo(() => {
    if (!elections || elections.length === 0) return [];

    return elections.map((election) => {
      // Deduplicate races with identical candidate sets (e.g. "LA City Controller" vs
      // "Los Angeles City Controller" — same race from two data sources). Keep the
      // longer (more descriptive) position name when a duplicate is found.
      const dedupedRaces = election.races.reduce((acc, race) => {
        const cands = race.candidates || [];
        const key = cands.map((c) => c.candidate_id).sort().join(',');
        if (!key) { acc.push(race); return acc; }
        const dupIdx = acc.findIndex((r) =>
          (r.candidates || []).map((c) => c.candidate_id).sort().join(',') === key
        );
        if (dupIdx >= 0) {
          if (race.position_name.length > acc[dupIdx].position_name.length) acc[dupIdx] = race;
        } else {
          acc.push(race);
        }
        return acc;
      }, []);

      // Build hierarchy: tier → body → subgroup (position + party)
      const tierMap = {}; // tier → { bodyKey → { races: [] } }

      for (const race of dedupedRaces) {
        // Hide races with no candidates, unless they carry a published filing window. Most
        // election "shells" are seeded ahead of candidate ingestion; a wall of "No candidates"
        // cards is noise (and misleads, since candidates usually do exist but aren't ingested
        // yet). Empty bodies/tiers then never get created, so no empty headers remain.
        if (!isShowableRace(race)) continue;
        const tier = getTier(race.district_type);
        const cleaned = cleanPositionName(race.position_name);
        const { body, subgroup } = deriveBodyAndSubGroup(cleaned, race.district_type);
        // Per-race election context. The address ballot is merged from several election
        // records (city/county/state/federal), so each race carries its own type/date
        // rather than inheriting a single election-level value.
        const electionType = race.election_type ?? election.election_type;
        const electionDate = race.election_date ?? election.election_date;
        const isPrimary = electionType === 'primary';
        const party = isPrimary && race.primary_party ? race.primary_party : null;
        const subgroupKey = party ? `${subgroup}||${party}` : subgroup;
        const subgroupLabel = party ? `${subgroup} — ${party} Primary` : subgroup;

        if (!tierMap[tier]) tierMap[tier] = {};
        if (!tierMap[tier][body]) tierMap[tier][body] = { races: [] };

        tierMap[tier][body].races.push({
          key: subgroupKey,
          label: subgroupLabel,
          party,
          districtType: race.district_type,
          raceId: race.race_id,
          shuffledCandidates: seededShuffle(race.candidates || [], sessionSeed),
          cleanedPosition: cleaned,
          seats: race.seats ?? 1,
          // Non-null while this race's field is an unresolved pre-deadline placeholder;
          // the value is the first date it can be re-verified (provisional_until, the
          // convention from ev-accounts migration 1456). The API clears it on
          // re-verification, never on the calendar.
          provisionalUntil: race.provisional_until ?? null,
          filing_opens: race.filing_opens ?? null,
          filing_closes: race.filing_closes ?? null,
          filingSourceUrl: race.filing_source_url ?? null,
          electionType,
          electionDate,
        });
      }

      // Convert to ordered arrays
      const TIER_ORDER = ['Local', 'State', 'Federal', 'Other'];

      // Body ordering within tiers (same convention as representatives view)
      const bodyOrderScore = (bodyKey, tier) => {
        if (tier === 'Local') {
          const lower = bodyKey.toLowerCase();
          // City races first, ordered by importance to the voter
          if (lower.includes('mayor')) return 0;
          if (lower.includes('council') && !lower.includes('county')) return 1;
          // Other city offices (attorney, controller, clerk, etc.)
          if (!lower.includes('county') && !lower.includes('supervisors') &&
              !lower.includes('township') && !lower.includes('school') &&
              !lower.includes('education') && !lower.includes('court')) return 2;
          // Sub-city bodies
          if (lower.includes('township')) return 4;
          if (lower.includes('school') || lower.includes('education')) return 5;
          if ((lower.includes('county') || lower.includes('supervisors')) && !lower.includes('court')) return 6;
          if (lower.includes('court')) return 7;
          return 3;
        }
        if (tier === 'State') {
          const lower = bodyKey.toLowerCase();
          // Executive
          if (lower.includes('governor') && !lower.includes('lieutenant')) return 0;
          if (lower.includes('lieutenant governor')) return 1;
          if (lower.includes('attorney general')) return 4;
          if (lower.includes('secretary of state')) return 5;
          if (lower.includes('state treasurer')) return 6;
          if (lower.includes('state controller') || lower.includes('state comptroller')) return 7;
          if (lower.includes('state auditor')) return 8;
          if (lower.includes('insurance commissioner')) return 9;
          if (lower.includes('superintendent of public instruction') || lower.includes('superintendent of schools')) return 10;
          // Legislative
          if (lower.includes('state senate') || lower.includes('senate district')) return 2;
          if (lower.includes('assembly') || lower.includes('state house') || lower.includes('state representative')) return 3;
          // Judicial
          if (lower.includes('supreme court')) return 12;
          if (lower.includes('court of appeal') || lower.includes('appellate')) return 13;
          if (lower.includes('judge') || lower.includes('justice') || lower.includes('court')) return 14;
          return 11; // other statewide executive
        }
        if (tier === 'Federal') {
          const lower = bodyKey.toLowerCase();
          if (lower.includes('president')) return 0;
          if (lower.includes('senate') || lower.includes('senator')) return 1;
          if (lower.includes('representative') || lower.includes('house')) return 2;
          return 3;
        }
        return 0;
      };

      const BRANCH_ORDER = { Executive: 0, Legislative: 1, Judicial: 2 };

      const hierarchy = TIER_ORDER
        .filter(tier => tierMap[tier])
        .map(tier => ({
          tier,
          bodies: Object.entries(tierMap[tier])
            .map(([bodyKey, { races }]) => {
              const sortedRaces = races.sort((a, b) => {
                const branchA = getBranch(a.districtType, a.cleanedPosition) ?? 'Legislative';
                const branchB = getBranch(b.districtType, b.cleanedPosition) ?? 'Legislative';
                const bScore = (BRANCH_ORDER[branchA] ?? 1) - (BRANCH_ORDER[branchB] ?? 1);
                if (bScore !== 0) return bScore;
                return a.label.localeCompare(b.label);
              });
              const firstRace = sortedRaces[0];
              const branch = firstRace
                ? getBranch(firstRace.districtType, firstRace.cleanedPosition)
                : null;
              return { key: bodyKey, title: bodyKey, branch, races: sortedRaces };
            })
            .sort((a, b) => {
              // Local tier: use priority score directly (Mayor > Council > Township > County > Court)
              // Branch-first sorting is wrong for Local — it would place Township Exec before City Council
              if (tier !== 'Local') {
                // State/Federal: branch first (Executive → Legislative → Judicial), then by score
                const ba = BRANCH_ORDER[a.branch] ?? 3;
                const bb = BRANCH_ORDER[b.branch] ?? 3;
                if (ba !== bb) return ba - bb;
              }
              const sa = bodyOrderScore(a.key, tier);
              const sb = bodyOrderScore(b.key, tier);
              if (sa !== sb) return sa - sb;
              return a.key.localeCompare(b.key);
            }),
        }));

      return { ...election, hierarchy };
    });
  }, [elections, sessionSeed]);

  const bannerCtx = useMemo(
    () => ({
      representingCity,
      userState,
      stateNames,
      buildingImageMap,
      featureIconMap,
      populationMap,
    }),
    [representingCity, userState, stateNames, buildingImageMap, featureIconMap, populationMap]
  );

  // Loading state — matches SkeletonSection from Results.jsx
  if (loading) {
    return (
      <div>
        {[0, 1].map((i) => (
          <div key={i} className="mb-6 animate-pulse">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24 mb-4" />
            <div className="flex items-center gap-3 py-2">
              <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
              <div className="flex-1 flex flex-col gap-2">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
              </div>
            </div>
            <div className="flex items-center gap-3 py-2">
              <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
              <div className="flex-1 flex flex-col gap-2">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Null state (not yet fetched)
  if (elections === null) return null;

  // Empty state
  if (elections.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[240px] text-center px-4">
        <p className="text-[16px] font-semibold text-[#00657C] dark:text-[#00c8d7]">
          No elections found for this area
        </p>
        <p className="text-[14px] text-[#4A5568] dark:text-gray-400 mt-2">
          We're expanding coverage — check back as election season approaches.
        </p>
      </div>
    );
  }

  // Full state name for state-qualified office headings (all surfaced races are in the user's state).
  const stateFull = (userState && stateNames?.[userState]) || '';

  return (
    <div>
      {/* CompassKey lives in the page-level FilterBar — no per-view duplicate */}
      {processedElections.map((election, electionIdx) => {
        const heading = electionHeading(election);
        // One city/state/federal banner per tab: a past ballot below an upcoming one would
        // otherwise repeat it.
        const bannerShown = (tier) =>
          processedElections.slice(0, electionIdx).some((e) => e.hierarchy.some((h) => h.tier === tier));
        return (
          <section key={election.election_id} className="mb-8" aria-label={heading.title}>
            <div className="mb-3">
              <h2 className="text-[20px] font-bold text-[#1C1C1C] dark:text-[#e6edf3]">
                {heading.title}{heading.date && ` · ${heading.date}`}
              </h2>
              {heading.note && (
                <p className="text-[14px] text-[#4A5568] dark:text-gray-400 mt-1">{heading.note}</p>
              )}
            </div>
            {/* Tier sections: Local > State > Federal */}
            {election.hierarchy
              .filter(({ tier }) => tierFilter === 'All' || tier === tierFilter)
              .map(({ tier, bodies }) => {
              const tierKey = tier.toLowerCase();
              const tierStyle = tierColors[tierKey];
              if (!tierStyle) return null;

              const banner = bannerShown(tier)
                ? null
                : tier === 'Local'
                ? <SectionBanner {...buildBannerProps('city', bannerCtx)} />
                : tier === 'State'
                ? <SectionBanner {...buildBannerProps('state', bannerCtx)} />
                : tier === 'Federal'
                ? <SectionBanner {...buildBannerProps('federal', bannerCtx)} />
                : null;

              return (
                <div key={tier} className="-mx-6 md:-mx-12 px-6 md:px-12 py-3" style={{ backgroundColor: isDark ? 'transparent' : tierStyle.bg }}>
                  {banner}

                  {(() => {
                    // Group consecutive bodies by branch for visual separation
                    const branchGroups = [];
                    for (const body of bodies) {
                      const b = body.branch || 'Other';
                      const last = branchGroups[branchGroups.length - 1];
                      if (last && last.branch === b) {
                        last.bodies.push(body);
                      } else {
                        branchGroups.push({ branch: b, bodies: [body] });
                      }
                    }
                    const showBranchHeaders = branchGroups.length > 1;
                    return branchGroups.map(({ branch, bodies: branchBodies }, groupIdx) => (
                      <div key={branch}>
                        {showBranchHeaders && (
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            marginTop: groupIdx > 0 ? '16px' : '0',
                            marginBottom: '6px',
                          }}>
                            <span style={{
                              fontSize: '12px',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.6px',
                              color: isDark ? '#00c8d7' : tierStyle.text,
                              opacity: isDark ? 1 : 0.75,
                            }}>
                              {branch}
                            </span>
                            <div style={{
                              flex: 1,
                              height: '1px',
                              backgroundColor: isDark ? '#00c8d7' : tierStyle.text,
                              opacity: 0.2,
                            }} />
                          </div>
                        )}
                        {branchBodies.map((body) => (
                          <GovernmentBodySection
                            key={body.key}
                            title={formatOfficeHeading(body.title, body.races[0]?.districtType, stateFull)}
                            tier={tierKey}
                          >
                      {body.races.map((race, raceIdx) => {
                        // Withdrawn incumbents are officeholders not seeking re-election —
                        // omit them from the election view entirely (they appear on profile pages).
                        const electionCandidates = race.shuffledCandidates.filter(
                          (c) => !(c.is_incumbent && c.candidate_status === 'withdrawn')
                        );
                        const activeCandidates = electionCandidates.filter(
                          (c) => c.candidate_status !== 'withdrawn'
                        );
                        // Registered write-ins (is_write_in) are still running but are not printed
                        // on the ballot: they sit after the ballot candidates and never count toward
                        // Unopposed — a lone ballot name with a write-in opponent is still unopposed
                        // on the ballot.
                        const ballotCandidates = activeCandidates.filter((c) => !c.is_write_in);
                        const writeInCandidates = activeCandidates.filter((c) => c.is_write_in);
                        // Show ballot candidates first, then write-ins, then any withdrawn ones at
                        // the end (preserves antipartisan shuffle order within each group).
                        const withdrawnCandidates = electionCandidates.filter(
                          (c) => c.candidate_status === 'withdrawn'
                        );
                        const displayCandidates = hideWithdrawn
                          ? [...ballotCandidates, ...writeInCandidates]
                          : [...ballotCandidates, ...writeInCandidates, ...withdrawnCandidates];
                        const seats = race.seats ?? 1;
                        // Nobody is unopposed while others can still file.
                        const filingOpen = ['before', 'open'].includes(filingPhase(race));
                        const isUnopposed = !filingOpen && ballotCandidates.length > 0 && ballotCandidates.length <= seats;
                        const isEmpty = displayCandidates.length === 0;
                        const notice = isEmpty ? filingNotice(race) : null;

                        return (
                          <div
                            key={race.key}
                            style={{
                              borderLeft: raceIdx % 2 === 1 ? '2px solid #E5E7EB' : '2px solid transparent',
                              paddingLeft: raceIdx % 2 === 1 ? '8px' : '6px',
                            }}
                          >
                            {/*
                              Candidate field not final. Rendered when the API reports a
                              provisional_until date for this race — i.e. the field was
                              captured before the jurisdiction's filing/withdrawal deadlines
                              closed and has not been re-verified since. Sits ABOVE the
                              subgroup label because SubGroupSection's children are grid
                              cells (a note passed as a child would land in the card grid).
                            */}
                            {race.provisionalUntil && (
                              <div
                                style={{
                                  display: 'flex',
                                  gap: '8px',
                                  alignItems: 'flex-start',
                                  backgroundColor: isDark ? '#1f1a08' : '#FFFBEB',
                                  borderLeft: `3px solid ${isDark ? '#FED12E' : '#D9A800'}`,
                                  borderRadius: '6px',
                                  padding: '8px 12px',
                                  margin: '0 0 10px 0',
                                  maxWidth: '560px',
                                }}
                              >
                                <span aria-hidden="true" style={{ fontSize: '13px', lineHeight: '18px', color: isDark ? '#FED12E' : '#8A6D00' }}>ⓘ</span>
                                <p style={{ fontSize: '12.5px', lineHeight: '18px', color: isDark ? '#d9d2c0' : '#6B5A15', margin: 0 }}>
                                  <strong style={{ fontWeight: 700 }}>Candidate field not final.</strong>{' '}
                                  {/*
                                    Two states, and the difference matters: provisional_until is the
                                    first date the field can be re-verified. If it is still ahead of
                                    us the deadlines are genuinely open; if it has passed, the
                                    re-verification is OVERDUE and promising it "on or after <past
                                    date>" would be a visibly broken promise. Say which it is.
                                  */}
                                  {race.provisionalUntil > new Date().toISOString().slice(0, 10) ? (
                                    <>Filing or withdrawal deadlines are still open. We re-verify this ballot against the official source on or after {formatElectionDateLong(race.provisionalUntil)}.</>
                                  ) : (
                                    <>This field is past its {formatElectionDateLong(race.provisionalUntil)} re-verification date and may be out of date.</>
                                  )}
                                </p>
                              </div>
                            )}
                            <SubGroupSection
                              title={(() => {
                                // Federal/State single-office races: the blue body header now names the
                                // office (state-qualified), so the grey line is redundant — replace it with
                                // a "who + when" caption. Local/County/Judicial keep their distinguishing
                                // subgroup label (it disambiguates offices/divisions within one body).
                                const isSingleOffice = /^(NATIONAL|STATE)/.test(race.districtType || '');
                                let label = race.label;
                                if (isSingleOffice) {
                                  const dateLong = formatElectionDateLong(race.electionDate ?? election.election_date);
                                  const base = race.party ? `${race.party} Primary` : 'Candidates for office';
                                  const when = election.is_past ? 'election held on' : 'election on';
                                  label = dateLong ? `${base} — ${when} ${dateLong}` : base;
                                }
                                const desc = getOfficeDescription(race.cleanedPosition);
                                if (!desc) return label;
                                return (
                                  <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                                    {label}
                                    <RoleInfoTooltip description={desc} />
                                  </span>
                                );
                              })()}
                              gridTemplateColumns={isWideForThree
                                ? 'repeat(3, minmax(0, 560px))'
                                : isWideForVertical
                                  ? 'repeat(2, minmax(0, 560px))'
                                  : 'minmax(0, 560px)'}
                              gap="16px"
                              justifyContent="start"
                            >
                              {isEmpty ? (
                                <div
                                  style={{
                                    backgroundColor: isDark ? '#161b22' : '#FFFFFF',
                                    borderLeft: `3px solid ${isDark ? '#00c8d7' : '#00657C'}`,
                                    borderRadius: '6px',
                                    padding: '12px 16px',
                                  }}
                                >
                                  <p style={{ fontSize: '14px', fontWeight: 600, color: isDark ? '#e6edf3' : '#1C1C1C', margin: 0 }}>
                                    {notice ? notice.title : 'No candidates listed'}
                                  </p>
                                  {notice && (
                                    <p style={{ fontSize: '14px', color: isDark ? '#b1bac4' : '#4A5568', marginTop: '4px', marginBottom: 0 }}>
                                      {notice.body}
                                    </p>
                                  )}
                                  {notice && race.filingSourceUrl && (
                                    <a
                                      href={race.filingSourceUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-block mt-2 text-[14px] underline text-[#00657C] dark:text-[#00c8d7]"
                                    >
                                      Official filing dates
                                    </a>
                                  )}
                                </div>
                              ) : (
                                displayCandidates.map((candidate) => {
                                  const branch = getBranch(race.districtType, race.cleanedPosition);
                                  const elDate = new Date((race.electionDate ?? election.election_date) + 'T12:00:00');
                                  // The icon's tooltip says "on your ballot": false once the election is over.
                                  const ballot = election.is_past ? null : {
                                    onBallot: true,
                                    termEndDate: elDate,
                                    electionDate: elDate,
                                    electionLabel: (race.electionType ?? election.election_type) === 'primary' ? 'Primary' : 'General',
                                  };
                                  // The section header already names the office (state-qualified), so the
                                  // per-card office line is redundant on the elections page — omit it from the
                                  // visible card but keep a descriptive string for the card's aria-label.
                                  const cardAriaOffice = formatOfficeHeading(race.cleanedPosition, race.districtType, stateFull);

                                  const polIdKey = candidate.politician_id ? String(candidate.politician_id) : null;
                                  const candHasStances = polIdKey ? politicianIdsWithStances.has(polIdKey) : false;

                                  // Always use the large-card layout; MiniCompass panel shown only when compassMode is on
                                  const polAnswersForMini = (polIdKey && stancesByPolId[polIdKey])
                                    ? Object.entries(stancesByPolId[polIdKey]).map(([short_title, value]) => {
                                        const t = allTopics.find((x) => x.short_title === short_title);
                                        return t ? { topic_id: t.id, value } : null;
                                      }).filter(Boolean)
                                    : null;
                                  const raceUpper = String(race.districtType || '').toUpperCase();
                                  // The Local Lens applies ONLY to local races. Statewide/federal races
                                  // (Governor, U.S. Senate, President, legislature) must compare on the full
                                  // compass — otherwise a statewide candidate is judged on the 8 hyper-local
                                  // Local Lens topics they legitimately have no local stances on, falls under
                                  // the 3-shared-spoke floor, and renders blank (e.g. a Governor candidate
                                  // whose record is state/federal). Only local-tier races use the lens.
                                  const isLocalRace = (raceUpper === 'LOCAL' || raceUpper === 'LOCAL_EXEC' || raceUpper === 'COUNTY');
                                  const raceLensActive = isLocalRace ? getEffectiveLens('local') : false;
                                  // Lens ON → local-scoped topics; OFF → full compass (no tier lock).
                                  const scopedTopicsForRace = raceLensActive
                                    ? allTopics.filter((t) => t.applies_local !== false)
                                    : allTopics;
                                  const compassOverlayWidth = 190;
                                  const wrapperBorderColor = isDark ? 'rgba(255,255,255,0.08)' : '#E2EBEF';
                                  // Side overlay on desktop; stacked beneath the card on phones.
                                  const sideCompass = compassMode && !isMobile;
                                  const stackCompass = compassMode && isMobile && candHasStances && (userAnswers?.length ?? 0) > 0;
                                  const wrapperStyle = {
                                    position: 'relative',
                                    border: `1px solid ${wrapperBorderColor}`,
                                    borderRadius: 10,
                                    overflow: 'hidden',
                                    cursor: 'pointer',
                                    transition: 'box-shadow 0.2s ease, transform 0.2s ease',
                                  };
                                  const wrapperHandlers = {
                                    onClick: () => onCandidateClick(candidate.candidate_id),
                                    role: 'link',
                                    tabIndex: 0,
                                    'aria-label': `${candidate.full_name}, ${cardAriaOffice}`,
                                    onKeyDown: (e) => { if (e.key === 'Enter') { e.preventDefault(); onCandidateClick(candidate.candidate_id); } },
                                    onMouseEnter: (e) => { e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.1)'; e.currentTarget.style.transform = 'translateY(-2px)'; },
                                    onMouseLeave: (e) => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'none'; },
                                  };
                                  const card = (
                                    <PoliticianCard
                                      id={candidate.candidate_id}
                                      imageSrc={candidate.photo_url || undefined}
                                      imageFocalPoint={candidate.focal_point || 'center 20%'}
                                      name={candidate.full_name}
                                      title={undefined}
                                      subtitle={undefined}
                                      onClick={null}
                                      variant="horizontal"
                                      imageWidth="95px"
                                      style={{ ...(isDark ? { backgroundColor: '#161b22', borderColor: '#2d3748' } : {}), border: 'none', borderRadius: 0, cursor: 'pointer' }}
                                      contentStyle={sideCompass ? { marginRight: compassOverlayWidth } : undefined}
                                      footer={<IconOverlay ballot={ballot} hasStances={candHasStances} branch={branch} />}
                                    />
                                  );
                                  const withdrawnBadge = candidate.candidate_status === 'withdrawn' && (
                                    <div style={{ position: 'absolute', bottom: 0, left: 0, width: '64px', backgroundColor: 'rgba(120,0,0,0.78)', color: '#fff', fontSize: '8px', fontWeight: 700, letterSpacing: '0.4px', textAlign: 'center', textTransform: 'uppercase', padding: '3px 0', pointerEvents: 'none' }}>
                                      Withdrawn
                                    </div>
                                  );
                                  const writeInBadge = candidate.is_write_in && candidate.candidate_status !== 'withdrawn' && (
                                    <div style={{ position: 'absolute', bottom: 0, left: 0, width: '64px', backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff', fontSize: '8px', fontWeight: 700, letterSpacing: '0.4px', textAlign: 'center', textTransform: 'uppercase', padding: '3px 0', pointerEvents: 'none' }}>
                                      Write-in
                                    </div>
                                  );
                                  const unopposedBadge = isUnopposed && candidate.candidate_status !== 'withdrawn' && !candidate.is_write_in && (
                                    <div style={{ position: 'absolute', bottom: '8px', left: 0, width: '64px', backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff', fontSize: '8px', fontWeight: 700, letterSpacing: '0.4px', textAlign: 'center', textTransform: 'uppercase', padding: '3px 0', pointerEvents: 'none' }}>
                                      {seats > 1 ? `${seats} seats` : 'Unopposed'}
                                    </div>
                                  );

                                  // Mobile + compass: stack the compass BELOW the card. The wrapper is a
                                  // flex column so the card region keeps a definite height (PoliticianCard's
                                  // photo uses height:100% and collapses without one), and the compass sits
                                  // beneath at full width instead of crowding the name in a side overlay.
                                  if (stackCompass) {
                                    return (
                                      <div key={candidate.candidate_id} style={{ ...wrapperStyle, display: 'flex', flexDirection: 'column' }} {...wrapperHandlers}>
                                        <div style={{ position: 'relative', flex: '0 0 auto' }}>
                                          {card}
                                          {withdrawnBadge}
                                          {writeInBadge}
                                          {unopposedBadge}
                                        </div>
                                        <div
                                          style={{
                                            flex: '0 0 auto',
                                            borderTop: `1px solid ${wrapperBorderColor}`,
                                            backgroundColor: isDark ? '#161b22' : '#fff',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            padding: '12px 0',
                                          }}
                                        >
                                          <MiniCompass
                                            userAnswers={userAnswers}
                                            polAnswers={polAnswersForMini}
                                            selectedTopics={selectedTopics}
                                            scopedTopics={scopedTopicsForRace}
                                            invertedSpokes={invertedSpokes}
                                            localLensActive={raceLensActive}
                                            isDark={isDark}
                                            size={200}
                                          />
                                        </div>
                                      </div>
                                    );
                                  }

                                  // Desktop / no-compass: PoliticianCard is a direct child of the grid-item
                                  // wrapper (definite height → photo renders), with the compass as an
                                  // absolutely-positioned side overlay when enabled.
                                  return (
                                    <div key={candidate.candidate_id} style={wrapperStyle} {...wrapperHandlers}>
                                      {card}
                                      {withdrawnBadge}
                                      {writeInBadge}
                                      {unopposedBadge}
                                      {sideCompass && (
                                        <div
                                          style={{
                                            position: 'absolute', right: 0, top: 0, bottom: 0, width: compassOverlayWidth,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            backgroundColor: isDark ? '#161b22' : '#fff',
                                          }}
                                        >
                                          <MiniCompass
                                            userAnswers={userAnswers}
                                            polAnswers={polAnswersForMini}
                                            selectedTopics={selectedTopics}
                                            scopedTopics={scopedTopicsForRace}
                                            invertedSpokes={invertedSpokes}
                                            localLensActive={raceLensActive}
                                            isDark={isDark}
                                            size={190}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                              )}
                            </SubGroupSection>
                          </div>
                        );
                      })}
                          </GovernmentBodySection>
                        ))}
                      </div>
                    ));
                  })()}
                </div>
              );
            })}
          </section>
        );
      })}

    </div>
  );
}
