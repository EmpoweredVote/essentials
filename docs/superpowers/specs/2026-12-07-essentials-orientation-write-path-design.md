# Essentials writes the spoke orientation it already draws

Date: 2026-12-07 · Size: small change · Status: approved by Chris in conversation

## Intent and why

Phase 2 made a hand flip a setting the server keeps. Compass persists it; Essentials does not.
Essentials has the same flip affordances, and they still revert on reload — so the same gesture
means two different things depending on which app you are in. Chris, after verifying phase 2 on
live: *"can we save the flip affordances so they are no longer session only? Seems like we should
keep it consistent."*

Consistency is the goal. Not a new capability — the server route, the read path and the shared
orientation maths all exist already.

## Goals

- The five flip gestures in Essentials persist to the account, exactly as Compass's do.
- A flip made in Essentials shows in Compass, and on another device, after a reload.
- No visual change. The affordances already look and behave the same; only durability changes.

## Non-goals

- Guest persistence. Guest flips stay session-only — the SAME known gap Compass has today
  (handover follow-up: persist `orientationOverrides` to localStorage). Closing it is a separate
  change in BOTH apps, not this one.
- `MiniCompass`'s `onToggleInversion={() => {}}` (src/components/MiniCompass.jsx:161) stays a
  no-op. It is a read-only presentation of a compass.
- Live cross-tab or cross-app propagation. Neither app does this today; a reload is the contract.
- Anything touching `shouldFlip` / `inversionSeed`. See the invariant below.

## Anti-goals — what makes this a failure even if it "works"

- 🔴 **An orientation row the person did not deliberately create.** A write that fires from
  anything but a deliberate gesture is worse than the bug being fixed: it propagates to every
  device and silently overwrites real flips.
- A failed write that is loud. The batch paths carry up to 60 spokes; Compass's writer is
  deliberately silent to the person and warns to console. Match it.
- A flip in one place reverting a flip made in another, by writing the map wholesale.

## Constraints

- 🔴 **`src/lib/spokeOrientation.js` must stay byte-identical to CompassV2's copy** (modulo the
  11 extra header lines), as must the 20 frozen vectors. This change does NOT touch that file.
- Wire shape is snake_case `{ topic_id, inverted }`. Server is keyed on `topic_id`; the Essentials
  client map is keyed on `short_title`. Verified 2026-12-07 against prod: 60 topics, 60 unique
  `short_title`s, no duplicates — so the mapping is unambiguous.
- "Not flipped" in the client map is ABSENCE of the key, never a stored `false`. The server row
  does store a real boolean.
- Signed out, GET and PUT return `200 null`. Writes are authed-only.
- Batch cap 100. Stance Max/Min can change ~60 spokes, so one request covers it.

## Approaches considered

1. **Persist inside `toggleInversion` / `batchInvertSpokes`** (the two context callbacks).
   Tempting: five call sites covered in two places, no component edits.
   🔴 **Rejected — this is the bug.** `src/pages/Results.jsx:558` auto-applies Stance Max via a
   `useEffect` when the answer count crosses 3. It is not a gesture. Persisting at the callback
   level would silently write up to 60 rows to the account from an effect. Partly shielded today
   (it only fires when `hasAnyInversion` is false) but live. This is exactly why CompassV2 left its
   two `CalibrationOverlay` pruning sites on local `setInvertedSpokes`: dropping a topic from view
   is not a hand flip.
2. **Bare fire-and-forget PUT per gesture.** Simplest. Rejected: two in-flight writes for the same
   topic can land out of order, so a rapid double-flip can settle on the value you cannot see.
3. ✅ **Chosen — persist from the five gestures, through a copy of Compass's `orientationWriter`.**
   Gestures are already distinguishable: each carries a `track()` call. Coalescing is solved and
   proven in Compass.

## The design

**Where the writes attach** — the five gestures, and nothing else:

| Site | Gesture |
|---|---|
| `src/components/CompassCard.jsx:695` | `onToggleInversion={toggleInversion}` — single spoke |
| `src/components/CompassCard.jsx:418` | `handleStanceMax` (profile card) |
| `src/components/CompassCard.jsx:434` | `handleStanceMin` (profile card) |
| `src/pages/Results.jsx:~571` | `handleStanceMax` |
| `src/pages/Results.jsx:~575` | `handleStanceMin` |

NOT `src/pages/Results.jsx:558` (the auto-apply effect), and NOT `MiniCompass`.

**What each write sends:** diff the new map against the previous one, take only the
`short_title`s whose value changed, map them through `allTopics` (already in `CompassContext`),
and send only those. Every write names only the topics it touches, so a flip here cannot revert
one made elsewhere. An explicit un-flip sends `inverted: false` — it has to beat a seed that says
`true`.

**New: `putSpokeOrientation(items)` in `src/lib/compass.js`.** Mirrors `fetchSpokeOrientation`
directly above it: never throws, logs on failure, no-ops when signed out. The existing comment on
`fetchSpokeOrientation` ("Essentials never writes orientation; flipping a spoke is a Compass
affordance") becomes false and must be corrected in the same change.

**New: `src/lib/orientationWriter.js`,** copied from CompassV2 and adapted to Essentials' API
helper. Per-topic coalescing: a topic with a write in flight parks its next value and sends it
when the first returns. Chunks at 100. Never throws.

⚠️ This file is **transport, not maths**. Unlike `spokeOrientation.js`, it is NOT hash-sensitive
and does NOT join the "edit one, edit both" invariant. Divergence between the two copies is
harmless. Say so in its header so a future reader does not assume otherwise.

## Left to the builder

- Whether the diff helper lives in `compass.js` or beside the writer — either is fine; it is not
  shared with CompassV2.
- Exact test seams. At minimum, prove: a gesture writes only changed topics; the auto-apply effect
  at `Results.jsx:558` writes NOTHING; an un-flip sends a real `false`; a failed write is silent to
  the person; signed out writes nothing.
- Whether `toggleInversion`'s signature needs the topic id threaded, or the component maps it.
