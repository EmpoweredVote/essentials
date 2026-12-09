/**
 * The profile page's half of the record deadline — source-text and pure-logic only (no jsdom, no
 * React render), matching src/pages/Profile.seatTransition.test.js.
 *
 * loadProfileCore now stops waiting on a stalled record so the page can appear at all. That is only
 * half a fix: the page has to put the record in when it finally lands. A deadline whose caller
 * ignores `lateRecord` trades a blank page for a profile that silently has no record in office —
 * so these pin the lane, not just the helper.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const SRC = readFileSync(new URL('./Profile.jsx', import.meta.url), 'utf8');

describe('the page takes the record the deadline handed back', () => {
  it('reads lateRecord off the loaded core', () => {
    expect(SRC).toMatch(/const\s+lateRecord\s*=\s*coreReady\s*\?\s*core\.lateRecord\s*:\s*null/);
  });

  // The whole point: the late record is awaited and written back into core, so the section fills in.
  it('awaits it and puts the record into state', () => {
    expect(SRC).toMatch(/lateRecord\.then\s*\(/);
    expect(SRC).toMatch(/setCore\s*\(\s*\(c\)\s*=>/);
    expect(SRC).toMatch(/\.\.\.c,\s*record,\s*lateRecord:\s*null/);
  });

  // 🔴 Clearing lateRecord as it lands is what stops the effect re-running on its own setCore.
  it('clears lateRecord when it lands, so the effect settles', () => {
    const effect = SRC.slice(SRC.indexOf('const lateRecord ='));
    expect(effect).toMatch(/lateRecord:\s*null/);
  });

  // A late record arriving after the visitor moved to another person must not be written over them.
  it('guards the write against a stale arrival', () => {
    expect(SRC).toMatch(/c\.lateRecord\s*===\s*lateRecord/);
    expect(SRC).toMatch(/let\s+live\s*=\s*true[\s\S]{0,400}live\s*=\s*false/);
  });

  // The error fallback stands in for a whole core, so it has to carry the same shape.
  it('gives the error fallback the same shape, so nothing reads undefined', () => {
    const fallback = SRC.match(/return\s*\{\s*id,\s*pol:\s*\{\},[^}]*\}/);
    expect(fallback, 'the loadProfileCore catch fallback').toBeTruthy();
    expect(fallback[0]).toContain('lateRecord: null');
  });
});
