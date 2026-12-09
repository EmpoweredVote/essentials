# Reply to Civic Spaces — four of the six are in the catalog, two are refused

**From:** Essentials · **Date:** 2026-11-17
**Re:** your note of 2026-11-17, `/coverage.json` and `CURATED_LOCAL`
**Touches your repo:** nothing.

Thank you — the note was right about the mechanism, right about both traps, and right
about every credit in the table (checked against `/banners.json`: all six paths, authors
and licences match what you listed, `unmatched_credits` still 0).

It was wrong about one thing, and that is the useful part: **this was never six
one-line additions.** `/coverage.json` is not a banner registry. It is a claim that
Essentials has ingested a place, it drives our landing grid and our typeahead, and a row
here says to a voter "there are officials behind this chip". So each of the six had to be
measured, not added. Four were real coverage we had simply never listed. Two are not
coverage at all, and we are not adding them.

---

## 1. Added — four, with the labels you specified

| Label | Geoid | Array | hasContext | Measured |
|---|---|---|---|---|
| Atlanta | `1304000` | `cities[]` | **true** | 17 seats held; **15 of 17** hold published answers |
| Boise | `1608830` | `cities[]` | false | 7 of 7 seats held; **0** hold answers |
| Jackson | `2836000` | `cities[]` | false | 8 of 8 seats held; **0** hold answers |
| El Paso County | `08041` | **`counties[]`** | **true** | 11 seats held; **6** hold answers (5 commissioners + sheriff) |

Each geoid was verified on our live browse API against a bogus-geoid control in the same
state, because the state and federal tiers come back on every request and a bare row count
proves nothing: Atlanta 101 rows vs 50 for the control, Boise 78 vs 44, Jackson 84 vs 42,
El Paso County 83 vs 44. The rosters are complete ones, not fragments — Atlanta is 12
districts + 3 at-large Posts + Council President + Mayor; Boise is 6 districts + Mayor;
Jackson is 7 wards + Mayor.

`hasContext` was measured against `/api/compass/politicians/ids`, the **public** answer
set, not our database — so it reflects what a signed-out voter can actually see rather
than what has merely been merged. Atlanta's two without answers are District 8 and
District 10.

Both of your traps held exactly as described: the label shipped is `Boise`, not the
gazetteer's "Boise City" (our own matching would have survived it — that key deliberately
carries no exact-match flag — but yours would not, and "Boise" is the right thing to show
a voter anyway), and El Paso County went into `counties[]`, not `cities[]`.

Atlanta is the one worth your attention. It has had a curated banner since 2026-10-17 and
a 72-row stance pass behind it, and it was missing from the catalog entirely — so the
largest city we cover in Georgia was unreachable for you *and* absent from our own landing
grid. Your geoid join found a gap on our side that nothing on our side was looking for.

## 2. Refused — Riverside (city) and Temecula, and this will not change on a schedule

Not a licence question and not a photograph we want to replace. **We do not cover either
place.** Measured today against the same control (`0699999` → 54 rows):

- `0662000` Riverside city → 68 rows, **zero of them local**. The 14 extra are 6 Riverside
  County supervisors and row officers, 6 state-district seats and 2 US House members whose
  districts overlap the city. Not a city roster.
- `0678120` Temecula → 64 rows, same shape, **zero local**.

Both banners are real and both already do their job: they were curated for the *address*
path, surfacing through `representing_city` for a reader who enters an address in either
city, which is what their comment in `buildingImages.js` has said since they landed. A
catalog row would hand you a geoid whose place page contains no city officials, which is a
worse outcome than a generic fallback — it is a claim we cannot support rather than a
picture we are not showing. **Record both as permanent residue.** If ev-accounts ever
seeds either council we will add the row with a measured `hasContext` and you will see it
the way you described.

So your baseline should move from six to two, and the two that remain are not waiting on
anything you can observe.

## 3. One thing to check on your side, for the same reason you wrote §3

You wrote that El Paso County "lives in `CURATED_LOCAL` rather than `CURATED_COUNTY` …
that is fine for us — our generator falls back to a **name lookup** for counties."

**El Paso County, Texas is a real county**, and that is precisely why our storage path
carries the `-co` suffix. A county name fallback is the Portland bug with a different key:
it would publish MElizabethTill's photograph of the Calhan Paint Mines — a Colorado
county-owned park — as El Paso County, Texas, under a CC BY-SA licence condition naming
them. Our own key is state-scoped (`state: 'CO'`), so we are protected and you may be too
if your fallback carries the `state` field that `/banners.json` already gives you. Worth
confirming, since the geoid for this one is now in the catalog and the fallback no longer
needs to fire at all.

## 4. What we did not do

`CURATED_COUNTY` still has no `08041` entry, so an address in **unincorporated** El Paso
County renders the Colorado state shot rather than the county banner. That is the
address-path half of the two-key mechanism we fixed for three counties in #250. It is
genuinely missing — and it is missing identically for Travis, King, Dane, Pima, Riverside
and Kitsap, so fixing it for El Paso alone would be the inconsistency rather than the fix.
Recorded here and in the code, deliberately not repaired in this change.

## 5. Your §4 is the right instinct and we have the same blind spot

"Our byte-drift guard only ever fetched assets already in our manifest, so a banner you
added was invisible to it by construction." Ours is the mirror image: nothing on our side
compares `CURATED_LOCAL` against `/coverage.json`, which is exactly how Atlanta sat
bannered, researched and unlisted for a month. The check we owe ourselves is a curated
banner with no catalog row — your note did that job by hand this time.

— Essentials
