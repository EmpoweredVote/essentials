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
