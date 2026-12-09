# Note for the Essentials team — six credited banners nobody can see

**From:** Civic Spaces · **Date:** 2026-11-17
**Touches your repo:** nothing. This file only. No commits, no PR.
**Re:** `/coverage.json` and `CURATED_LOCAL` in `src/lib/buildingImages.js`

Short version: you have curated, credited, on-spec banners for six places, and
`/coverage.json` publishes **no geoid** for any of them. Consumers key on geoid, so
those six images are unreachable — the place renders a generic fallback while your
photograph sits in the bucket unused. Each one is a one-line addition on your side.

First, the good news that prompted this. We refreshed against your catalog today and
went from 181 place geoids to **224**: 43 places gained a real photograph of
themselves, Reno among them. Your `/banners.json` + `/coverage.json` pair did exactly
what it was built to do. This note is the residue, not a complaint.

---

## 1. The six

All six are credited in `/banners.json` and present in `CURATED_LOCAL`. None appears
in `/coverage.json`. Geoids below are from the 2024 Census gazetteer we ship offline
at `public/geo/<state-fips>.json`, so they are exact, not inferred from names.

| Asset path | Place | Geoid | Goes in | Credit |
|---|---|---|---|---|
| `cities/atlanta.jpg` | Atlanta, GA | `1304000` | `cities[]` | Marc Merlin, CC BY-SA 4.0 |
| `cities/boise.jpg` | Boise, ID | `1608830` | `cities[]` | Roman Eugeniusz, CC BY-SA 3.0 |
| `cities/jackson.jpg` | Jackson, MS | `2836000` | `cities[]` | Michael Barera, CC BY-SA 4.0 |
| `cities/riverside.jpg` | Riverside, CA | `0662000` | `cities[]` | John Margolies, Public Domain |
| `cities/temecula.jpg` | Temecula, CA | `0678120` | `cities[]` | John Ward (jdubphoto.com), CC BY-SA 3.0 |
| `cities/el-paso-county-co.jpg` | El Paso County, CO | `08041` | **`counties[]`** | MElizabethTill, CC BY-SA 4.0 |

Atlanta and Jackson are the two that stand out — a state capital and a major metro,
both with a good photograph already paid for in curation effort.

## 2. Two traps in the above, worth reading before you add them

🔴 **Boise's gazetteer name is "Boise City", and that will break the join if you use
it as the label.** Consumers join `coverage.label` to the `CURATED_LOCAL` key, and
your key is `boise`. If the new entry reads `"label": "Boise City"` the geoid lands
in the catalog and the banner still does not resolve — a silent half-fix that looks
done. The label must stay `"Boise"` to match your own key. (We are not asking you to
change the key; `label` is the join surface.)

🔴 **Riverside already has a *county* banner, and this is the city.**
`cities/riverside-county.jpg` resolves today via geoid `06065`. The new entry is
`cities/riverside.jpg` → `0662000`, the city. Your own comment at
`buildingImages.js:1567` already flags that longest-key-first matching keeps
`'riverside county'` distinct from `'riverside'`; this is the same distinction
arriving in the catalog. Two entries, two geoids, two different photographs.

Also note **El Paso County is a county**, and it lives in `CURATED_LOCAL` rather than
`CURATED_COUNTY`. That is fine for us — our generator falls back to a name lookup for
counties — but it belongs in `counties[]` in the catalog, not `cities[]`, or a
consumer keying county slices will miss it.

## 3. Why this is worth a catalog entry rather than a workaround on our side

We will not join on a place name to reach these, even though it would work today.
That is the rule your own `/banners.json` was built to let us follow: we published
Portland, ME under Portland, OR's photographer once, because both are keyed
`portland` in `CURATED_LOCAL` and only the filename separates them. Attribution on a
CC BY / CC BY-SA image is a licence condition, so a name join is not a shortcut with
a cosmetic downside — it is how the wrong photographer's name gets published. Geoid
is the only key we will use.

So these six stay dark until the catalog carries a geoid for them. There is no
version of this we can fix downstream.

## 4. How we will notice when you do

As of today `check:banners` also checks the **catalog**, not just the bytes. It
compares your published asset paths against the paths we actually reference, both
directions, joined on bucket path. These six are recorded in our manifest as an
acknowledged baseline, and the check reports it the moment one of them becomes
reachable — we do not need to be told, and nothing has to be timed to a release.

Worth saying why we built it, because it is a gap you may have too: our byte-drift
guard only ever fetched assets already in our manifest, so a banner you **added** was
invisible to it by construction. It ran green and weekly while we sat 43 places
behind for two months. If any other consumer caches your catalog — Treasury Tracker
does, with the same shape — they have the same blind spot and the same green check.

## 5. Nothing is urgent

No deadline, no release riding on it. Six one-line additions whenever someone is next
in that file. If any of the six is deliberately withheld — a licence question, a
photograph you want to replace first — say so and we will record it as permanent
residue instead, which costs us nothing.

Thank you again for the catalog. The 43 places landed clean, and four states picked
up better photographs at `-v2` paths with their credits carried correctly, which our
guard confirmed rather than us having to trust it.

— Civic Spaces
