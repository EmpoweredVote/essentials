/**
 * The vacant card on the results page — source-text and pure-logic only (no jsdom, no React
 * render), matching src/pages/Profile.seatTransition.test.js.
 *
 * Two separate defects are pinned here:
 *
 *  1. The card decided vacancy from `pol.is_vacant`, a CACHED FLAG on the office. It disagrees
 *     with reality in both directions, and it cannot flip on its own date — so a seat that
 *     empties on a known day kept showing its departed holder. See src/lib/seatOccupancy.js.
 *
 *  2. The card rendered no explanation at all. EV-Accounts CC_0299 wrote voter-facing sentences
 *     onto 20 California seats and closed with "WHETHER THE CARD RENDERS IT CANNOT BE CHECKED
 *     FROM THIS REPO" — it did not. `office_description` appeared nowhere in this codebase, so
 *     every one of those sentences reached the API and was never shown to anyone.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { isSeatVacant } from '../lib/seatOccupancy.js';

const SRC = readFileSync(new URL('./Results.jsx', import.meta.url), 'utf8');

/** The vacant-card branch only, so a match elsewhere on the page cannot satisfy these. */
const VACANT_BRANCH = SRC.slice(SRC.indexOf('if (isVacant) {'), SRC.indexOf('const hasStances'));

describe('the vacant card explains itself', () => {
  it('renders the seat description, so an empty seat says why it is empty', () => {
    expect(VACANT_BRANCH).toContain('office_description');
  });

  it('keeps the successor block — an empty seat is where "who is arriving" matters most', () => {
    expect(VACANT_BRANCH).toContain('SeatTransition');
  });
});

describe('the vacant card asks the derived question, not the cached flag', () => {
  it('decides vacancy with isSeatVacant', () => {
    expect(SRC).toMatch(/const isVacant = isSeatVacant\(pol\)/);
  });

  it('never reads pol.is_vacant for the display decision', () => {
    expect(SRC).not.toMatch(/const isVacant = pol\.is_vacant/);
  });

  // The two directions the flag gets wrong, asserted against real logic rather than source text.
  it('shows a sitting officeholder rather than an empty card when the flag is stale', () => {
    expect(isSeatVacant({ seat_status: 'held', is_vacant: true })).toBe(false);
  });

  it('shows an empty seat as vacant even though nobody flagged it', () => {
    expect(isSeatVacant({ seat_status: 'vacant', is_vacant: false })).toBe(true);
  });
});
