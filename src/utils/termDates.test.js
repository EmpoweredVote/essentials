import { describe, it, expect } from 'vitest';
import { formatTermEnd } from './termDates';

// Every date below is a real stored value, measured on prod 2026-12-09.
// All 429 sitting US House members carry term_end 2027-01-02. Karen Bass's
// 2026-12-13 is the day before Nithya Raman is sworn in as Mayor. No invented
// dates.
//
// 🔴 THE START IS DELIBERATELY NOT SHOWN. 880 of ~4,700 seated rows hold a
// TENURE start where a TERM start belongs — 347 of the 429 US House members
// among them, whose office_terms.source reads "start of current unbroken rep
// service". Printing it would have claimed Maxine Waters is serving a 36-year
// term. Nothing the API serves distinguishes the two shapes, so the start is
// withheld until the data is repaired. See the module header.

const JAN_2027 = new Date('2027-06-01T12:00:00Z'); // after the 119th Congress ends

describe('formatTermEnd', () => {
  it('prints a day-precision end date', () => {
    expect(formatTermEnd('2027-01-02', 'day', new Date('2026-12-09T12:00:00Z'))).toEqual({
      label: 'Term ends',
      value: 'Jan 2, 2027',
    });
  });

  it('never prints a day for a YEAR-precision row', () => {
    expect(formatTermEnd('2028-12-10', 'year', new Date('2026-12-09T12:00:00Z'))).toEqual({
      label: 'Term ends',
      value: '2028',
    });
  });

  it('prints month precision without a day', () => {
    expect(formatTermEnd('2026-12-10', 'month', new Date('2026-01-01T12:00:00Z'))).toEqual({
      label: 'Term ends',
      value: 'Dec 2026',
    });
  });

  it('reads a bare four-digit year', () => {
    expect(formatTermEnd('2028', 'year', new Date('2026-12-09T12:00:00Z')).value).toBe('2028');
  });

  it('says ENDED, past tense, once the date has passed', () => {
    // The seven LA seats expiring 2026-12-13 go stale the moment that date
    // passes. "Term ends Dec 13, 2026" read on Dec 20 is simply wrong tense,
    // and the past tense is the honest signal that the row is behind.
    expect(formatTermEnd('2026-12-13', 'day', JAN_2027)).toEqual({
      label: 'Term ended',
      value: 'Dec 13, 2026',
    });
  });

  it('treats the end date itself as still current', () => {
    expect(formatTermEnd('2026-12-13', 'day', new Date('2026-12-13T12:00:00Z')).label)
      .toBe('Term ends');
  });

  it('returns null when no end date is stored', () => {
    // An open-ended term is the convention for "this is the current term", and
    // an unfilled office_terms row serves EMPTY STRINGS, not nulls.
    expect(formatTermEnd('', 'day')).toBeNull();
    expect(formatTermEnd(null, null)).toBeNull();
    expect(formatTermEnd(undefined, undefined)).toBeNull();
  });

  it('treats an absent precision as a day', () => {
    // term_date_precision is the START's precision, and the serving COALESCE
    // makes it '' whenever term_start is NULL.
    expect(formatTermEnd('2027-01-02', '', new Date('2026-12-09T12:00:00Z')).value)
      .toBe('Jan 2, 2027');
  });

  it('does not shift a date across a timezone boundary', () => {
    // new Date('2027-01-02') is UTC midnight, which renders as Jan 1 west of
    // Greenwich — it would retire the 119th Congress a day early.
    expect(formatTermEnd('2027-01-02', 'day', new Date('2026-12-09T12:00:00Z')).value)
      .toBe('Jan 2, 2027');
  });

  it('handles a full ISO timestamp, not just a date', () => {
    // current_office_holders serves term_end as 2027-01-02T08:00:00.000Z.
    expect(formatTermEnd('2027-01-02T08:00:00.000Z', 'day', new Date('2026-12-09T12:00:00Z')).value)
      .toBe('Jan 2, 2027');
  });

  it('returns null rather than printing an unparseable date', () => {
    expect(formatTermEnd('not-a-date', 'day')).toBeNull();
  });
});
