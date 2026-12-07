# Essentials Orientation Write Path — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Essentials' five spoke-flip gestures persist to the account, so the same gesture means the same thing in Essentials as in Compass.

**Architecture:** A copy of Compass's per-topic coalescing writer sends `PUT /compass/orientation`. Writes attach to the five *gestures*, never to the two shared context callbacks — because `Results.jsx:558` drives one of those callbacks from a `useEffect`. The client map is keyed on `short_title`; `allTopics` (already in `CompassContext`) maps it to the `topic_id` the server wants.

**Tech Stack:** React context, vitest, existing `apiFetch` from `src/lib/auth.js`.

**Spec:** `docs/superpowers/specs/2026-12-07-essentials-orientation-write-path-design.md`

## Global Constraints

- Wire shape is snake_case. Request body is WRAPPED: `{ items: [{ topic_id, inverted }] }`. The response is a BARE array. (Asymmetric — from EV-Accounts #1933.)
- Writer items are camelCase `{ topicId, inverted }`; the `put` adapter owns the conversion.
- "Not flipped" in the client map is ABSENCE of the `short_title` key, never a stored `false`. The server row stores a real boolean.
- Batch cap is 100 (`ORIENTATION_CHUNK_SIZE`). Do not lower it: Stance Max writes ~60 spokes at once.
- Writes are authed-only. Signed out, send nothing.
- A failed write is SILENT to the person — console only. Never a thrown error, never UI.
- Every write names ONLY the topics it changed, never the whole map.
- 🔴 **Do not touch `src/lib/spokeOrientation.js` or `src/lib/spokeOrientation.vectors.js`.** They are byte-identical to CompassV2's copies and changing either re-orients every existing compass in both apps.
- `apiFetch` sets `Content-Type: application/json` itself and can return `null` (its 401 path redirects). Handle `null`.

## Review Focus

1. **Signed out** — a flip must send no request at all, not a request the server answers `200 null`.
2. **The auto-apply effect at `src/pages/Results.jsx:558`** must write nothing. It is a `useEffect`, not a gesture; persisting it would silently write ~60 rows to the account and propagate to every device.
3. **An un-flip must send a real `inverted: false`,** not omit the topic. Absence means "seed decides", and the seed may say `true`.
4. **A failed write must stay silent to the person** — the batch paths carry up to 60 spokes, so a visible error on every one is its own bug.
5. **A `short_title` with no matching topic in `allTopics`** (retired or not promoted) must be skipped, never sent as `topic_id: undefined`.

---

### Task 1: Copy the coalescing writer

**Files:**
- Create: `src/lib/orientationWriter.js`
- Create: `src/lib/orientationWriter.test.js`

**Interfaces:**
- Produces: `makeOrientationWriter(put)` → `{ write(items), reset() }` where `items` is `{topicId: string, inverted: boolean}[]`; and `ORIENTATION_CHUNK_SIZE = 100`.

- [ ] **Step 1: Copy both files verbatim from CompassV2**

Copy `C:/EV-CompassV2/src/lib/orientationWriter.js` and `C:/EV-CompassV2/src/lib/orientationWriter.test.js` unchanged.

- [ ] **Step 2: Add a header note, above the existing comment**

State that this file is a copy of CompassV2's, that it is **transport, not maths**, that it is NOT hash-sensitive, and that — unlike `spokeOrientation.js` — it does **not** join the "edit one, edit both" invariant, so the two copies may diverge harmlessly. Also drop the `preserveOrientation.js` reference in the `ORIENTATION_CHUNK_SIZE` comment: that file does not exist in this repo.

- [ ] **Step 3: Run the copied tests**

Run: `npx vitest run src/lib/orientationWriter.test.js`
Expected: PASS. If a test references something absent from this repo, fix the test, not the writer.

- [ ] **Step 4: Commit**

```bash
git add src/lib/orientationWriter.js src/lib/orientationWriter.test.js
git commit -m "feat(compass): copy Compass's orientation writer into Essentials"
```

---

### Task 2: `putSpokeOrientation`

**Files:**
- Modify: `src/lib/compass.js` (beside `fetchSpokeOrientation`, ~line 107)
- Test: `src/lib/compass.orientationWrite.test.js`

**Interfaces:**
- Consumes: `apiFetch` from `./auth`.
- Produces: `putSpokeOrientation(items: {topicId, inverted}[]) => Promise<void>` — never throws.

- [ ] **Step 1: Write the failing tests**

```js
describe("putSpokeOrientation", () => {
  it("wraps items and converts to snake_case", async () => {
    // apiFetch called with '/compass/orientation', method PUT,
    // body JSON.stringify({ items: [{ topic_id: "t1", inverted: true }] })
  });
  it("sends an explicit false rather than omitting the topic", async () => {
    // items [{topicId:"t1", inverted:false}] -> body items [{topic_id:"t1", inverted:false}]
  });
  it("sends nothing when items is empty", async () => {
    // apiFetch not called
  });
  it("does not throw when the request fails", async () => {
    // apiFetch resolves { ok:false, status:500 } -> resolves, console.error called
  });
  it("does not throw when apiFetch returns null", async () => {
    // apiFetch resolves null -> resolves, no crash
  });
  it("does not throw on a network error", async () => {
    // apiFetch rejects -> resolves, console.error called
  });
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/lib/compass.orientationWrite.test.js`
Expected: FAIL — `putSpokeOrientation is not a function`.

- [ ] **Step 3: Implement `putSpokeOrientation(items)` in `src/lib/compass.js`**

Return early when `items` is empty or nullish. Otherwise `apiFetch('/compass/orientation', { method: 'PUT', body: JSON.stringify({ items: items.map(({topicId, inverted}) => ({ topic_id: topicId, inverted: !!inverted })) }) })`. Treat a `null` response and a non-ok response the same way: `console.error`, return. Wrap in try/catch so a network error cannot escape.

- [ ] **Step 4: Correct the now-false comment on `fetchSpokeOrientation`**

It currently ends "Essentials never writes orientation; flipping a spoke is a Compass affordance." That is no longer true. Replace that sentence with one naming `putSpokeOrientation` as the write path.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/lib/compass.orientationWrite.test.js`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/lib/compass.js src/lib/compass.orientationWrite.test.js
git commit -m "feat(compass): Essentials can write spoke orientation"
```

---

### Task 3: The changed-topics diff

**Files:**
- Modify: `src/lib/compass.js` (beside `authedOrientation`)
- Test: `src/lib/compass.orientationDiff.test.js`

**Interfaces:**
- Produces: `orientationItemsForChange(prevMap, nextMap, allTopics) => {topicId, inverted}[]`

`prevMap`/`nextMap` are `short_title -> true` maps where absence means not flipped. `allTopics` is the FULL topic list (`{id, short_title}`).

- [ ] **Step 1: Write the failing tests**

```js
describe("orientationItemsForChange", () => {
  it("returns only the topics whose value changed", () => {
    // prev {a:true}, next {a:true, b:true} -> [{topicId: idOf(b), inverted: true}]
  });
  it("emits an explicit false when a flip is undone", () => {
    // prev {a:true}, next {} -> [{topicId: idOf(a), inverted: false}]
  });
  it("returns nothing when the maps agree", () => {
    // prev {a:true}, next {a:true} -> []
  });
  it("skips a short_title that is not in allTopics", () => {
    // next has "retired-topic" -> not in result, no undefined topicId
  });
  it("ignores topics the gesture never touched", () => {
    // a gesture on a filtered card must not flatten spokes it could not see
  });
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/lib/compass.orientationDiff.test.js`
Expected: FAIL — not a function.

- [ ] **Step 3: Implement `orientationItemsForChange(prevMap, nextMap, allTopics)`**

Build a `short_title -> id` map from `allTopics`. Walk the union of both maps' keys; for each where `!!prev[k] !== !!next[k]`, emit `{ topicId, inverted: !!next[k] }`. Skip any key with no id.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/compass.orientationDiff.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/compass.js src/lib/compass.orientationDiff.test.js
git commit -m "feat(compass): name only the spokes a gesture changed"
```

---

### Task 4: Wire the writer into CompassContext

**Files:**
- Modify: `src/contexts/CompassContext.jsx` (`toggleInversion` ~577, `batchInvertSpokes` ~581, `clearSignedInState` ~601, context value ~648 and ~688)
- Test: `src/contexts/CompassContext.orientationWrite.test.jsx`

**Interfaces:**
- Consumes: Task 1 `makeOrientationWriter`, Task 2 `putSpokeOrientation`, Task 3 `orientationItemsForChange`.
- Produces, on the context value: `toggleInversion(shortTitle)` (now persists) and a NEW `batchInvertSpokesPersisted(newMap)`. `batchInvertSpokes(newMap)` keeps its current name and stays LOCAL-ONLY.

- [ ] **Step 1: Write the failing tests**

```js
it("persists a single-spoke toggle", () => { /* put called with one changed topic */ });
it("writes nothing when signed out", () => { /* isLoggedIn false -> put not called */ });
it("batchInvertSpokesPersisted writes only the changed topics", () => {});
it("batchInvertSpokes writes NOTHING", () => { /* the local-only path */ });
it("resets the writer on sign-out", () => { /* clearSignedInState -> writer.reset() */ });
```

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/contexts/CompassContext.orientationWrite.test.jsx`
Expected: FAIL

- [ ] **Step 3: Create the writer ref**

Mirror CompassV2 `CompassContext.jsx:188-190`: a `useRef(null)` initialised once with `makeOrientationWriter(putSpokeOrientation)`.

- [ ] **Step 4: Persist from `toggleInversion`**

It has exactly one real caller (`CompassCard.jsx:695`) and is therefore gesture-only. Compute the next map as it already does, derive items with `orientationItemsForChange`, and `write` them when `isLoggedIn` and there is at least one item.

⚠️ Diff against the `invertedSpokes` value in scope, NOT the `prev` inside `setInvertedSpokes`'s updater. The updater may run twice under StrictMode; a write there would send twice. Note also that the existing toggle stores a literal `false` on un-flip rather than deleting the key — harmless, because the diff compares with `!!` — so do not "fix" it here.

- [ ] **Step 5: Add `batchInvertSpokesPersisted(newMap)`**

Diffs `newMap` against the current `invertedSpokes`, writes the changed topics when signed in, then delegates to `batchInvertSpokes`. Leave `batchInvertSpokes` itself untouched and add a comment saying it does NOT persist and exists for derived updates — naming `Results.jsx`'s auto-apply effect as the reason.

- [ ] **Step 6: Reset on sign-out**

Call `writer.reset()` inside `clearSignedInState` (~601), so a held write cannot go out under the next account. Mirrors CompassV2 `CompassContext.jsx:483`.

- [ ] **Step 7: Export `batchInvertSpokesPersisted`**

Add it to BOTH context value objects (~648 and ~688). Missing one gives a confusing `undefined` at only some call sites.

- [ ] **Step 8: Run tests to verify they pass**

Run: `npx vitest run src/contexts/CompassContext.orientationWrite.test.jsx`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
git add src/contexts/CompassContext.jsx src/contexts/CompassContext.orientationWrite.test.jsx
git commit -m "feat(compass): a hand flip in Essentials reaches the account"
```

---

### Task 5: Point the four bulk gestures at the persisting path

**Files:**
- Modify: `src/components/CompassCard.jsx:418` (`handleStanceMax`), `:434` (`handleStanceMin`), and the destructure at `:67`
- Modify: `src/pages/Results.jsx` `handleStanceMax` (~571), `handleStanceMin` (~575), and the destructure at `:488`
- Test: `src/pages/Results.autoStanceMax.test.js`

**Interfaces:**
- Consumes: Task 4's `batchInvertSpokesPersisted`.

🔴 **`src/pages/Results.jsx:558` — the `useEffect` that auto-applies Stance Max when the answer count crosses 3 — MUST keep calling `batchInvertSpokes`.** It is the whole reason the persisting path is a separate function.

- [ ] **Step 1: Write the failing test**

```js
it("the auto-apply effect does not use the persisting path", () => {
  // Read src/pages/Results.jsx, take the useEffect block that contains
  // "Auto-apply Stance Max", and assert it references batchInvertSpokes
  // and NOT batchInvertSpokesPersisted.
});
```

A source-level assertion is deliberate: it pins the one line a future editor is most likely to "tidy" into consistency with its neighbours, and it does so without mounting the page.

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/pages/Results.autoStanceMax.test.js`
Expected: FAIL — `batchInvertSpokesPersisted` is not referenced anywhere yet.

- [ ] **Step 3: Switch the four gesture handlers**

In `CompassCard.jsx` and `Results.jsx`, destructure `batchInvertSpokesPersisted` and call it from `handleStanceMax` and `handleStanceMin` in both files. Change nothing else — the map each handler computes is already correct.

- [ ] **Step 4: Run the test and the full suite**

Run: `npx vitest run`
Expected: PASS, with no regression in the existing orientation tests.

- [ ] **Step 5: Verify the build**

Run: `npm run build`
Expected: clean.

- [ ] **Step 6: Commit**

```bash
git add src/components/CompassCard.jsx src/pages/Results.jsx src/pages/Results.autoStanceMax.test.js
git commit -m "feat(compass): Stance Max and Min stick in Essentials too"
```
