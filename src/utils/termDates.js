/**
 * Formatting for the end of the term a politician is currently serving.
 *
 * The public API already serves what this needs on
 * GET /essentials/politicians/:id and on the browse payloads: `term_end` and
 * `term_date_precision`. No API change was required.
 *
 * 🔴🔴 THE TERM START IS DELIBERATELY NOT SHOWN, AND THIS IS NOT AN OVERSIGHT.
 * Measured on prod 2026-12-09: 880 of roughly 4,700 seated rows carry a
 * TENURE start where a TERM start belongs — the date the person first entered
 * the office, not the date the current term began. 347 of the 429 sitting US
 * House members are among them, and their office_terms.source says so in
 * words: "start of current unbroken rep service (bioguide …); migration 1536".
 * Rendering `term_start` would have published "Term · Jan 3, 1991 – Jan 2,
 * 2027" on Maxine Waters — a thirty-six-year term — and the same false
 * claim on about a fifth of every profile we serve.
 *
 * ⚠ NOTHING THE API SERVES SEPARATES THE TWO SHAPES. `how_started` would be
 * the natural discriminator and it is NOT on the wire (absent from both the
 * browse payload and the politician detail route); it is not clean even in the
 * database, where 366 rows marked 'elected' still span more than six years.
 * So the start stays withheld until the data is repaired — do not "finish"
 * this file by adding it back without a signal to gate it on.
 *
 * ⚖ The END is the half that holds up. Every sitting US House member carries
 * the same correct term_end (2027-01-02, the 119th Congress under this
 * corpus's day-before convention), including the 347 whose start is wrong, and
 * it answers the question a voter actually brings: when is this seat next
 * decided?
 *
 * ⚠ ABSENT IS AN EMPTY STRING, NOT NULL. An unfilled office_terms row serves
 * '' for all three fields — measured on Patrice Lattimore and Nithya Raman —
 * because the serving query COALESCEs to ''. Anything falsy is absent here.
 *
 * ⚠ PRECISION IS NOT PROVENANCE. The enum is day|month|year|unknown — it says
 * how finely a date is known, NOT whether it was sourced or derived. A derived
 * date can still be day-precise, so nothing here may be read as a claim that a
 * date was sourced.
 *
 * ⚠ `term_date_precision` IS THE START'S PRECISION (office_terms.start_precision
 * on the wire), and there is no separate end precision. It is applied to the
 * end here, which can only ever UNDER-state how finely the end is known — the
 * same conservative assumption getSeatBallotStatus already makes in
 * src/utils/ballotStatus.js.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Pull year/month/day out of a stored date WITHOUT going through Date.parse.
 *
 * `new Date('2027-01-02')` is parsed as UTC midnight, which renders as
 * January 1 anywhere west of Greenwich — it would retire the 119th Congress a
 * day early on every profile. Reading the string's own fields cannot drift.
 *
 * Accepts 'YYYY', 'YYYY-MM-DD' and a full ISO timestamp (the view serves
 * term_end as '2027-01-02T08:00:00.000Z'). Returns null for anything else, so
 * a malformed value prints nothing rather than "Invalid Date".
 */
function parseStoredDate(value) {
  if (!value || typeof value !== 'string') return null;
  const text = value.trim();

  const yearOnly = /^(\d{4})$/.exec(text);
  if (yearOnly) return { year: Number(yearOnly[1]), month: null, day: null };

  const ymd = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(text);
  if (!ymd) return null;
  const year = Number(ymd[1]);
  const month = Number(ymd[2]);
  const day = ymd[3] === undefined ? null : Number(ymd[3]);
  if (month < 1 || month > 12) return null;
  if (day !== null && (day < 1 || day > 31)) return null;
  return { year, month, day };
}

/**
 * One date, rendered no more precisely than we actually know it. A 'year' row
 * never prints a day even when the stored string carries one: the extra digits
 * are an artifact of the column's type, not knowledge.
 */
function formatOne({ year, month, day }, precision) {
  if (precision === 'year' || month === null) return String(year);
  const monthName = MONTHS[month - 1];
  if (precision === 'month' || day === null) return `${monthName} ${year}`;
  return `${monthName} ${day}, ${year}`;
}

/**
 * The end of the current term as a label and a value, or null when there is
 * no end date stored.
 *
 *   future end → { label: 'Term ends',  value: 'Jan 2, 2027' }
 *   past end   → { label: 'Term ended', value: 'Dec 13, 2026' }
 *   no end     → null
 *
 * A NULL term_end is this corpus's convention for "this is the term being
 * served now, open-ended", not a gap — so it renders nothing rather than
 * guessing.
 *
 * ⚠ THE PAST TENSE IS LOAD-BEARING. Seven Los Angeles seats expire
 * 2026-12-13 and their next term has not been written yet, so from the 14th
 * those rows describe a term that is over. "Term ends Dec 13, 2026" read in
 * January is not merely awkward, it asserts something false; "Term ended" is
 * true whatever the row behind it is doing.
 *
 * @param {string} termEnd    ISO date, bare year, or '' when absent
 * @param {string} precision  'day' | 'month' | 'year' | 'unknown' | ''
 * @param {Date}   [now]      injectable for tests; defaults to the clock
 * @returns {{ label: string, value: string } | null}
 */
export function formatTermEnd(termEnd, precision, now = new Date()) {
  const parts = parseStoredDate(termEnd);
  if (!parts) return null;

  // Compare on calendar fields, for the same reason parseStoredDate exists:
  // a UTC-midnight Date would flip the tense a day early in US timezones.
  const endOfDay = new Date(parts.year, (parts.month || 12) - 1, parts.day || 28, 23, 59, 59);
  const label = endOfDay.getTime() < now.getTime() ? 'Term ended' : 'Term ends';

  return { label, value: formatOne(parts, precision) };
}
