// 🔴 THE GUARD THIS WHOLE DESIGN EXISTS FOR.
//
// Results.jsx auto-applies Stance Max from a useEffect when the answer count crosses 3.
// It is NOT a hand flip. If someone "tidies" it into consistency with the four gesture
// handlers beside it, every affected account silently gains ~60 orientation rows it never
// asked for — and they propagate to Compass and to every other device.
//
// Source-level on purpose: the repo has no jsdom, and this pins the exact line most likely
// to be changed by someone who has not read the design doc.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const results = readFileSync(new URL('./Results.jsx', import.meta.url), 'utf8');
const card = readFileSync(new URL('../components/CompassCard.jsx', import.meta.url), 'utf8');

// The useEffect block containing the auto-apply comment, to its closing dependency array.
function autoApplyEffect() {
  const marker = results.indexOf('Auto-apply Stance Max');
  expect(marker, 'the auto-apply effect should still exist').toBeGreaterThan(-1);
  const end = results.indexOf('}, [', marker);
  expect(end, 'the effect should close with a dependency array').toBeGreaterThan(marker);
  return results.slice(marker, end);
}

describe('the auto-apply Stance Max effect', () => {
  it('does not use the persisting path', () => {
    expect(autoApplyEffect()).not.toMatch(/batchInvertSpokesPersisted/);
  });

  it('still uses the local-only path', () => {
    expect(autoApplyEffect()).toMatch(/batchInvertSpokes\(/);
  });
});

describe('the four deliberate Stance gestures persist', () => {
  it('Results.jsx handleStanceMax and handleStanceMin persist', () => {
    expect(results.match(/batchInvertSpokesPersisted\(/g)?.length).toBe(2);
  });

  it('CompassCard.jsx handleStanceMax and handleStanceMin persist', () => {
    expect(card.match(/batchInvertSpokesPersisted\(/g)?.length).toBe(2);
  });

  it('both files take the persisting callback from the context', () => {
    expect(results).toMatch(/batchInvertSpokesPersisted[,\s]/);
    expect(card).toMatch(/batchInvertSpokesPersisted[,\s]/);
  });
});
