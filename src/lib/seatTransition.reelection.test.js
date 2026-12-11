/**
 * arrivingNote must not announce an arrival at a seat the person ALREADY HOLDS.
 *
 * The defect: `arrivingNote` asked only "is there a title and a date", never "is this the seat
 * I am already sitting in". On a re-elected member's profile the page therefore printed both
 *
 *     Takes office as City Controller on December 14, 2026     <- arrivingNote
 *     Re-elected — next term begins December 14, 2026          <- buildSeatTransition
 *
 * The second is right; the first tells a voter their sitting controller is an incoming
 * stranger. Found by opening a live page after CC_0610, not by any gate.
 *
 * MEASURED COHORTS (read-only against production, 2026-12-10) — every fixture below is a real
 * API payload, not an invented one:
 *   A   608 people arriving with NO current seat ....... the note is the WHOLE point, must stay
 *   B 1,037 people arriving at the seat they hold ...... the bug, must go silent
 *   C   120 people holding one seat, arriving at ANOTHER must stay
 *
 * 🔴 WHY THE OBVIOUS FIXES ARE WRONG.
 * Date equality alone fails: Erika Uyterhoeven's `incoming_on` is 2027-01-06 and her
 * `arriving_on` is ALSO 2027-01-06 — yet she is leaving the 27th Middlesex House seat for a
 * Senate seat, and Ben Ewen-Campen is the one arriving behind her. Dates coincide across
 * different seats all the time; only the PERSON separates the two cases.
 * Title equality is no good either: two distinct seats can share a title (essentials #310 exists
 * because of exactly that), so matching on it would silence real arrivals.
 */

import { describe, it, expect } from 'vitest';
import { arrivingNote, buildSeatTransition, CASES } from './seatTransition.js';

// Live GET /essentials/politicians/590fd6ec-… on 2026-12-10, trimmed to the fields in play.
const MEJIA = {
  id: '590fd6ec-3194-43af-97fc-25490490c565',
  full_name: 'Kenneth Mejia',
  office_title: 'City Controller',
  term_end: '2026-12-13',
  arriving_office_title: 'City Controller',
  arriving_on: '2026-12-14',
  incoming_holder_id: '590fd6ec-3194-43af-97fc-25490490c565', // himself
  incoming_holder_name: 'Kenneth Mejia',
  incoming_on: '2026-12-14',
};

// Live GET on 98291d86-… — cohort C. Note incoming_on === arriving_on.
const UYTERHOEVEN = {
  id: '98291d86-d42d-49d0-a5b2-d689a8154b15',
  full_name: 'Erika Uyterhoeven',
  office_title: 'Representative, 27th Middlesex District',
  term_end: '2027-01-05',
  arriving_office_title: 'Senator, Second Middlesex District',
  arriving_on: '2027-01-06',
  incoming_holder_id: '073a3e12-55bb-4c88-9bd9-3333b93f40cd', // somebody else
  incoming_holder_name: 'Ben Ewen-Campen',
  incoming_on: '2027-01-06',
};

// Live GET on 6a04d1f3-… — cohort A, the page this feature was built for.
const CARL = {
  id: '6a04d1f3-1065-45cb-9084-60906a70383b',
  full_name: 'Jerry Carl',
  office_title: '',
  term_end: '',
  arriving_office_title: 'U.S. Representative',
  arriving_on: '2027-01-03',
  incoming_holder_id: null,
  incoming_holder_name: null,
  incoming_on: null,
};

describe('arrivingNote does not announce a seat the person already holds', () => {
  it('is silent for a re-elected member (cohort B — 1,037 profiles)', () => {
    expect(arrivingNote(MEJIA)).toBeNull();
  });

  it('still speaks for someone moving to a DIFFERENT seat on the same day (cohort C)', () => {
    expect(arrivingNote(UYTERHOEVEN)).toBe(
      'Takes office as Senator, Second Middlesex District on January 6, 2027'
    );
  });

  it('still speaks for someone with no current seat (cohort A)', () => {
    expect(arrivingNote(CARL)).toBe('Takes office as U.S. Representative on January 3, 2027');
  });

  // Correct by construction, not merely by today's data: this overlap measures 0 people right
  // now, so without this test a bare "suppress on re-election" would look perfectly fine.
  it('keeps the note when re-election and arrival are on DIFFERENT days', () => {
    const both = { ...MEJIA, arriving_office_title: 'Mayor', arriving_on: '2027-07-01' };
    expect(arrivingNote(both)).toBe('Takes office as Mayor on July 1, 2027');
  });
});

/**
 * The invariant the page actually needs. Profile.jsx renders `arrivingNoteBlock` and
 * `transitionBlock` from the same `pol`, unconditionally and side by side — so the two helpers
 * must never both produce a sentence about the same arrival. Asserting it here, over the real
 * payloads, is what a test of either helper alone kept missing.
 */
describe('the two blocks a profile renders never both describe one arrival', () => {
  for (const pol of [MEJIA, UYTERHOEVEN, CARL]) {
    it(`${pol.full_name}: at most one of them speaks about the arrival`, () => {
      const note = arrivingNote(pol);
      const reelected = buildSeatTransition(pol).case === CASES.DATED_REELECTION;
      expect(note !== null && reelected).toBe(false);
    });
  }
});
