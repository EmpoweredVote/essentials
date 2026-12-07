# SDD ledger — plan: docs/superpowers/plans/2026-12-07-essentials-orientation-write-path.md

Spec: docs/superpowers/specs/2026-12-07-essentials-orientation-write-path-design.md (read)
Executor: inline (native), session of 2026-12-07

## Pre-flight: shared interfaces

- T1 -> T4: `makeOrientationWriter(put)` returns `{write(items), reset()}`; T4 calls both. OK.
- T2 -> T1/T4: writer calls `put(chunk)` with `{topicId,inverted}[]`; `putSpokeOrientation(items)` takes
  exactly that and returns a Promise. OK. Note: the writer wraps `put` in `Promise.resolve` and catches
  rejections, while T2's helper never throws — the writer's catch is therefore dead belt-and-braces, not
  a conflict.
- T3 -> T4: `orientationItemsForChange(...)` returns `{topicId,inverted}[]`, exactly what `write(items)`
  consumes. OK.
- T4 -> T5: `batchInvertSpokesPersisted(newMap)` named identically in both tasks. OK.
- No conflicts found; no rulings needed at pre-flight.

Task 1: complete (commits 97a94fb..b586399, tests: npx vitest run src/lib/orientationWriter.test.js →    Duration  455ms (transform 45ms, setup 0ms, import 68ms, tests 134ms, environment 0ms))
Task 2: complete (commits b586399..3b4225d, tests: npx vitest run src/lib/compass.orientationWrite.test.js →    Duration  543ms (transform 72ms, setup 0ms, import 102ms, tests 8ms, environment 0ms))
Task 3: complete (commits 3b4225d..8b22399, tests: npx vitest run src/lib/compass.orientationDiff.test.js →    Duration  518ms (transform 80ms, setup 0ms, import 108ms, tests 4ms, environment 0ms))
Task 4: Ruling: the plan's Task 4 tests assume a mounting test library. This repo has
  NEITHER @testing-library/react NOR jsdom — the one existing .jsx test uses
  renderToString, which cannot invoke a callback and observe the resulting state. Decided:
  do NOT add test infrastructure (jsdom + testing-library) to a shared repo as a side effect
  of a five-task feature — that is a repo-wide decision about CI time and dependency surface,
  it is not the smallest change that satisfies the spec, and nobody asked for it. Instead
  (a) extract the signed-out gate into a PURE helper `orientationWriteFor(...)` in compass.js
  and unit-test it properly, and (b) pin the wiring itself with source-level assertions —
  the same technique the plan already blesses for the dangerous line in Task 5.
  COST IF WRONG: the wiring assertions check that the right names appear in the right
  function bodies, not that React actually calls them. A refactor that renames or restructures
  those callbacks could keep the tests green while breaking the behaviour. The end-to-end
  proof is the manual check on live, as it was for phase 2. Flagged to Chris in the handoff.
Task 4: complete (commits 8b22399..6e23d09, tests: npx vitest run src/contexts/CompassContext.orientationWrite.test.js →    Duration  353ms (transform 80ms, setup 0ms, import 111ms, tests 5ms, environment 0ms))
Task 5: complete (commits 6e23d09..7851fb2, tests: npx vitest run →    Duration  4.71s (transform 4.08s, setup 0ms, import 7.61s, tests 4.38s, environment 15ms))

## Final review (fresh reviewer, Opus, whole branch)

No Critical. Two Important, both fixed in one pass; eight Minor, all deferred.

Final: fixed missing keepalive on the PUT — test "survives the hard navigation to Compass"
  RED (keepalive absent) -> GREEN, suite 939/939. Results.jsx does a hard
  window.location.assign to Compass; apiFetch is async, so a just-made flip was still in
  flight at unload and could be aborted silently. Unintended divergence from CompassV2.
Final: fixed CompassCard.jsx LF->CRLF churn (1715-line diff hiding a 3-line change).
  Restored the raw base blob with `git cat-file blob`, re-applied the 3 lines on LF, and
  AMENDED the Task 5 commit rather than layering a second rewrite — the branch is unpushed,
  and a fix-on-top would have left git blame pointing at the churn anyway. Branch diff for
  that file is now 3 insertions / 3 deletions. Verified base/HEAD/staged CR-byte counts
  directly; an earlier `od` spot-check had given a false CRLF reading. This also absorbed
  the reviewer's Minor #6 (two destructured names on one line), since the line was re-applied.

Final: Ruling: reviewer's note that nothing proves the ARGUMENTS at the two
  orientationWriteFor call sites are right (passing selectedTopics instead of allTopics, or
  swapping prevMap/nextMap, keeps every test green while writes silently vanish or invert) —
  NOT fixed. The reviewer read both call sites and confirmed they are correct today, so this
  is a future-regression gap, not a defect, and the fix pass is for Critical/Important
  findings. COST IF WRONG: a later refactor could break orientation writes with a green
  suite. Cheap close if wanted: assert on the source that both calls name `allTopics` and
  `prevMap: invertedSpokes`, in the style already used in that file.
Final: Ruling: toggleInversion no longer uses the functional state updater (reviewer Minor
  #3) — code stands. The write side NEEDS the closure value (StrictMode double-invokes
  updaters), and the only competing setInvertedSpokes is the guest broker echo, gated on
  !isLoggedIn, where no write happens. COST IF WRONG: a flip could clobber a concurrent
  local map update for a signed-in user; no wrong data reaches the server and a reload fixes it.
Final: Ruling: writer reset() races and the account-swap-without-null gap (reviewer Minors
  #4, #5) — code stands. Both are inherited verbatim from CompassV2 / pre-existing context
  shape, not introduced here, and the writer header explicitly permits the copies to diverge.
  COST IF WRONG: an out-of-order orientation write across an in-session account switch, which
  cannot currently happen (auth resolves on mount).
Final: Ruling: apiFetch's 401 path can redirectToLogin() mid-browse on a failed flip
  (reviewer "declined to judge") — code stands. CompassV2's write goes through the same
  helper; this is an app-wide auth decision, not something this change introduced.
  COST IF WRONG: an expired session turns a cosmetic flip into a forced navigation.

Final: minor (deferred): misleading test name — "both context value objects" is really one
  value object plus one useMemo dep array (assertion is correct; the plan said it too).
Final: minor (deferred): `if (!topicId) continue` is a falsy test; a topic id of 0 or ""
  would be dropped as retired. Theoretical — ids are uuid strings.
Final: verification — vitest 939/939, eslint 0 errors (4 pre-existing warnings), build clean.
