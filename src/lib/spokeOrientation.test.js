// Essentials has its own copy of spoke orientation, so a compass opened here is
// drawn the same way round as in Compass even with an empty broker cache.
// Orientation is a pure function of (seed, topicId): a new device or a cleared
// cache must not leave every spoke drawn the same way round.
import { describe, it, expect } from "vitest";
import { shouldFlip, seedInversions } from "./spokeOrientation";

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

// Frozen vectors for shouldFlip. 🔴 DUPLICATED VERBATIM from EV-CompassV2's
// src/lib/spokeOrientation.test.js (and that copy points back here). A change to
// shouldFlip or inversionSeed that is not made in both apps re-orients one app's
// compasses and not the other's. The booleans were produced by running the real
// shouldFlip in EV-CompassV2, then pasted as literals. Do not regenerate this
// table from this copy: that proves only that the copy agrees with itself.
const FROZEN_FLIP_VECTORS = [
  ["3f2b8c1e-5a47-4d9e-9b6a-1c7e0d2f8a41", "5d1c9e3a-8b24-47f6-a0d5-2e7b4c9f1a38", false],
  ["3f2b8c1e-5a47-4d9e-9b6a-1c7e0d2f8a41", "b84f2a70-3c96-4e1d-8a5b-7d0e6f3c2914", false],
  ["3f2b8c1e-5a47-4d9e-9b6a-1c7e0d2f8a41", "19a7e6d4-c05b-4382-9f1e-a8d3b7c60e52", false],
  ["3f2b8c1e-5a47-4d9e-9b6a-1c7e0d2f8a41", "c2e8f015-4a7d-4b93-86e1-d9a3f5b07c64", true],
  ["3f2b8c1e-5a47-4d9e-9b6a-1c7e0d2f8a41", "7a30d9b2-e5f1-4c68-a2d7-0b8e4c1f9a35", false],
  ["a91d47e0-62bc-4f35-8e1d-b3c5f7092a68", "5d1c9e3a-8b24-47f6-a0d5-2e7b4c9f1a38", true],
  ["a91d47e0-62bc-4f35-8e1d-b3c5f7092a68", "b84f2a70-3c96-4e1d-8a5b-7d0e6f3c2914", true],
  ["a91d47e0-62bc-4f35-8e1d-b3c5f7092a68", "19a7e6d4-c05b-4382-9f1e-a8d3b7c60e52", true],
  ["a91d47e0-62bc-4f35-8e1d-b3c5f7092a68", "c2e8f015-4a7d-4b93-86e1-d9a3f5b07c64", false],
  ["a91d47e0-62bc-4f35-8e1d-b3c5f7092a68", "7a30d9b2-e5f1-4c68-a2d7-0b8e4c1f9a35", true],
  ["0c6e5d3b-7f81-4a29-b4d0-9e2a1f6c8b53", "5d1c9e3a-8b24-47f6-a0d5-2e7b4c9f1a38", false],
  ["0c6e5d3b-7f81-4a29-b4d0-9e2a1f6c8b53", "b84f2a70-3c96-4e1d-8a5b-7d0e6f3c2914", false],
  ["0c6e5d3b-7f81-4a29-b4d0-9e2a1f6c8b53", "19a7e6d4-c05b-4382-9f1e-a8d3b7c60e52", false],
  ["0c6e5d3b-7f81-4a29-b4d0-9e2a1f6c8b53", "c2e8f015-4a7d-4b93-86e1-d9a3f5b07c64", true],
  ["0c6e5d3b-7f81-4a29-b4d0-9e2a1f6c8b53", "7a30d9b2-e5f1-4c68-a2d7-0b8e4c1f9a35", false],
  ["e7b20a94-1d3c-4856-a9f7-5c8d3e0b6214", "5d1c9e3a-8b24-47f6-a0d5-2e7b4c9f1a38", true],
  ["e7b20a94-1d3c-4856-a9f7-5c8d3e0b6214", "b84f2a70-3c96-4e1d-8a5b-7d0e6f3c2914", true],
  ["e7b20a94-1d3c-4856-a9f7-5c8d3e0b6214", "19a7e6d4-c05b-4382-9f1e-a8d3b7c60e52", true],
  ["e7b20a94-1d3c-4856-a9f7-5c8d3e0b6214", "c2e8f015-4a7d-4b93-86e1-d9a3f5b07c64", false],
  ["e7b20a94-1d3c-4856-a9f7-5c8d3e0b6214", "7a30d9b2-e5f1-4c68-a2d7-0b8e4c1f9a35", true],
];

describe("shouldFlip frozen vectors", () => {
  it("holds both values, so the table is not a lean", () => {
    expect(FROZEN_FLIP_VECTORS.some(([, , flip]) => flip === true)).toBe(true);
    expect(FROZEN_FLIP_VECTORS.some(([, , flip]) => flip === false)).toBe(true);
  });

  it.each(FROZEN_FLIP_VECTORS)("shouldFlip(%s, %s) is %s", (seed, topicId, expected) => {
    expect(shouldFlip(seed, topicId)).toBe(expected);
  });
});
