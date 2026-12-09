/**
 * The profile page's successor block — source-text and pure-logic only (no jsdom, no React
 * render), matching src/components/SeatTransition.test.js.
 *
 * This page had the data and drew nothing: ev-accounts #2033 added `incoming_*` to
 * GET /essentials/politicians/:id, and Profile.jsx still read only `arrivingNote`. These tests
 * pin the three decisions that are easy to "tidy" back into bugs.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CASES, buildSeatTransition } from '../lib/seatTransition.js';

const SRC = readFileSync(new URL('./Profile.jsx', import.meta.url), 'utf8');

describe('the profile page asks the per-seat question', () => {
  // 🔴 buildTransitionModel needs sibling rows to spread a multi-seat race across. This route
  // returns ONE person and `seat_group` is null on it by design, so the group builder can only
  // ever fall through to NONE. Measured live 2026-12-09 on Karen Bass: seat_group null.
  // ⚠ Assert on the CALL, not the word: the comment above the call names buildTransitionModel to
  // explain why it is wrong here, and a plain substring check matches that prose and fails.
  it('calls buildSeatTransition, and never calls buildTransitionModel', () => {
    expect(SRC).toMatch(/buildSeatTransition\s*\(\s*pol\s*\)/);
    expect(SRC).not.toMatch(/buildTransitionModel\s*\(/);
    expect(SRC).not.toMatch(/import[^;]*buildTransitionModel[^;]*;/);
  });

  it('still asks the arriving question too — they are opposite questions, not alternatives', () => {
    expect(SRC).toContain('arrivingNote');
  });

  // Both blocks can be true at once: someone elected to a new seat while being succeeded in the
  // one they hold. Neither may replace the other.
  it('renders the successor block everywhere it renders the arriving note', () => {
    const arriving = SRC.match(/\{arrivingNoteBlock\}/g) || [];
    const transition = SRC.match(/\{transitionBlock\}/g) || [];
    expect(arriving.length).toBeGreaterThan(0);
    expect(transition.length).toBe(arriving.length);
  });
});

describe('a known next term outranks the on-the-ballot heuristic', () => {
  // 🔴 getSeatBallotStatus falls back to "term ends within a year" when the DB has no future
  // election date. Karen Bass, live 2026-12-09: term_end 2026-12-13, both dates empty — so the
  // fallback fired and the page said "This seat is on the ballot / Open seat" five days before
  // her successor takes office. Rendered together the page contradicts itself.
  it('gates the ballot banner on the dated cases', () => {
    expect(SRC).toContain('knowsNextTerm');
    expect(SRC).toMatch(/knowsNextTerm[\s\S]{0,80}\?[\s\S]{0,20}null/);
  });

  it('suppresses it for a dated term only, never for an election result', () => {
    const gate = SRC.slice(SRC.indexOf('const knowsNextTerm'), SRC.indexOf('const ballotStatus'));
    expect(gate).toContain('DATED_HANDOVER');
    expect(gate).toContain('DATED_REELECTION');
    // A result can still be reversed in the canvass and carries no term date, so a seat genuinely
    // on the ballot must keep saying so.
    expect(gate).not.toContain('RESULT_');
  });
});

describe('the cases this page actually produces, from live row shapes', () => {
  // Karen Ruth Bass, GET /essentials/politicians/:id, 2026-12-09.
  const bass = {
    id: '21c9e711-fb18-4afb-884f-08acd2b598ba',
    incoming_holder_id: '26dbe16a-9dff-42c0-939f-5b5e529063ca',
    incoming_holder_name: 'Nithya Raman',
    incoming_on: '2026-12-14',
    pending_winner: null,
    seat_group: null,
  };

  it('draws a handover for the sitting person being succeeded', () => {
    const m = buildSeatTransition(bass);
    expect(m.case).toBe(CASES.DATED_HANDOVER);
    expect(m.lines[0]).toBe('Takes office December 14, 2026');
    expect(m.people).toEqual([{ id: bass.incoming_holder_id, name: 'Nithya Raman' }]);
  });

  // Nithya Raman's own profile, same timestamp: the opposite fields. Her council seat has no
  // successor, so this page must draw nothing — the arriving note speaks for her instead.
  it('draws nothing on the incoming person’s own page', () => {
    const raman = {
      id: '26dbe16a-9dff-42c0-939f-5b5e529063ca',
      incoming_holder_id: null,
      incoming_holder_name: null,
      incoming_on: null,
      pending_winner: null,
      seat_group: null,
      arriving_office_title: 'Mayor',
      arriving_on: '2026-12-14',
    };
    expect(buildSeatTransition(raman).case).toBe(CASES.NONE);
  });

  // 🔴 The self-pointing arrow. If the successor IS the sitting person the page must not draw
  // "Bass → Bass"; seat_group being null here makes buildSeatTransition the only guard.
  it('draws no arrow when the seat returns the person already in it', () => {
    const m = buildSeatTransition({ ...bass, incoming_holder_id: bass.id, incoming_holder_name: 'Karen Ruth Bass' });
    expect(m.case).toBe(CASES.DATED_REELECTION);
    expect(m.people).toEqual([]);
  });
});
