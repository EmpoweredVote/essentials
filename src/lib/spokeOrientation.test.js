// Essentials has its own copy of spoke orientation, so a compass opened here is
// drawn the same way round as in Compass even with an empty broker cache.
// Orientation is a pure function of (seed, topicId): a new device or a cleared
// cache must not leave every spoke drawn the same way round.
import { describe, it, expect } from "vitest";
import { shouldFlip, seedInversions } from "./spokeOrientation";
import { FROZEN_FLIP_VECTORS } from "./spokeOrientation.vectors";

const topics = Array.from({ length: 44 }, (_, i) => ({
  id: `11111111-0000-0000-0000-${String(i).padStart(12, "0")}`,
  short_title: `topic-${i}`,
}));

describe("a stored orientation beats the seed", () => {
  const seed = "user-1";
  const flipped = topics.find((t) => shouldFlip(seed, t.id));
  const upright = topics.find((t) => !shouldFlip(seed, t.id));

  it("keeps an override of true where the seed would have deleted the topic", () => {
    const next = seedInversions(seed, topics, {}, { [upright.short_title]: true });
    expect(next[upright.short_title]).toBe(true);
  });

  it("keeps an override of false where the seed would have set the topic", () => {
    const next = seedInversions(seed, topics, {}, { [flipped.short_title]: false });
    expect(next[flipped.short_title]).toBeUndefined();
    expect(flipped.short_title in next).toBe(false);
  });

  it("leaves a topic outside topicsArray alone, override or not", () => {
    const next = seedInversions(
      seed, topics.slice(0, 4), { "not-in-view": true, "also-out": true },
      { "also-out": false });
    expect(next["not-in-view"]).toBe(true);
    expect(next["also-out"]).toBe(true);
  });

  it("behaves exactly as before with no fourth argument", () => {
    const prev = { "not-in-view": true, "topic-1": true };
    expect(seedInversions(seed, topics, prev)).toEqual(
      seedInversions(seed, topics, prev, undefined));
    expect(seedInversions(seed, topics, prev)).toEqual(
      seedInversions(seed, topics, prev, {}));
    const next = seedInversions(seed, topics, prev);
    for (const t of topics) {
      expect(!!next[t.short_title]).toBe(shouldFlip(seed, t.id));
    }
  });
});

// The frozen vectors live in ./spokeOrientation.vectors.js so compass.test.js can
// assert against the SAME table without importing this file (which would make
// vitest collect this suite twice). That module carries the full note on why the
// rows are duplicated from EV-CompassV2 and must never be regenerated here.

describe("shouldFlip frozen vectors", () => {
  it("holds both values, so the table is not a lean", () => {
    expect(FROZEN_FLIP_VECTORS.some(([, , flip]) => flip === true)).toBe(true);
    expect(FROZEN_FLIP_VECTORS.some(([, , flip]) => flip === false)).toBe(true);
  });

  it.each(FROZEN_FLIP_VECTORS)("shouldFlip(%s, %s) is %s", (seed, topicId, expected) => {
    expect(shouldFlip(seed, topicId)).toBe(expected);
  });
});
