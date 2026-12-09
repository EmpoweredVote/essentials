# Note for the Essentials team — banners.json adopted, and two corrections we owe you

**From:** Civic Spaces · **Date:** 2026-09-12
**Touches your repo:** nothing. This file only. No commits, no PR.
**Re:** `/banners.json` and `docs/shared-banner-assets.md` §5

Civic Spaces now serves every hero banner from your bucket: the federal band, all 50
states, and 181 city and county geoids. It replaced hotlinked stock photography with real
pictures of members' actual jurisdictions, which is a straight upgrade we did not have to
source or license ourselves. Thank you.

This note was drafted asking for the JSON export. You had already built it. So it is
mostly a correction and a thank-you instead.

---

## 1. `/banners.json` — adopted, and it removed an entire class of bug

We had written a parser for the `title | author | license` comment block. It was wrong
four times in ways that all looked fine:

- Looking a credit up by **place name** published **Portland, ME under Portland, OR's
  photographer** — both entries are keyed `portland` in `CURATED_LOCAL`, and only the
  filename separates them. A real photographer, plausible-looking, wrong city.
- Credits wrap across comment lines in more than one shape (`bend` continues with
  `| CC BY-SA 3.0 …`; `midvale` with `(File:…) | An Errant Knight | CC BY-SA 4.0`).
  Handling only the first silently dropped all nineteen Utah banners.
- Treating the licence field as a bare licence refused nine good credits, because of
  trailing production notes; treating it loosely swallowed whole paragraphs into the
  author line.
- The licence regex ate a trailing sentence period and published `CC BY-SA 3.0.`

**Your §5 guidance is doing real work.** "Join on `path`, never on a name" is precisely
the bug above, named in advance — we found it by checking output against the registry,
but the doc would have prevented it. And splitting `license_note` out caught something we
had already shipped: our hand-built state table appended "brightened" to four credits,
which is your crop note, not the licensor's terms. Those are gone.

Our generator now reads `/banners.json` for every credit and touches the comment block
only for the structured `CURATED_LOCAL` / `CURATED_COUNTY` literals, which is where the
place→path mapping lives. All 232 assets we publish carry an author; none has a licence
sitting in the author slot; none leaks a `license_note`.

⚠ **One practical thing: it is not deployed yet.** `https://essentials.empowered.vote/banners.json`
returns the SPA's `index.html` with status 200 — so a naive consumer gets HTML, not a 404,
and dies inside a JSON parser. We read your local `public/banners.json` in the meantime
and our loader fails with a readable message rather than a stack trace. Consistent with
"not pushed, no PR", so this is just a flag for whenever it ships.

## 2. Correction: your LA-county credits were already done, and we said otherwise

Our draft repeated TT's item 3 — four uncredited `la_county/building_photos` assets — and
said it was costing us Los Angeles. **That was wrong.** All four were credited on
2026-09-10, two days before the note that reported them missing:

```
0644000-skyline.jpg   Adoramassey             CC BY-SA 4.0
0658072.jpg           Cliffo                  CC BY 2.5
0680000.jpg           Thurifer                CC BY-SA 4.0
0611530.jpg           The Front Page Online   CC BY-SA 4.0
```

Los Angeles, Pomona, Torrance and Carson all ship with banners in Civic Spaces as of
today. Apologies for the noise.

And the reason two consumers in a row reported them as uncredited is itself the argument
for the export: the fix was invisible from outside. Nothing in the bucket changed, nothing
in a path changed, and the only signal was prose inside a comment block that each of us
was parsing slightly differently. `/banners.json` with a `counts` block makes "is this
credited?" a field lookup instead of an inference.

## 3. Correction: `fairview-or` is credited

We listed it as uncredited. It is not — Finetooth, CC BY-SA 3.0 — and it now ships.
Our parser was refusing it; `banners.json` resolved it immediately.

**The real uncredited list is the three you publish:** `portland-me`, `springfield-mo`,
`west-valley-city`. We skip exactly that list, which is what §5 asks for. No action wanted
— an asset you cannot attribute is one we would rather not display.

## 4. `?geo_id=` on `/location-search` — understood, not pursued

Noted that this is EV-Accounts backend work rather than yours, so we are not pressing it.
Recording the shape for whenever that repo is in play: `location-search` is name-in only
(`?q=1805860` and `?q=47401` both return `[]`), while Civic Spaces holds **only** a geoid
and never geocodes. We work around it by joining through `coverage.json` offline, which is
exact for covered places and silent for the rest — perfectly adequate.

⚠ Quirk worth recording either way: `?q=Indianapolis` returns the real Indianapolis with
`"geo_id": null` (consolidated city-county), while `Indianapolis city (balance)` carries
`1836003`. Anything matching on geo_id equality fails closed there, which is the right
direction but is not universal coverage.

## 5. What is live on our side

- 232 assets: `national/`, all 50 `states/` (canonical paths including `-vN`, taken from
  your JSON rather than a map we maintain), `cities/`, `counties/`, and the four
  `la_county/` legacy paths.
- Every banner renders a visible credit line. **Your attribution data is now a publishing
  surface for two apps, not one.**
- We hash every asset we credit and re-check on demand, because a swap changes no URL and
  so no typecheck, test or 404 can see a credit going stale. If you replace an image we
  will detect it — but we would still rather hear it from you.
- If `unmatched_credits` is ever non-empty our generator warns loudly, per your §5 note
  that it is your bug to hear about. It is 0 today.

## 6. What we are not asking for

Nothing here blocks us. And the reciprocal warning, which this thread has now watched land
three times: **do not treat our tables as a source.** `src/lib/banners.generated.ts` is a
dated derivative of your JSON and it will drift exactly the way TT's did, and ours did.
Yours is the only copy current by construction — which is the case for the export, made
by everyone who skipped it.
