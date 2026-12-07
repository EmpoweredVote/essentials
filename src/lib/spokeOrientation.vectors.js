// Frozen vectors for shouldFlip. 🔴 DUPLICATED VERBATIM from EV-CompassV2's
// src/lib/spokeOrientation.test.js (and that copy points back here). A change to
// shouldFlip or inversionSeed that is not made in both apps re-orients one app's
// compasses and not the other's. The booleans were produced by running the real
// shouldFlip in EV-CompassV2, then pasted as literals. Do not regenerate this
// table from this copy: that proves only that the copy agrees with itself.
//
// It lives in its own module, not inside spokeOrientation.test.js, because two
// test files assert against it: that one, and compass.test.js, which checks that
// a topic the user never selected is still oriented the way EV-CompassV2 would
// orient it. Importing one test file from another makes vitest collect its suite
// twice; a second copy of the table would be a second thing to keep in step.
// The ROWS are what must match EV-CompassV2 byte for byte, and they do.
export const FROZEN_FLIP_VECTORS = [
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
