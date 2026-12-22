// Stance Max / Min must follow each topic's own number of stances, not a fixed five.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { computeStanceSpokes } from './compass';

const topic = (n) => [{ id: 't', short_title: 'T', stances: Array.from({ length: n }, (_, i) => ({ value: i + 1 })) }];
const flips = (dir, v, n, inv = {}) => !!computeStanceSpokes(dir, [{ topic_id: 't', value: v }], topic(n), inv).T;

describe('computeStanceSpokes', () => {
  it('keeps the five-stance behaviour', () => {
    expect([1, 2, 3, 4, 5].map((v) => flips('max', v, 5))).toEqual([true, true, false, false, false]);
    expect([1, 2, 3, 4, 5].map((v) => flips('min', v, 5))).toEqual([false, false, false, true, true]);
  });

  it('splits four stances two and two', () => {
    expect([1, 2, 3, 4].map((v) => flips('max', v, 4))).toEqual([true, true, false, false]);
    expect([1, 2, 3, 4].map((v) => flips('min', v, 4))).toEqual([false, false, true, true]);
  });

  it('reads an already flipped spoke by its four-stance display value', () => {
    expect(flips('max', 3, 4, { T: true })).toBe(false); // shown as 2, so it turns back outward
    expect(flips('max', 2, 4, { T: true })).toBe(true); // shown as 3, already outward
  });
});

describe('CompassCard', () => {
  it('has no fixed five-stance flip left', () => {
    const card = readFileSync(new URL('../components/CompassCard.jsx', import.meta.url), 'utf8');
    expect(card).not.toMatch(/6 - val/);
  });
});
