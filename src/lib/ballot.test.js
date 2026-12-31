/**
 * Tests for ballot.js — mergeUpcomingBallot
 *
 * Regression: an LA address returned the county general and the statewide/federal
 * general as two separate election records on the same day, and the old code kept
 * only the first — hiding every state and federal race. These lock in the merge.
 */

import { describe, it, expect } from 'vitest';
import { mergeUpcomingBallot, isShowableRace, filingPhase } from './ballot.js';

const NOW = new Date('2026-09-21T12:00:00');

const race = (district_type, position_name, extra = {}) => ({
  district_type,
  position_name,
  race_id: `${district_type}:${position_name}`,
  candidates: [{ candidate_id: `${position_name}-a` }],
  ...extra,
});

describe('mergeUpcomingBallot', () => {
  it('returns [] for null/empty input', () => {
    expect(mergeUpcomingBallot(null, NOW)).toEqual([]);
    expect(mergeUpcomingBallot([], NOW)).toEqual([]);
  });

  it('merges same-day county + state elections into one ballot (the LA bug)', () => {
    const data = [
      {
        election_id: 'county',
        election_type: 'general',
        election_date: '2026-11-03',
        races: [race('COUNTY', 'LA County Sheriff'), race('LOCAL_EXEC', 'Los Angeles Mayor')],
      },
      {
        election_id: 'state',
        election_type: 'general',
        election_date: '2026-11-03',
        races: [race('NATIONAL_LOWER', 'U.S. Representative District 34')],
      },
    ];
    const out = mergeUpcomingBallot(data, NOW);
    expect(out).toHaveLength(1);
    const names = out[0].races.map((r) => r.position_name);
    expect(names).toContain('LA County Sheriff');
    expect(names).toContain('Los Angeles Mayor');
    expect(names).toContain('U.S. Representative District 34');
    expect(out[0].races).toHaveLength(3);
  });

  it('dedupes a seat across a primary and a general — soonest instance wins', () => {
    const data = [
      {
        election_id: 'general',
        election_type: 'general',
        election_date: '2026-11-03',
        races: [race('NATIONAL_LOWER', 'U.S. Representative District 34')],
      },
      {
        election_id: 'primary',
        election_type: 'primary',
        election_date: '2026-10-01',
        races: [race('NATIONAL_LOWER', 'U.S. Representative District 34', { primary_party: 'Democratic' })],
      },
    ];
    const out = mergeUpcomingBallot(data, NOW);
    const usRep = out[0].races.filter((r) => r.position_name === 'U.S. Representative District 34');
    expect(usRep).toHaveLength(1);
    // The Oct 1 primary is sooner, so it wins and carries its own type/date.
    expect(usRep[0].election_type).toBe('primary');
    expect(usRep[0].election_date).toBe('2026-10-01');
  });

  it('keeps distinct same-titled races within a single election (no over-dedupe)', () => {
    const data = [
      {
        election_id: 'e1',
        election_type: 'general',
        election_date: '2026-11-03',
        races: [
          race('JUDICIAL', 'Judge', { race_id: 'seat-1', candidates: [{ candidate_id: 'x' }] }),
          race('JUDICIAL', 'Judge', { race_id: 'seat-2', candidates: [{ candidate_id: 'y' }] }),
        ],
      },
    ];
    const out = mergeUpcomingBallot(data, NOW);
    expect(out[0].races).toHaveLength(2);
  });

  it('tags each race with its own election type/date', () => {
    const data = [
      {
        election_id: 'state',
        election_type: 'general',
        election_date: '2026-11-03',
        races: [race('STATE_EXEC', 'CA Governor')],
      },
    ];
    const out = mergeUpcomingBallot(data, NOW);
    expect(out[0].races[0].election_type).toBe('general');
    expect(out[0].races[0].election_date).toBe('2026-11-03');
  });

  it('ignores past elections when an upcoming one exists', () => {
    const data = [
      {
        election_id: 'past',
        election_type: 'primary',
        election_date: '2026-06-02',
        races: [race('STATE_UPPER', 'CA State Senate District 26')],
      },
      {
        election_id: 'future',
        election_type: 'general',
        election_date: '2026-11-03',
        races: [race('LOCAL_EXEC', 'Los Angeles Mayor')],
      },
    ];
    const out = mergeUpcomingBallot(data, NOW);
    const names = out[0].races.map((r) => r.position_name);
    expect(names).toEqual(['Los Angeles Mayor']);
  });

  it('falls back to the most recent past election when none are upcoming', () => {
    const data = [
      { election_id: 'old', election_type: 'general', election_date: '2024-11-05', races: [race('LOCAL_EXEC', 'Old Mayor')] },
      { election_id: 'recent', election_type: 'primary', election_date: '2026-06-02', races: [race('COUNTY', 'Recent Race')] },
    ];
    const out = mergeUpcomingBallot(data, NOW);
    expect(out).toHaveLength(1);
    expect(out[0].election_id).toBe('recent');
  });

  it('includes an election dated exactly today', () => {
    const data = [
      { election_id: 'today', election_type: 'general', election_date: '2026-09-21', races: [race('COUNTY', 'Today Race')] },
    ];
    const out = mergeUpcomingBallot(data, NOW);
    expect(out).toHaveLength(1);
    expect(out[0].races.map((r) => r.position_name)).toEqual(['Today Race']);
  });

  // The Collin County case: November just ended, and May's seats are known before filing opens.
  const may = (races) => ({
    election_id: 'may', election_type: 'general', election_date: '2027-05-01', jurisdiction_level: 'city', races,
  });
  const november = {
    election_id: 'nov', election_type: 'general', election_date: '2026-11-03', races: [race('STATE_EXEC', 'Texas Governor')],
  };
  const openSeat = race('LOCAL', 'Allen Council Member Place 1', {
    candidates: [], filing_opens: '2027-01-13', filing_closes: '2027-02-12',
  });
  const DEC_30 = new Date('2026-12-30T12:00:00');

  it('lists the upcoming election first, then the last general marked as past', () => {
    const out = mergeUpcomingBallot([november, may([openSeat])], DEC_30);
    expect(out.map((e) => [e.election_date, e.is_past])).toEqual([['2027-05-01', false], ['2026-11-03', true]]);
  });

  it('does not let an upcoming shell with no filing window hide the last ballot', () => {
    const shell = race('LOCAL', 'Allen Council Member Place 1', { candidates: [] });
    const out = mergeUpcomingBallot([november, may([shell])], DEC_30);
    expect(out.map((e) => [e.election_date, e.is_past])).toEqual([['2026-11-03', true]]);
  });

  it('still lists the upcoming election once the API stops serving November', () => {
    const out = mergeUpcomingBallot([may([openSeat])], new Date('2027-01-01T12:00:00'));
    expect(out).toHaveLength(1);
    expect(out[0].is_past).toBe(false);
    expect(out[0].races).toHaveLength(1);
  });

  it('merges every record of the last election day, so no level of a past ballot is dropped', () => {
    const county = { ...november, election_id: 'county', races: [race('COUNTY', 'Collin County Judge')] };
    const out = mergeUpcomingBallot([county, november], DEC_30);
    expect(out).toHaveLength(1);
    expect(out[0].races.map((r) => r.position_name)).toEqual(['Collin County Judge', 'Texas Governor']);
  });
});

describe('isShowableRace', () => {
  it('shows an empty race only when it carries a filing window', () => {
    expect(isShowableRace({ candidates: [] })).toBe(false);
    expect(isShowableRace({ candidates: [], filing_closes: null })).toBe(false);
    expect(isShowableRace({ candidates: [], filing_closes: '2027-02-12' })).toBe(true);
    expect(isShowableRace({ candidates: [{ candidate_id: 'a' }] })).toBe(true);
  });
});

describe('filingPhase', () => {
  const r = { filing_opens: '2027-01-13', filing_closes: '2027-02-12' };
  const on = (y, m, d, h = 12) => filingPhase(r, new Date(y, m - 1, d, h));
  it('counts both filing days as open', () => {
    expect(on(2027, 1, 12, 23)).toBe('before');
    expect(on(2027, 1, 13, 0)).toBe('open');
    expect(on(2027, 2, 12, 23)).toBe('open');
    expect(on(2027, 2, 13, 0)).toBe('closed');
  });
  it('is null without a window', () => {
    expect(filingPhase({ candidates: [] })).toBe(null);
  });
});
