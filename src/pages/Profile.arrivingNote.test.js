import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * The seat-status block on a profile returns from one of three branches: the seat is on the
 * ballot, the person is a candidate, or neither. `arrivingNoteBlock` was in only the last one,
 * so anyone who was BOTH arriving into a seat and on the ballot saw the ballot banner and was
 * never told they take office — the exact case a voter clicking an incoming name reaches.
 *
 * This guards the SOURCE rather than a render, because the defect is a branch that forgets a
 * line, and a render test only covers the branches someone thought to write. `repNote` is in
 * every branch by construction, so it is the yardstick: if a future branch adds one and not the
 * other, the counts diverge and this fails.
 */
const SRC = readFileSync(fileURLToPath(new URL('./Profile.jsx', import.meta.url)), 'utf8');
const countOf = (needle) =>
  SRC.split(/\r?\n/).filter((l) => l.trim() === needle).length;

describe('the arriving note is rendered from every seat-status branch', () => {
  it('appears as often as repNote, which every branch carries', () => {
    const arriving = countOf('{arrivingNoteBlock}');
    const rep = countOf('{repNote}');
    expect(rep).toBeGreaterThan(0);
    expect(arriving).toBe(rep);
  });

  it('is in all three branches, not just the fallthrough', () => {
    expect(countOf('{arrivingNoteBlock}')).toBe(3);
  });

  it('still computes the note from the politician', () => {
    expect(SRC).toContain('arrivingNote(pol)');
  });
});
