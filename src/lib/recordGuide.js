// Pure helpers for the legislative record page (the "voter guide" layout).
// No React here, so every rule can be unit-tested.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Year from the text itself ("2026-02-27..." -> "2026"); never through new Date, which drifts by timezone. */
export function extractYear(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const year = dateStr.slice(0, 4);
  return /^\d{4}$/.test(year) ? year : null;
}

/** "2026-02-27" -> "Feb 27, 2026". */
export function formatDate(dateStr) {
  const year = extractYear(dateStr);
  if (!year) return dateStr || '';
  const m = parseInt(dateStr.slice(5, 7), 10) - 1;
  const d = parseInt(dateStr.slice(8, 10), 10);
  if (Number.isNaN(m) || m < 0 || m > 11) return year;
  if (Number.isNaN(d)) return `${MONTHS[m]} ${year}`;
  return `${MONTHS[m]} ${d}, ${year}`;
}

/** "Feb 23 – Feb 27, 2026", or "Dec 1, 2021 – Dec 8, 2022" across years. */
export function formatDateRange(dates, sep = ' – ') {
  const sorted = (dates || []).filter((d) => extractYear(d)).sort();
  if (sorted.length === 0) return '';
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (first.slice(0, 10) === last.slice(0, 10)) return formatDate(first);
  if (extractYear(first) === extractYear(last)) {
    return `${formatDate(first).replace(/, \d{4}$/, '')}${sep}${formatDate(last)}`;
  }
  return `${formatDate(first)}${sep}${formatDate(last)}`;
}

/** The date range as it reads in a sentence: ", from Feb 23 to Feb 27, 2026", ", on Feb 23, 2026", or ''. */
function rangeClause(dates) {
  const range = formatDateRange(dates, ' to ');
  if (!range) return '';
  return range.includes(' to ') ? `, from ${range}` : `, on ${range}`;
}

/** "SB0239" -> "SB 239", "HCR0024" -> "HCR 24"; anything else is left as it is ("HR 8404", "Ord 2026-22"). */
export function formatBillNumber(number) {
  const s = String(number || '').trim();
  const m = s.match(/^([A-Z]{1,5})0*(\d+)$/);
  return m ? `${m[1]} ${m[2]}` : s;
}

// Ceremonial resolutions recognise, honour or remember someone; they carry no policy.
const CEREMONIAL = /^(a resolution )?(recogniz|recognis|honou?r|memorializ|celebrat|congratulat|commemorat|acknowledg|reaffirming the commitment of sister|designating .* as .* (day|week|month))/i;

/** True for "Recognizing…", "Honoring…", "Memorializing…" and similar resolutions. */
export function isCeremonial(title) {
  return CEREMONIAL.test(String(title || '').trim());
}

const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'into', 'of', 'on', 'or', 'the', 'to', 'with']);

/**
 * Some city titles arrive in all capitals. Show them in title case (proper names such as
 * "Monroe County" stay right), keeping short words in brackets (acronyms such as "(CJAM)")
 * and roman numerals in capitals. Titles that are not mostly capitals are left as they are.
 */
export function readableTitle(title) {
  const s = String(title || '').trim();
  const letters = s.replace(/[^A-Za-z]/g, '');
  if (letters.length < 12) return s;
  const upper = letters.replace(/[^A-Z]/g, '').length;
  if (upper / letters.length < 0.85) return s;
  const keep = new Set();
  for (const m of s.matchAll(/\(([A-Z]{2,6})\)/g)) keep.add(m[1]);
  let first = true;
  return s.toLowerCase().replace(/[a-z]+(?:'[a-z]+)?/g, (w, offset, whole) => {
    const up = w.toUpperCase();
    const atStart = first || /[:(]\s*$/.test(whole.slice(0, offset));
    first = false;
    if (keep.has(up) || /^(ii|iii|iv|vi|vii|viii|ix|xi|xii)$/.test(w)) return up;
    if (!atStart && SMALL_WORDS.has(w)) return w;
    return w.charAt(0).toUpperCase() + w.slice(1);
  });
}

const POSITION_WORDS = {
  yea: 'Yes',
  yes: 'Yes',
  aye: 'Yes',
  nay: 'No',
  no: 'No',
  present: 'Present',
  abstain: 'Abstain',
  absent: 'Absent',
  not_voting: 'Did not vote',
  'not voting': 'Did not vote',
  nv: 'Did not vote',
  excused: 'Excused',
};

/** Plain words for a vote position. */
export function positionWord(position) {
  const key = String(position || '').trim().toLowerCase();
  return POSITION_WORDS[key] || (key ? key.charAt(0).toUpperCase() + key.slice(1) : 'Unknown');
}

/** 'yes' | 'no' | 'other', for the ballot-mark style. */
export function positionKind(position) {
  const w = positionWord(position);
  if (w === 'Yes') return 'yes';
  if (w === 'No') return 'no';
  return 'other';
}

const OUTCOME_WORDS = { passed: 'Passed', failed: 'Failed', vetoed: 'Vetoed', adopted: 'Adopted' };

/** "passed" -> "Passed"; display text the API already sends ("Pending", "In Committee") passes through. */
export function outcomeWord(outcome) {
  if (!outcome) return '';
  return OUTCOME_WORDS[String(outcome).toLowerCase()] || outcome;
}

/** True when an outcome or status means the measure did not go through. */
export function isNegativeOutcome(outcome) {
  return /^(failed|vetoed|withdrawn|died)/i.test(String(outcome || ''));
}

/**
 * True when the vote question already says how it ended ("Amendment #12 failed", "Concurrence defeated").
 * The page then shows the question alone, so a separate result word can never contradict it.
 */
export function questionStatesOutcome(question) {
  return /\b(failed|defeated|adopted|passed|prevailed|concurred|withdrawn|rejected|agreed to)\s*$/i.test(String(question || '').trim());
}

/**
 * The result word to show beside a vote, or '' when it would contradict the question text
 * (the source records "Concurrence defeated" as passed, for example).
 */
export function voteResultWord(question, result) {
  const word = outcomeWord(result);
  if (!word || !questionStatesOutcome(question)) return word;
  const saysNegative = /\b(failed|defeated|withdrawn|rejected)\s*$/i.test(String(question).trim());
  return saysNegative === isNegativeOutcome(word) ? word : '';
}

/** "7 yes, 0 no" (and abstentions when there were any). */
export function tallyText({ yes, no, abstain } = {}) {
  if (yes == null || no == null) return '';
  const parts = [`${yes} yes`, `${no} no`];
  if (abstain) parts.push(`${abstain} abstain`);
  return parts.join(', ');
}

// "A", "A and B", "A, B and C".
export function joinNames(list) {
  const names = (list || []).map((p) => (typeof p === 'string' ? p : p && p.name)).filter(Boolean);
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** "Sponsored by A, co-sponsored by B"; '' when nobody is named. Role 'cosponsor' is a co-sponsor; anything else a sponsor. */
export function sponsorLine(list) {
  const l = list || [];
  const sponsors = joinNames(l.filter((p) => p.role !== 'cosponsor'));
  const cosponsors = joinNames(l.filter((p) => p.role === 'cosponsor'));
  if (sponsors && cosponsors) return `Sponsored by ${sponsors}, co-sponsored by ${cosponsors}`;
  if (sponsors) return `Sponsored by ${sponsors}`;
  if (cosponsors) return `Co-sponsored by ${cosponsors}`;
  return '';
}

/**
 * Roll-call votes (one row per vote) grouped into one entry per bill, newest bill first,
 * keeping each bill's votes newest first.
 */
export function groupVotesByBill(votes) {
  const byBill = new Map();
  for (const v of votes || []) {
    const key = v.bill_id || v.bill_number || v.id;
    if (!byBill.has(key)) {
      byBill.set(key, {
        key,
        bill_id: v.bill_id,
        number: v.bill_number,
        title: v.bill_title || v.vote_question,
        url: v.bill_url,
        subjects: v.subjects,
        votes: [],
      });
    }
    byBill.get(key).votes.push(v);
  }
  const groups = [...byBill.values()];
  for (const g of groups) g.votes.sort((a, b) => String(b.vote_date).localeCompare(String(a.vote_date)));
  groups.sort((a, b) => String(b.votes[0].vote_date).localeCompare(String(a.votes[0].vote_date)));
  return groups;
}

/** Counts of each position word: { Yes: 64, No: 36 }. */
export function countPositions(positions) {
  const counts = {};
  for (const p of positions || []) {
    const w = positionWord(p);
    counts[w] = (counts[w] || 0) + 1;
  }
  return counts;
}

const STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan',
  MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire',
  NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia',
  WI: 'Wisconsin', WY: 'Wyoming', DC: 'District of Columbia',
};

// ["2025 Indiana Regular Session", "2026 Indiana Regular Session"] -> "2025 and 2026 Indiana Regular Sessions".
function sessionsText(sessions) {
  if (!sessions.length) return '';
  const parts = sessions.map((s) => s.match(/^(\d{4}(?:-\d{4})?)\s+(.+?)\s+Session$/i));
  if (sessions.length > 1 && parts.every(Boolean) && new Set(parts.map((p) => p[2])).size === 1) {
    return `${joinNames(parts.map((p) => p[1]))} ${parts[0][2]} Sessions`;
  }
  return joinNames(sessions);
}

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

/**
 * Where a legislative record comes from, read from its source links.
 * Returns { level: 'federal' | 'state' | null, body, detail }, for example
 * { level: 'federal', body: 'U.S. Congress', detail: '117th Congress, 2021–2022' }.
 */
export function recordSource({ bills = [], votes = [] } = {}) {
  const urls = [...votes.map((v) => v.bill_url), ...bills.map((b) => b.url)].filter(Boolean);
  for (const url of urls) {
    const congress = url.match(/congress\.gov\/bill\/(\d+)(?:st|nd|rd|th)-congress/);
    if (congress) {
      const n = parseInt(congress[1], 10);
      const start = 1789 + 2 * (n - 1);
      return { level: 'federal', body: 'U.S. Congress', detail: `${ordinal(n)} Congress, ${start}–${start + 1}` };
    }
    const legiscan = url.match(/legiscan\.com\/([A-Z]{2})\//);
    if (legiscan) {
      if (legiscan[1] === 'US') return { level: 'federal', body: 'U.S. Congress', detail: '' };
      const state = STATE_NAMES[legiscan[1]];
      const sessions = [...new Set(bills.map((b) => b.session_name).filter(Boolean))].sort();
      return {
        level: 'state',
        body: state ? `${state} Legislature` : 'State legislature',
        detail: sessionsText(sessions),
      };
    }
  }
  return { level: null, body: '', detail: '' };
}

/** 'federal' | 'state' | 'local' | null, from the person's current district type ("STATE_LOWER", "LOCAL_EXEC"...). */
export function officeLevel(districtType) {
  const t = String(districtType || '').toUpperCase();
  if (t.startsWith('NATIONAL')) return 'federal';
  if (t.startsWith('STATE')) return 'state';
  if (t.startsWith('LOCAL') || t.startsWith('COUNTY') || t.startsWith('SCHOOL') || t.startsWith('JUDICIAL')) return 'local';
  return null;
}

/**
 * A sentence saying the record is from an earlier office, or '' when it matches the current one.
 * "These votes are from Karen Bass's time in the U.S. Congress. Karen Bass now serves as Mayor."
 */
export function earlierOfficeNote({ name, districtType, officeTitle, source }) {
  const now = officeLevel(districtType);
  if (!source || !source.level || !now || now === source.level) return '';
  const who = name || 'This person';
  const where = source.body === 'U.S. Congress' ? 'Congress' : `the ${source.body}`;
  const nowText = officeTitle ? ` ${who} now serves as ${officeTitle}.` : '';
  return `This record is from ${who}’s time in ${where}.${nowText}`;
}

/** Committee roles ordered chair first, then vice chair, ranking member, member. */
export function sortCommittees(committees) {
  const rank = (role) => {
    const r = String(role || '').toLowerCase();
    if (r === 'chair' || r === 'chairman' || r === 'chairwoman') return 0;
    if (r.includes('vice')) return 1;
    if (r.includes('ranking')) return 2;
    if (r === 'member' || !r) return 4;
    return 3;
  };
  return [...(committees || [])].sort(
    (a, b) => rank(a.role) - rank(b.role) || String(a.committee_name).localeCompare(String(b.committee_name)),
  );
}

/** "ranking_member" -> "Ranking member", "chair" -> "Chair". */
export function roleWord(role) {
  const r = String(role || 'member').replace(/_/g, ' ').trim().toLowerCase();
  return r.charAt(0).toUpperCase() + r.slice(1);
}

/** Short label for a compass category: "Healthcare and Social Safety Nets" -> "Healthcare". */
export function shortCategory(title) {
  return String(title || '').split(/,| and | & /)[0].trim();
}

function plural(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

function committeeSentence(name, committees) {
  const list = committees || [];
  if (!list.length) return '';
  const lead = sortCommittees(list)
    .filter((c) => !/^member$/i.test(String(c.role || 'member')))
    .map((c) => `${roleWord(c.role).toLowerCase()} of ${c.committee_name}`);
  const roles = lead.length ? ` and is ${joinNames(lead)}` : '';
  return `${name} sits on ${plural(list.length, 'committee')}${roles}.`;
}

function positionStats(positions) {
  const counts = countPositions(positions);
  const stats = [];
  if (counts.Yes) stats.push({ label: 'Voted yes', value: counts.Yes });
  if (counts.No) stats.push({ label: 'Voted no', value: counts.No });
  for (const [word, value] of Object.entries(counts)) {
    if (word !== 'Yes' && word !== 'No') stats.push({ label: word, value });
  }
  return stats;
}

/**
 * The "At a glance" box for a state or federal record: plain sentences and the counts behind them.
 * Ceremonial resolutions are counted apart from bills.
 */
export function legislativeGlance({ name, committees = [], bills = [], votes = [] }) {
  const who = name || 'This person';
  const ceremonial = bills.filter((b) => isCeremonial(b.title)).length;
  const real = bills.filter((b) => !isCeremonial(b.title));
  const sponsored = real.filter((b) => b.is_sponsor).length;
  const cosponsored = real.length - sponsored;
  const sentences = [];
  const c = committeeSentence(who, committees);
  if (c) sentences.push(c);
  if (bills.length) {
    let s = `${c ? 'They' : who} sponsored ${plural(sponsored, 'bill')} and co-sponsored ${cosponsored}`;
    if (ceremonial) s += `, not counting ${plural(ceremonial, 'ceremonial resolution')}`;
    sentences.push(`${s}.`);
  }
  if (votes.length) {
    const billCount = groupVotesByBill(votes).length;
    sentences.push(`This record has ${plural(votes.length, 'vote')} on ${plural(billCount, 'bill')}${rangeClause(votes.map((v) => v.vote_date))}.`);
  }
  if (!bills.length && !committees.length && votes.length) {
    sentences.push('No sponsored bills or committee seats are on file for it.');
  }
  const stats = [];
  if (votes.length) stats.push({ label: 'Votes on file', value: votes.length }, ...positionStats(votes.map((v) => v.position)));
  if (bills.length) stats.push({ label: 'Bills sponsored', value: sponsored }, { label: 'Co-sponsored', value: cosponsored });
  return { sentences, stats };
}

/** "ordinance" or "resolution", read from a city item number such as "App Ord 2026-02" or "Res 2026-19". */
export function itemNoun(number) {
  const n = String(number || '');
  if (/\bOrd\b/i.test(n)) return 'ordinance';
  if (/\bRes\b/i.test(n)) return 'resolution';
  return 'item';
}

/**
 * A member's council sponsorships (one row per item or amendment) grouped into one entry per item, in the order
 * the rows arrive (newest first). `own` is the row for the item itself, or null when the member brought only
 * amendments to it; `amendments` keeps the arrival order.
 */
export function groupSponsorships(rows) {
  const groups = new Map();
  for (const r of rows || []) {
    const key = r.bill_id || `${r.number}|${r.title}`;
    if (!groups.has(key)) {
      groups.set(key, { key, bill_id: r.bill_id, number: r.number, title: r.title, url: r.url, subjects: r.subjects, own: null, amendments: [] });
    }
    const g = groups.get(key);
    if (!g.url && r.url) g.url = r.url;
    if (r.amendment_label) g.amendments.push(r);
    else g.own = r;
  }
  return [...groups.values()];
}

/**
 * Who else brought an item, for a section already titled "Authored and co-sponsored": '' when the member
 * brought it alone, else "With A and B", "Co-sponsor" or "Co-sponsor, with A and B".
 */
export function sponsorPartners(row) {
  const others = joinNames((row && row.co_sponsors) || []);
  if (row && row.role === 'cosponsor') return others ? `Co-sponsor, with ${others}` : 'Co-sponsor';
  return others ? `With ${others}` : '';
}

// "Councilmember Piedmont-Smith", "Cms. Asare", "CM Rollo", "Councilmembers Flaherty": an optional title, then one or
// two capitalised words. Names are joined by ",", "and", ", and" or "&".
const SPONSOR_NAME = String.raw`(?:(?:Council\s?members?|C[Mm]s?\.?)\s+)?[A-Z][\w'’.-]*(?:\s+[A-Z][\w'’.-]*)?`;
const SPONSOR_NAMES = String.raw`${SPONSOR_NAME}(?:(?:\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*)${SPONSOR_NAME})*`;
const SPONSOR_OPENING = new RegExp(
  String.raw`^This\s+(?:[Aa]mendment|[Oo]rdinance|[Rr]esolution|[Aa]ppropriation [Oo]rdinance|[Ss]alary [Oo]rdinance|(?:[Rr]easonable\s+)?[Cc]ondition(?:\s+\(?[0-9A-Z]{1,3}\)?)?)` +
    String.raw`\s*,?\s+(?:is\s+)?(?:co-)?sponsored\s+by\s+${SPONSOR_NAMES}` +
    String.raw`(?:\s*,\s*(?:and\s+)?(?:it\s+)?|\s+and\s+(?:it\s+)?|\.\s+It\s+|\s+)([a-z][\s\S]*)$`,
);
// The first word left must say what the item does. Anything else ("is a result of …", "was recommended …") keeps
// the city's full sentence.
const DOES_WORD = /^(?:would|will|does|[a-z]+s|[a-z]+ed)\b/;
const NOT_DOES = /^(?:is|was|has|its|this|as)\b/;

/**
 * The city's summary without its opening sponsor clause, for a section already titled "Authored and co-sponsored":
 * "This amendment, sponsored by Councilmember X, corrects typos." → "Corrects typos." Any text that does not match
 * the pattern exactly, or where what is left does not start with what the item does, comes back unchanged.
 */
export function trimSponsorClause(text) {
  const s = String(text || '').trim();
  const m = SPONSOR_OPENING.exec(s);
  if (!m) return s;
  const rest = m[1].trim();
  if (!/^[a-z]/.test(rest) || NOT_DOES.test(rest) || !DOES_WORD.test(rest) || rest.length < 12) return s;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

/** A city PDF link, opened at the page the API names when it names one. */
export function pdfHref(url, page) {
  if (!url) return '';
  const n = Number(page);
  return Number.isInteger(n) && n > 0 ? `${url.split('#')[0]}#page=${n}` : url;
}

/** The "At a glance" box for a city council member. */
export function councilGlance({ name, committees = [], items = [], sponsorships = [] }) {
  const who = name || 'This member';
  const calls = items.flatMap((i) => i.votes || []);
  const dates = items.flatMap((i) => [...(i.votes || []).map((v) => v.meeting_date), i.pending && i.pending.meeting_date]);
  const sentences = [];
  const c = committeeSentence(who, committees);
  if (c) sentences.push(c);
  const own = sponsorships.filter((s) => !s.amendment_label);
  const amendments = sponsorships.length - own.length;
  if (sponsorships.length) {
    const ceremonial = own.filter((s) => isCeremonial(s.title)).length;
    const parts = [];
    if (own.length) parts.push(`${plural(own.length, 'ordinance or resolution', 'ordinances or resolutions')}${ceremonial ? ` (${ceremonial} ceremonial)` : ''}`);
    if (amendments) parts.push(plural(amendments, 'amendment'));
    sentences.push(`The city's records name ${c ? 'them' : who} as sponsor or co-sponsor of ${parts.join(' and ')}.`);
  }
  if (items.length) {
    sentences.push(`This record has ${plural(calls.length, 'vote')} on ${plural(items.length, 'item')}${rangeClause(dates.filter(Boolean))}.`);
  }
  const stats = [];
  if (calls.length) stats.push({ label: 'Votes on file', value: calls.length }, ...positionStats(calls.map((v) => v.position)));
  if (own.length) stats.push({ label: 'Items sponsored', value: own.length });
  if (amendments) stats.push({ label: 'Amendments', value: amendments });
  return { sentences, stats };
}

/**
 * Committee seats in the record's shape. The committees endpoint comes first; when it has none, the seats
 * listed on the politician record ({ name, position }) stand in, so no profile loses the committees it showed.
 */
export function committeeSeats(committees, politicianCommittees) {
  if (committees && committees.length) return committees;
  return (politicianCommittees || [])
    .filter((c) => c && c.name)
    .map((c) => ({ committee_name: c.name, role: c.position || 'member', url: (c.urls || [])[0] }));
}

/**
 * The profile's "Record in office" overview: where the record comes from, a note when it is from an
 * earlier office, the same summary and counts as the record page's "At a glance" box, and committee seats.
 * `show` is false when nothing is on file (a county treasurer, for example), and the profile then shows nothing.
 */
export function recordOverview({ pol = {}, record }) {
  const { committees = [], leadership = [], bills = [], votes = [], council = { total: 0, items: [] }, sponsorships = { items: [] } } =
    record || {};
  const name = (pol.preferred_name || `${pol.first_name || ''} ${pol.last_name || ''}`).trim();
  const seats = committeeSeats(committees, pol.committees);
  const isCouncil = council.total > 0;
  // Committee seats are listed below the summary, so the summary leaves them out.
  const glance = isCouncil
    ? councilGlance({ name, items: council.items, sponsorships: sponsorships.items })
    : legislativeGlance({ name, bills, votes });
  const source = isCouncil ? { level: null, body: '', detail: '' } : recordSource({ bills, votes });
  const body = source.body || pol.chamber_name_formal || '';
  const note = isCouncil
    ? ''
    : earlierOfficeNote({ name, districtType: pol.district_type, officeTitle: pol.office_title, source });
  // The summary was built without committees, so it must not claim there are none when seats are listed below.
  const sentences = seats.length
    ? glance.sentences.map((t) => (t === 'No sponsored bills or committee seats are on file for it.' ? 'No sponsored bills are on file for it.' : t))
    : glance.sentences;
  const hasRecord = sentences.length > 0 || glance.stats.length > 0;
  return {
    show: hasRecord || seats.length > 0 || leadership.length > 0,
    hasRecord,
    body,
    detail: source.detail,
    note,
    sentences,
    stats: glance.stats,
    committees: sortCommittees(seats),
    leadership,
  };
}
