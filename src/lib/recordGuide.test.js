import { describe, it, expect } from 'vitest';
import {
  formatDate,
  formatDateRange,
  formatBillNumber,
  isCeremonial,
  readableTitle,
  positionWord,
  positionKind,
  groupVotesByBill,
  recordOverview,
  committeeSeats,
  recordSource,
  earlierOfficeNote,
  sortCommittees,
  legislativeGlance,
  councilGlance,
  shortCategory,
  questionStatesOutcome,
  voteResultWord,
  groupSponsorships,
  sponsorPartners,
  pdfHref,
  itemNoun,
  trimSponsorClause,
} from './recordGuide';

describe('dates and numbers', () => {
  it('formats dates from the text, not the timezone', () => {
    expect(formatDate('2026-02-27T00:00:00.000Z')).toBe('Feb 27, 2026');
  });
  it('shortens a range within one year', () => {
    expect(formatDateRange(['2026-02-27', '2026-02-23'])).toBe('Feb 23 – Feb 27, 2026');
    expect(formatDateRange(['2020-12-02', '2026-11-04'])).toBe('Dec 2, 2020 – Nov 4, 2026');
  });
  it('drops leading zeros from state bill numbers only', () => {
    expect(formatBillNumber('SB0239')).toBe('SB 239');
    expect(formatBillNumber('HCR0024')).toBe('HCR 24');
    expect(formatBillNumber('HR 8404')).toBe('HR 8404');
    expect(formatBillNumber('Ord 2026-22')).toBe('Ord 2026-22');
  });
});

describe('ceremonial resolutions', () => {
  it('recognises recognitions, honors and memorials', () => {
    expect(isCeremonial('Memorializing Lee Hamilton.')).toBe(true);
    expect(isCeremonial('Recognizing Heisman Trophy winner Fernando Mendoza.')).toBe(true);
    expect(isCeremonial('Honoring Don Fischer.')).toBe(true);
    expect(isCeremonial('Celebrating the 25th anniversary of the Adopt-A-Block program.')).toBe(true);
  });
  it('leaves policy bills alone', () => {
    expect(isCeremonial('Natural resource entrance fees.')).toBe(false);
    expect(isCeremonial('Signal jamming devices.')).toBe(false);
    expect(isCeremonial('Condemning religious persecution worldwide.')).toBe(false);
  });
});

describe('readableTitle', () => {
  it('turns all-capital city titles into title case and keeps acronyms', () => {
    expect(readableTitle('APPROVING AGREEMENT WITH THE COMMUNITY JUSTICE AND MEDIATION CENTER (CJAM) TO FACILITATE SESSIONS')).toBe(
      'Approving Agreement with the Community Justice and Mediation Center (CJAM) to Facilitate Sessions',
    );
  });
  it('leaves mixed-case titles as written', () => {
    const t = 'To Amend Title 2 of the Bloomington Municipal Code Entitled "Administration and Personnel"';
    expect(readableTitle(t)).toBe(t);
  });
});

describe('positions', () => {
  it('uses plain words and ballot-mark kinds', () => {
    expect(positionWord('yea')).toBe('Yes');
    expect(positionWord('nay')).toBe('No');
    expect(positionWord('not_voting')).toBe('Did not vote');
    expect(positionKind('yea')).toBe('yes');
    expect(positionKind('absent')).toBe('other');
  });
});

describe('groupVotesByBill', () => {
  it('puts every vote on a bill under one entry, newest first', () => {
    const groups = groupVotesByBill([
      { id: 1, bill_id: 'a', bill_number: 'SB0239', bill_title: 'Education', vote_date: '2026-02-24' },
      { id: 2, bill_id: 'b', bill_number: 'SB0256', bill_title: 'Foreign agents', vote_date: '2026-02-26' },
      { id: 3, bill_id: 'a', bill_number: 'SB0239', bill_title: 'Education', vote_date: '2026-02-27' },
    ]);
    expect(groups.map((g) => g.number)).toEqual(['SB0239', 'SB0256']);
    expect(groups[0].votes.map((v) => v.id)).toEqual([3, 1]);
  });
});

describe('where the record comes from', () => {
  it('reads Congress and its years from a congress.gov link', () => {
    const s = recordSource({ votes: [{ bill_url: 'https://www.congress.gov/bill/117th-congress/house-bill/8404' }] });
    expect(s).toEqual({ level: 'federal', body: 'U.S. Congress', detail: '117th Congress, 2021–2022' });
  });
  it('reads the state from a LegiScan link and names its sessions', () => {
    const s = recordSource({
      bills: [
        { url: 'https://legiscan.com/IN/bill/HB1204/2026', session_name: '2026 Indiana Regular Session' },
        { url: 'https://legiscan.com/IN/bill/HB1245/2025', session_name: '2025 Indiana Regular Session' },
      ],
    });
    expect(s).toEqual({ level: 'state', body: 'Indiana Legislature', detail: '2025 and 2026 Indiana Regular Sessions' });
  });
  it('says when the record is from an earlier office', () => {
    const source = { level: 'federal', body: 'U.S. Congress' };
    expect(earlierOfficeNote({ name: 'Karen Bass', districtType: 'LOCAL_EXEC', officeTitle: 'Mayor', source })).toBe(
      'This record is from Karen Bass’s time in Congress. Karen Bass now serves as Mayor.',
    );
    expect(earlierOfficeNote({ name: 'A', districtType: 'NATIONAL_LOWER', source })).toBe('');
  });
});

describe('At a glance', () => {
  it('counts ceremonial resolutions apart from bills', () => {
    const g = legislativeGlance({
      name: 'Matt Pierce',
      committees: [{ committee_name: 'Utilities', role: 'ranking_member' }, { committee_name: 'Ethics', role: 'member' }],
      bills: [
        { title: 'Signal jamming devices.', is_sponsor: true },
        { title: 'Natural resource entrance fees.', is_sponsor: false },
        { title: 'Honoring Don Fischer.', is_sponsor: false },
      ],
      votes: [
        { bill_id: 'a', position: 'yea', vote_date: '2026-02-27' },
        { bill_id: 'a', position: 'nay', vote_date: '2026-02-24' },
      ],
    });
    expect(g.sentences).toEqual([
      'Matt Pierce sits on 2 committees and is ranking member of Utilities.',
      'They sponsored 1 bill and co-sponsored 1, not counting 1 ceremonial resolution.',
      'This record has 2 votes on 1 bill, from Feb 24 to Feb 27, 2026.',
    ]);
    expect(g.stats).toEqual([
      { label: 'Votes on file', value: 2 },
      { label: 'Voted yes', value: 1 },
      { label: 'Voted no', value: 1 },
      { label: 'Bills sponsored', value: 1 },
      { label: 'Co-sponsored', value: 1 },
    ]);
  });
  it('says plainly when only votes are on file', () => {
    const g = legislativeGlance({ name: 'Karen Bass', votes: [{ bill_id: 'a', position: 'yea', vote_date: '2022-12-08' }] });
    expect(g.sentences[1]).toBe('No sponsored bills or committee seats are on file for it.');
  });
  it('counts a council member’s roll calls', () => {
    const g = councilGlance({
      name: 'Isabel Piedmont-Smith',
      items: [{ votes: [{ position: 'yea', meeting_date: '2026-10-07' }, { position: 'nay', meeting_date: '2026-10-07' }] }],
      sponsorships: [{ title: 'Prohibiting use of plate readers' }],
    });
    expect(g.stats.map((s) => s.value)).toEqual([2, 1, 1, 1]);
  });
});

describe('committees and categories', () => {
  it('puts chairs first', () => {
    const sorted = sortCommittees([{ committee_name: 'B', role: 'member' }, { committee_name: 'A', role: 'chair' }]);
    expect(sorted[0].role).toBe('chair');
  });
  it('shortens Compass category names', () => {
    expect(shortCategory('Healthcare and Social Safety Nets')).toBe('Healthcare');
    expect(shortCategory('Governance, Democracy, and Institutional Reform')).toBe('Governance');
    expect(shortCategory('Judicial & Legal')).toBe('Judicial');
  });
});

describe('questionStatesOutcome', () => {
  it('spots a question that already says how it ended, so no result word can contradict it', () => {
    expect(questionStatesOutcome('House - Concurrence defeated')).toBe(true);
    expect(questionStatesOutcome('House - Amendment #12 (DeLaney) failed')).toBe(true);
    expect(questionStatesOutcome('House - Third reading')).toBe(false);
  });
});

describe('voteResultWord', () => {
  it('keeps a result that agrees with the question and drops one that contradicts it', () => {
    expect(voteResultWord('House - Amendment #12 (DeLaney) failed', 'failed')).toBe('Failed');
    expect(voteResultWord('House - Concurrence defeated', 'passed')).toBe('');
    expect(voteResultWord('House - Third reading', 'passed')).toBe('Passed');
  });
});

describe('council sponsorships', () => {
  const rows = [
    { bill_id: 'b1', number: 'Ord 2026-22', title: 'Plate readers', url: 'u1', amendment_label: 'Amendment 03', role: 'sponsor', co_sponsors: [] },
    { bill_id: 'b2', number: 'Res 2026-19', title: 'Sidewalks', url: '', amendment_label: null, role: 'sponsor', co_sponsors: [] },
    { bill_id: 'b1', number: 'Ord 2026-22', title: 'Plate readers', url: 'u1', amendment_label: null, role: 'sponsor', co_sponsors: [{ name: 'Isak Asare' }] },
    { bill_id: 'b1', number: 'Ord 2026-22', title: 'Plate readers', url: 'u1', amendment_label: 'Amendment 05', role: 'sponsor', co_sponsors: [] },
  ];
  it('groups amendments under their item, keeping the order rows arrive in', () => {
    const g = groupSponsorships(rows);
    expect(g.map((x) => x.number)).toEqual(['Ord 2026-22', 'Res 2026-19']);
    expect(g[0].own.co_sponsors[0].name).toBe('Isak Asare');
    expect(g[0].amendments.map((a) => a.amendment_label)).toEqual(['Amendment 03', 'Amendment 05']);
    expect(g[1].amendments).toEqual([]);
  });
  it('names only who else brought it', () => {
    expect(sponsorPartners({ role: 'sponsor', co_sponsors: [] })).toBe('');
    expect(sponsorPartners({ role: 'sponsor', co_sponsors: [{ name: 'A' }, { name: 'B' }] })).toBe('With A and B');
    expect(sponsorPartners({ role: 'cosponsor', co_sponsors: [] })).toBe('Co-sponsor');
    expect(sponsorPartners({ role: 'cosponsor', co_sponsors: [{ name: 'A' }] })).toBe('Co-sponsor, with A');
  });
  it('opens a city PDF at a page only when the page is known', () => {
    expect(pdfHref('https://x/download', 12)).toBe('https://x/download#page=12');
    expect(pdfHref('https://x/download', null)).toBe('https://x/download');
    expect(pdfHref('', 3)).toBe('');
  });
  it('reads the kind of item from its number', () => {
    expect(itemNoun('App Ord 2026-02')).toBe('ordinance');
    expect(itemNoun('Res 2026-19')).toBe('resolution');
  });
  it('counts items and amendments apart in the glance', () => {
    const g = councilGlance({ name: 'X', sponsorships: rows });
    expect(g.sentences[0]).toBe("The city's records name X as sponsor or co-sponsor of 2 ordinances or resolutions and 2 amendments.");
    expect(g.stats).toEqual([{ label: 'Items sponsored', value: 2 }, { label: 'Amendments', value: 2 }]);
  });
});

// Real Bloomington synopses, as the city printed them.
describe('trimSponsorClause', () => {
  it('drops the opening sponsor clause and starts at what the item does', () => {
    expect(trimSponsorClause('This amendment, sponsored by Councilmember Piedmont-Smith, corrects typographical errors in the definition of “Dwelling, accessory unit (duplex).”'))
      .toBe('Corrects typographical errors in the definition of “Dwelling, accessory unit (duplex).”');
    expect(trimSponsorClause('This amendment is sponsored by Cm. Flaherty. It removes the escalating solid waste disposal service fees.'))
      .toBe('Removes the escalating solid waste disposal service fees.');
    expect(trimSponsorClause('This ordinance is sponsored by Councilmembers Flaherty, Rosenbarger, and Stosberg and amends Title 15, "Vehicles and Traffic."'))
      .toBe('Amends Title 15, "Vehicles and Traffic."');
    expect(trimSponsorClause('This amendment, co-sponsored by Cms. Ruff and Rollo, would change the division of appointments.'))
      .toBe('Would change the division of appointments.');
    expect(trimSponsorClause('This Resolution sponsored by Councilmember Asare distributes funds from the Jack Hopkins Social Services Grant Program.'))
      .toBe('Distributes funds from the Jack Hopkins Social Services Grant Program.');
    expect(trimSponsorClause('This resolution is sponsored by Councilmember Flaherty and Councilmember Piedmont-Smith, and it dissolves the Climate Action & Resilience Committee.'))
      .toBe('Dissolves the Climate Action & Resilience Committee.');
  });
  it('does not eat a lowercase word as a name', () => {
    expect(trimSponsorClause('This amendment, sponsored by Cm. Asare, would, in three instances, explicitly name the Mayor.'))
      .toBe('Would, in three instances, explicitly name the Mayor.');
  });
  it('keeps the full text when what follows is not what the item does', () => {
    const keep = [
      'This ordinance is sponsored by Councilmember Piedmont-Smith and is a result of the work done by the Special Committee on Council Processes in 2024.',
      'This Reasonable Condition (03) is sponsored by Cm. Piedmont-Smith and was recommended by the Environmental Commission. It adds certain accessory uses.',
      'This Reasonable Condition (08) is sponsored by Cm. Piedmont-Smith at the request of Planning staff. Ideally, the traffic study is done first.',
      'This amendment is sponsored by Cm. Piedmont-Smith. If this amendment is adopted, the tenants would have to sign a new affidavit.',
      'This Reasonable Condition is sponsored by Cm. Flaherty and Cm. Volan. It is intended to better align the project with the plan.',
      'This ordinance is sponsored by Councilmembers Piedmont-Smith and Rollo.',
      'This salary ordinance establishes the 2027 maximum salaries for Bloomington City Clerk employees.',
    ];
    for (const t of keep) expect(trimSponsorClause(t)).toBe(t);
    expect(trimSponsorClause(null)).toBe('');
  });
});

describe('recordOverview', () => {
  const pol = { first_name: 'Ada', last_name: 'Lee', district_type: 'STATE_LOWER', committees: [] };
  const votes = [
    { id: 'v1', bill_id: 'a', bill_number: 'SB0239', position: 'yea', vote_date: '2026-02-20', bill_url: 'https://legiscan.com/IN/bill/SB0239/2026' },
    { id: 'v2', bill_id: 'b', bill_number: 'HB1001', position: 'nay', vote_date: '2026-02-27' },
  ];
  const bills = [
    { number: 'HB1100', title: 'Roads', is_sponsor: true, session_name: '2026 Indiana Regular Session' },
    { number: 'SCR0026', title: 'Memorializing Lee Hamilton.', is_sponsor: true },
  ];

  it('summarises a lawmaker\'s record with the record page\'s counts and source', () => {
    const o = recordOverview({ pol, record: { bills, votes, committees: [{ committee_name: 'Roads', role: 'chair' }] } });
    expect(o.show).toBe(true);
    expect(o.body).toBe('Indiana Legislature');
    expect(o.stats.find((s) => s.label === 'Votes on file').value).toBe(2);
    expect(o.stats.find((s) => s.label === 'Bills sponsored').value).toBe(1);
    // Committees are listed apart, so the summary does not repeat them.
    expect(o.sentences.join(' ')).not.toMatch(/committee/);
    expect(o.committees[0].committee_name).toBe('Roads');
  });

  it('does not say no committee seats are on file when it lists some', () => {
    const o = recordOverview({ pol, record: { votes, committees: [{ committee_name: 'Roads', role: 'member' }] } });
    expect(o.sentences.join(' ')).toMatch(/No sponsored bills are on file/);
    expect(o.sentences.join(' ')).not.toMatch(/committee seats/);
  });

  it('notes a record from an earlier office', () => {
    const o = recordOverview({
      pol: { first_name: 'Karen', last_name: 'Bass', district_type: 'LOCAL_EXEC', office_title: 'Mayor' },
      record: { votes: [{ id: 'v', bill_id: 'x', position: 'yea', vote_date: '2022-12-08', bill_url: 'https://www.congress.gov/bill/117th-congress/house-bill/8404' }] },
    });
    expect(o.note).toMatch(/Karen Bass now serves as Mayor/);
  });

  it('shows committees alone when there are no votes or bills', () => {
    const o = recordOverview({ pol: { ...pol, committees: [{ name: 'Fiscal Committee', position: 'member' }] }, record: {} });
    expect(o.show).toBe(true);
    expect(o.hasRecord).toBe(false);
    expect(o.committees.map((c) => c.committee_name)).toEqual(['Fiscal Committee']);
  });

  it('hides for an office with nothing on file, such as a county treasurer', () => {
    expect(recordOverview({ pol: { first_name: 'Pat', district_type: 'COUNTY' }, record: {} }).show).toBe(false);
  });
});

describe('committeeSeats', () => {
  it('prefers the committees endpoint over the politician record', () => {
    expect(committeeSeats([{ committee_name: 'A' }], [{ name: 'B' }])).toEqual([{ committee_name: 'A' }]);
    expect(committeeSeats([], [{ name: 'B', position: 'chair', urls: ['u'] }])).toEqual([{ committee_name: 'B', role: 'chair', url: 'u' }]);
  });
});
