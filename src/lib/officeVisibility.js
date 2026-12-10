/**
 * Editorial visibility rules for the officials list.
 *
 * Operator decision 2026-12-07: water-utility boards do not appear in results.
 * They are elected, but nobody arrives at Empowered Vote to look one up, and
 * none of them carry a headshot, so a browse of a county turns into pages of
 * grey placeholder avatars ahead of the offices people came for. Browse of
 * Los Angeles County returned 126 water directors across 23 boards, every one
 * of them photo-less; the city of Los Angeles returned 6.
 *
 * This hides them from the LIST only. The rows are untouched in the API, every
 * profile stays reachable by its own URL, and search by name still finds them.
 */

/**
 * Water and irrigation boards, matched on the government's name.
 *
 * Both words are needed: the kind of water ("water", "irrigation") AND the kind
 * of body ("district", "agency", "authority"). A bare /water/ would swallow the
 * city of Waterford, CA — a real browse area in the live CA area list — and a
 * bare /district/ would swallow every school and college district.
 *
 * [^,]* keeps the match inside one name segment: government_name arrives as
 * "<name>, <state>, <country>".
 *
 * Covers all 23 boards the live API returns for Los Angeles County, whose forms
 * are "<X> Water District", "<X> Municipal Water District", "<X> County Water
 * District", "<X> Water Agency", "Water Replenishment District of Southern
 * California", and "<X> Irrigation District".
 */
const WATER_BODY_RE = /\b(water|irrigation)\b[^,]*\b(district|agency|authority)\b/i;

/**
 * True when `pol` sits on a water or irrigation board.
 *
 * Gated on a LOCAL district_type as well as the name. Without that gate a
 * school board in a place called Water Valley ("Water Valley School District")
 * would match the name pattern; school rows carry district_type SCHOOL, so the
 * gate keeps them. Every water row the live API returns is district_type LOCAL,
 * government_type LOCAL, chamber "Board of Directors".
 */
export function isWaterDistrictOfficial(pol) {
  if (!pol) return false;
  const dt = pol.district_type || '';
  if (dt !== 'LOCAL' && dt !== 'LOCAL_EXEC') return false;
  const name = `${pol.government_name || ''} ${pol.government_body_name || ''}`;
  return WATER_BODY_RE.test(name);
}

/**
 * `list` without its water-board members. Returns the SAME array when nothing
 * matched, so it is safe to call on every render without changing an identity
 * a useMemo downstream depends on. A non-array (null while a browse loads) is
 * passed straight back.
 */
export function withoutWaterDistricts(list) {
  if (!Array.isArray(list)) return list;
  const kept = list.filter((pol) => !isWaterDistrictOfficial(pol));
  return kept.length === list.length ? list : kept;
}

/**
 * The same rule on the Elections tab (operator decision 2026-12-07, extending
 * the list rule above).
 *
 * A race row has no `government_name` — it carries `position_name`
 * ("Crescenta Valley Water District Board", "Santa Clarita Valley Water Agency
 * Board - Division 1", "La Cañada Irrigation District Board - Division 4") and
 * a `district_type`. WATER_BODY_RE reads a position name unchanged: all 22
 * water and irrigation races the live API returns for the LA County general
 * carry both the water word and the body word, and no school or city race does.
 *
 * The LOCAL gate still applies: school races arrive as district_type SCHOOL.
 */
export function isWaterDistrictRace(race) {
  if (!race) return false;
  const dt = race.district_type || '';
  if (dt !== 'LOCAL' && dt !== 'LOCAL_EXEC') return false;
  return WATER_BODY_RE.test(race.position_name || '');
}

/**
 * `elections` with every water and irrigation race removed, and any election
 * left with no races at all dropped — an election heading above nothing is not
 * a ballot.
 *
 * ⚠ THE ELECTION DATE LABELS DELIBERATELY DO NOT USE THIS. "Elections · Nov 3"
 * and the days-away count are facts about an election, not about which of its
 * races we choose to list; computing them from the filtered set would delete a
 * genuine "your election is in 5 days" notice for an area where only water
 * races happen to be seeded.
 *
 * Returns the SAME array when nothing matched, so a downstream memo does not churn.
 */
export function withoutWaterRaces(elections) {
  if (!Array.isArray(elections)) return elections;
  let changed = false;
  const out = [];
  for (const election of elections) {
    const races = Array.isArray(election?.races) ? election.races : null;
    if (!races) { out.push(election); continue; }
    const kept = races.filter((r) => !isWaterDistrictRace(r));
    if (kept.length === races.length) { out.push(election); continue; }
    changed = true;
    if (kept.length > 0) out.push({ ...election, races: kept });
  }
  return changed ? out : elections;
}

/**
 * Appointed career-staff municipal officers — a city's hired administration,
 * not its elected government.
 *
 * Operator decision 2026-12-09, extending the water-board rule above: the
 * officials list shows elected offices. Los Angeles has THREE elected citywide
 * offices (Mayor, City Attorney, Controller); its City Clerk is a department
 * head appointed under Charter §508(b) who serves at the Mayor's pleasure, and
 * the row's `chamber` is literally "City Clerk" — a chamber invented for one
 * person, the signature of a seeding artifact.
 *
 * THREE gates, and every one of them is load-bearing. Measured on prod
 * 2026-12-09; the counts below are what each gate is holding back.
 *
 * 1. `is_elected === false`. The payload serves TWO appointment flags and only
 *    this one is trustworthy. `is_elected` is derived server-side as
 *    `!offices.is_appointed_position` (essentialsBrowseService.ts) — a fact
 *    about the OFFICE. The sibling `is_appointed` field is
 *    `politicians.is_appointed`, a fact about the PERSON, and it disagrees:
 *    San Francisco's City Administrator Carmen Chu sits in an appointed office
 *    carrying `is_appointed: false`. A predicate reading `is_appointed` would
 *    silently miss her. ⚠ DO NOT SWITCH THIS TO `is_appointed`.
 *
 * 2. A LOCAL tier. Without it the flag alone sweeps the ENTIRE FEDERAL CABINET
 *    (every Secretary is an appointed office) and APPOINTED APPELLATE JUSTICES
 *    — 8 of them sit in the Los Angeles County browse payload, and the judicial
 *    rows are a product in their own right.
 *
 * 3. A career-staff TITLE. Without it the first two gates still hide 16 seated
 *    people who hold a genuinely ELECTIVE local office and merely arrived by
 *    appointment to fill a vacancy — two sitting MAYORS among them, plus
 *    councilors, a city attorney and a controller. The office is elective; only
 *    the holder was appointed. Hiding a sitting mayor is the worst outcome this
 *    file could produce.
 *
 * 🔴 NEVER match on a bare /clerk/. Roughly 36 seated City Clerks are ELECTED,
 * and about a hundred County, Circuit, Superior and District Court Clerks are
 * elected partisan offices. The `is_elected` gate is what saves all of them —
 * this is the same shape as the bare /water/ that would have hidden Waterford.
 *
 * Both words are required, inside one segment: the civic unit ("city", "town",
 * "village", "borough", "township") AND the career-staff role ("clerk",
 * "manager", "administrator"). "City Treasurer" is a unit word with no role
 * word and stays visible.
 *
 * Hides exactly five people corpus-wide: Patrice Lattimore (City Clerk, Los
 * Angeles CA), Carmen Chu (City Administrator, San Francisco CA), Raymond C.
 * Lee III (City Administrator, Portland OR), Yi-An Huang (City Manager,
 * Cambridge MA) and Thomas A. Golden, Jr. (City Manager, Lowell MA).
 */
const CAREER_STAFF_RE = /\b(city|town|village|borough|township)\b[^,]*\b(clerk|manager|administrator)\b/i;

export function isAppointedCareerStaff(pol) {
  if (!pol) return false;
  // Gate 1: the OFFICE is an appointed position. Strictly false — an absent
  // flag is not an appointment, and most rows do not carry one at all.
  if (pol.is_elected !== false) return false;
  // Gate 2: a local tier. Keeps the Cabinet and the appellate bench.
  const dt = pol.district_type || '';
  if (dt !== 'LOCAL' && dt !== 'LOCAL_EXEC') return false;
  // Gate 3: a career-staff title. Keeps mayors and councilors appointed to
  // fill a vacancy in an elective office.
  return CAREER_STAFF_RE.test(pol.office_title || '');
}

/**
 * `list` without the officials the operator has chosen not to show: water and
 * irrigation boards, and appointed career staff.
 *
 * ONE function on purpose. Results.jsx applies this at the single `list`
 * derivation every lane funnels through, so a rule added here reaches browse,
 * the government-list and ZIP shortcuts, coordinate lookup, the address hook
 * and the sessionStorage cache without touching a fetch handler — and a lane
 * added later cannot quietly pick up one rule while skipping the other.
 *
 * Returns the SAME array when nothing matched, so a downstream useMemo that
 * depends on identity does not churn. A non-array (null while a browse loads)
 * is passed straight back.
 */
export function withoutHiddenOfficials(list) {
  if (!Array.isArray(list)) return list;
  const kept = list.filter(
    (pol) => !isWaterDistrictOfficial(pol) && !isAppointedCareerStaff(pol),
  );
  return kept.length === list.length ? list : kept;
}
