/**
 * Unit tests for ElectionsView.jsx — the exported wording rules only (no jsdom, no render),
 * matching src/components/SeatTransition.test.js.
 */
import { describe, it, expect } from 'vitest';
import { electionHeading, filingNotice } from './ElectionsView.jsx';

describe('electionHeading', () => {
  it('labels a finished election as past', () => {
    expect(electionHeading({ is_past: true, election_date: '2026-11-03', races: [{}] })).toEqual({
      title: 'Past election', date: 'November 3, 2026', note: 'This election is over.',
    });
  });

  it('names no single date when the merged ballot has several', () => {
    const races = [{ election_date: '2027-05-01' }, { election_date: '2027-06-12' }];
    expect(electionHeading({ is_past: false, election_date: '2027-05-01', races })).toEqual({
      title: 'Upcoming elections', date: '', note: null,
    });
  });
});

describe('filingNotice', () => {
  const race = { filing_opens: '2027-01-13', filing_closes: '2027-02-12' };
  it('gives the dates before and during filing', () => {
    const before = filingNotice(race, new Date(2026, 11, 31, 12));
    expect(before.title).toBe('Candidates can file from January 13, 2027');
    expect(before.body).toContain('Filing closes February 12, 2027');
    expect(filingNotice(race, new Date(2027, 0, 20, 12)).title).toBe('Candidates can file until February 12, 2027');
  });

  // We load candidates by hand after a city posts them, so an empty list is our lag, not a fact.
  it('never claims that nobody filed', () => {
    const { title, body } = filingNotice(race, new Date(2027, 1, 20, 12));
    expect(`${title} ${body}`).toBe('Filing closed February 12, 2027 We have not added the candidates yet.');
  });

  it('is null without a filing window', () => {
    expect(filingNotice({})).toBe(null);
  });
});
