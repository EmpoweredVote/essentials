// Essentials persists a hand flip. Two things are pinned here.
//
// 1. The signed-out gate, as a real unit test of a pure helper.
// 2. The WIRING, by reading the source. That is weaker than mounting the provider and
//    firing the callbacks, and it is deliberate: this repo has neither jsdom nor
//    @testing-library/react, and adding them is a repo-wide decision about CI time and
//    dependency surface that this feature has no business making on its own.
//
// 🔴 The assertion that earns its keep is "batchInvertSpokes does NOT write". Results.jsx
// drives that callback from a useEffect, so persisting there would push ~60 rows to the
// account from something the person never did.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { orientationWriteFor } from '../lib/compass';

const src = readFileSync(new URL('./CompassContext.jsx', import.meta.url), 'utf8');

// A top-level `const <name> = useCallback(` body, up to the next top-level const.
function callbackBody(name) {
  const start = src.indexOf(`const ${name} = useCallback(`);
  if (start === -1) throw new Error(`${name} not found in CompassContext.jsx`);
  const rest = src.slice(start + `const ${name} = useCallback(`.length);
  const next = rest.search(/\r?\n {2}const /);
  return next === -1 ? rest : rest.slice(0, next);
}

const allTopics = [
  { id: 'id-a', short_title: 'A' },
  { id: 'id-b', short_title: 'B' },
];

describe('orientationWriteFor', () => {
  it('writes nothing when signed out', () => {
    // Not "a request the server answers 200 null" — no request at all.
    expect(orientationWriteFor({ isLoggedIn: false, prevMap: {}, nextMap: { A: true }, allTopics })).toEqual([]);
  });

  it('writes the changed topics when signed in', () => {
    expect(orientationWriteFor({ isLoggedIn: true, prevMap: {}, nextMap: { A: true }, allTopics }))
      .toEqual([{ topicId: 'id-a', inverted: true }]);
  });

  it('writes nothing when signed in but nothing changed', () => {
    expect(orientationWriteFor({ isLoggedIn: true, prevMap: { A: true }, nextMap: { A: true }, allTopics })).toEqual([]);
  });
});

describe('CompassContext orientation wiring', () => {
  it('creates one writer for the provider', () => {
    expect(src).toMatch(/makeOrientationWriter\(\s*putSpokeOrientation\s*\)/);
  });

  it('persists a single-spoke toggle', () => {
    expect(callbackBody('toggleInversion')).toMatch(/orientationWriterRef\.current\.write/);
  });

  it('batchInvertSpokes does NOT persist', () => {
    // The local-only path. Results.jsx's auto-apply effect depends on this.
    expect(callbackBody('batchInvertSpokes')).not.toMatch(/\.write\(/);
  });

  it('batchInvertSpokesPersisted does persist', () => {
    expect(callbackBody('batchInvertSpokesPersisted')).toMatch(/orientationWriterRef\.current\.write/);
  });

  it('resets the writer on sign-out', () => {
    // A held write belongs to the account that made it.
    expect(callbackBody('clearSignedInState')).toMatch(/orientationWriterRef\.current\.reset\(\)/);
  });

  it('exposes batchInvertSpokesPersisted from both context value objects', () => {
    // Missing one gives a confusing `undefined` at only some call sites.
    expect(src.match(/^\s*batchInvertSpokesPersisted,\s*$/gm)?.length).toBe(2);
  });
});
