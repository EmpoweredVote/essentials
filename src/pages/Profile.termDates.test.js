/**
 * The profile page's term row — source-text and pure-logic only (no jsdom, no
 * React render), matching Profile.seatTransition.test.js.
 *
 * The page had this data all along and drew nothing with it: term_end and
 * term_date_precision have been on GET /essentials/politicians/:id the whole
 * time, and Profile.jsx read term_end only as an input to getSeatBallotStatus.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { formatTermEnd } from '../utils/termDates.js';

const SRC = readFileSync(new URL('./Profile.jsx', import.meta.url), 'utf8');

// ⚠ Assert on the CODE, not the word. The comment above the term row names
// pol.term_start to explain why it is withheld, and a plain substring check
// matches that prose and fails — the same trap Profile.seatTransition.test.js
// hit with buildTransitionModel.
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('the profile page draws the term end it was already given', () => {
  it('imports and calls the shared formatter', () => {
    expect(SRC).toMatch(/import\s*\{\s*formatTermEnd\s*\}\s*from\s*'\.\.\/utils\/termDates'/);
    expect(SRC).toMatch(/formatTermEnd\s*\(\s*pol\.term_end\s*,\s*pol\.term_date_precision\s*\)/);
  });

  it('passes term_date_precision, so a year-precision row cannot print a day', () => {
    // Dropping the second argument is the easy "tidy" that silently invents
    // day-level knowledge the corpus does not have.
    expect(SRC).not.toMatch(/formatTermEnd\s*\(\s*pol\.term_end\s*\)/);
  });

  it('🔴 NEVER renders pol.term_start — 880 rows hold a TENURE start', () => {
    // 347 of the 429 sitting US House members carry the date they first
    // entered the House, not the date this term began. Printing it claims
    // Maxine Waters is serving a 36-year term. Nothing on the wire separates
    // the two shapes, so the page must not read the field at all.
    expect(CODE).not.toMatch(/pol\.term_start/);
  });

  it('renders nothing at all when the formatter returns null', () => {
    // An unfilled office_terms row serves '' for every field. The page must
    // not grow an empty label above nothing.
    expect(formatTermEnd('', '')).toBeNull();
    expect(SRC).toMatch(/termEnd\s*(&&|\?)/);
  });

  it('does not reintroduce the ballot-heuristic contradiction', () => {
    // 🔴 The guard that outranks the "on the ballot" guess must survive. A
    // DATED_HANDOVER/DATED_REELECTION still suppresses the heuristic; the term
    // row is a stored fact and agrees with the handover rather than fighting it.
    expect(SRC).toMatch(/const knowsNextTerm\s*=/);
    expect(SRC).toMatch(/knowsNextTerm\s*\?\s*null\s*:\s*getSeatBallotStatus\(/);
  });
});

describe('the formatter over the real rows this page will meet', () => {
  const BEFORE = new Date('2026-12-09T12:00:00Z');

  it('shows Karen Bass an end her successor block agrees with', () => {
    // Bass leaves 2026-12-13; Nithya Raman is sworn in as Mayor on the 14th.
    expect(formatTermEnd('2026-12-13', 'day', BEFORE)).toEqual({
      label: 'Term ends',
      value: 'Dec 13, 2026',
    });
  });

  it('shows every sitting US House member the 119th Congress end date', () => {
    expect(formatTermEnd('2027-01-02T08:00:00.000Z', 'day', BEFORE)).toEqual({
      label: 'Term ends',
      value: 'Jan 2, 2027',
    });
  });

  it("shows an unfilled row nothing — Patrice Lattimore served '' for all three", () => {
    expect(formatTermEnd('', '')).toBeNull();
  });
});
