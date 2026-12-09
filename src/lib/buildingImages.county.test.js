/**
 * The county tier of the registry, read the way its CONSUMERS read it.
 *
 * Civic Spaces does not import this module. `scripts/generate-banners.mjs` over there reads
 * the CURATED_COUNTY literal as TEXT and copies each entry's `focus` into its own table,
 * which HeroBanner.tsx applies as `object-position`. Verified end to end 2026-12-02 by
 * running that generator against this registry: all 92 Indiana counties arrive with their
 * focus intact.
 *
 * ⚠ ITS PARSER USED TO DEPEND ON FIELD ORDER, AND FAILED SILENTLY WHEN IT DID. Until that
 * repo's PR #185 (merged 2026-11-28) the expression was
 *
 *     /'(\d{5})':\s*\{\s*state:\s*'([A-Z]{2})',\s*src:\s*'([^']+)'/g
 *
 * which required `src` to follow `state` immediately, so any entry carrying a `focus` fell
 * out of the map with nothing red on either side. Santa Cruz (06087) was the only one, and
 * it survived only because it also has a coverage.json row. These 92 have no coverage rows.
 *
 * The order is still asserted below. Not because Civic Spaces needs it — it does not any
 * more — but because this registry is read as text by more than one consumer, the shape that
 * broke is cheap to keep working, and a convention with no test is a comment. What the test
 * must NOT do is claim a reason that is no longer true, which is why this header says who
 * fixed it and when.
 *
 * ⚠ These read the FILE, not the module, because the property is textual. A test that only
 * called getBuildingImages() would pass with the fields in either order and prove nothing.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getBuildingImages } from './buildingImages.js';

const SRC = readFileSync(fileURLToPath(new URL('./buildingImages.js', import.meta.url)), 'utf8');
const countyBody = SRC.slice(SRC.indexOf('const CURATED_COUNTY = {'));

/** Every geoid key in the map, however the entry is written. */
const allKeys = [...countyBody.matchAll(/^\s*'(\d{5})':/gm)].map((m) => m[1]);

/** The keys Civic Spaces' generator can actually read, by its own expression. */
const CIVIC_SPACES_RE = /'(\d{5})':\s*\{\s*state:\s*'([A-Z]{2})',\s*src:\s*'([^']+)'/g;
const readableKeys = [...countyBody.matchAll(CIVIC_SPACES_RE)].map((m) => m[1]);

const indianaKeys = allKeys.filter((k) => k.startsWith('18'));
const nebraskaKeys = allKeys.filter((k) => k.startsWith('31'));
const californiaKeys = allKeys.filter((k) => k.startsWith('06'));
const delawareKeys = allKeys.filter((k) => k.startsWith('10'));

/**
 * The four California counties that were here BEFORE the 2026-12-09 wave, from earlier one-off
 * work. They sit on `cities/` paths, were never part of the county review, and are deliberately
 * left alone — so the wave's own count is californiaKeys minus these.
 */
const CA_PRE_EXISTING = ['06037', '06041', '06065', '06087'];

/**
 * The two California counties held back on 2026-12-09 and RESOLVED the same day. Both are in
 * the registry now, so the held set is empty — kept as a named constant, rather than deleted,
 * because the two assertions below are what stop either defect coming back.
 */
const CA_HELD = [];

/**
 * The two that were held, and what each now ships. Kings needed a different photograph; San
 * Bernardino needed the same one with its frame cropped off.
 */
const CA_RESOLVED = {
  '06031': 'kings-county-ca', // was an aerial; now a Hanford street, from a CATEGORY sweep
  '06071': 'san-bernardino-county-ca', // same photograph, 10px yellow frame cropped away
};

/**
 * The thirteen Nebraska counties that ship blank, recorded `exhausted` in ev-accounts by
 * CC_0602 and CC_0603. Listed here so the registry's gap is a stated set and not an
 * accident of counting: a fourteenth absence would fail the length check below, and a
 * missing one of these would fail the membership check.
 */
const NE_EXHAUSTED = [
  '31005', // Arthur    — only candidate was an orbital frame
  '31009', // Blaine    — aerial
  '31013', // Box Butte — an indoor press visit, and two posed portraits of private people
  '31051', // Dixon     — a car show; all five are red/cyan anaglyph 3D
  '31063', // Frontier  — aerials
  '31073', // Gosper    — aerial, and its title names FURNAS County
  '31077', // Greeley   — aerials; two name Ord, which is in VALLEY County
  '31093', // Howard    — five photographs of LICENCE PLATES
  '31113', // Logan     — only candidate was an orbital frame
  '31115', // Loup      — the sweep found no candidate
  '31133', // Pawnee    — the photograph is of COLORADO; see the registry note
  '31139', // Pierce    — all five were orbital frames
  '31167', // Stanton   — the sweep found no candidate
];

describe('CURATED_COUNTY', () => {
  it('holds all 92 Indiana counties', () => {
    expect(indianaKeys).toHaveLength(92);
    expect(new Set(indianaKeys).size).toBe(92);
  });

  it('writes src before focus, the shape every version of that parser can read', () => {
    const invisible = indianaKeys.filter((k) => !readableKeys.includes(k));
    expect(invisible).toEqual([]);
  });

  it('is a real test of field order, not of the old regex being lenient', () => {
    // The positive control. If this expression accepted state/focus/src too, the test
    // above would pass no matter what the registry said.
    const withFocusFirst = "  '99999': { state: 'XX', focus: '50% 30%', src: 'https://example/x.jpg' },";
    expect(new RegExp(CIVIC_SPACES_RE.source).test(withFocusFirst)).toBe(false);
    const withSrcFirst = "  '99999': { state: 'XX', src: 'https://example/x.jpg', focus: '50% 30%' },";
    expect(new RegExp(CIVIC_SPACES_RE.source).test(withSrcFirst)).toBe(true);
  });

  it('gives every Indiana county a two-axis focus', () => {
    // A bare '83%' is read by CSS as the HORIZONTAL position with the other axis centred —
    // the operator's crop silently discarded. Both axes, every time.
    const bad = [];
    for (const geoid of indianaKeys) {
      const { focus } = getBuildingImages('', 'IN', geoid);
      if (!/^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/.test(focus.Local ?? '')) bad.push(`${geoid}: ${focus.Local}`);
    }
    expect(bad).toEqual([]);
  });

  it('serves every Indiana county a banner under counties/', () => {
    const bad = [];
    for (const geoid of indianaKeys) {
      const { Local } = getBuildingImages('', 'IN', geoid);
      if (!Local || !Local.includes('/politician_photos/counties/')) bad.push(`${geoid}: ${Local}`);
    }
    expect(bad).toEqual([]);
  });

  it('lets an Indiana city keep its own banner', () => {
    // A city key always wins. Fort Wayne sits in Allen County (18003) and must not change.
    const fw = getBuildingImages('Fort Wayne', 'IN', '18003');
    expect(fw.Local).toContain('cities/fort-wayne.jpg');
    const allen = getBuildingImages('', 'IN', '18003');
    expect(allen.Local).toContain('counties/allen-county-in.jpg');
    expect(allen.Local).not.toBe(fw.Local);
  });

  it('does not answer an Indiana county banner to another state', () => {
    // The geoid carries the state, but the entry's own `state` is the gate getBuildingImages
    // applies — a caller passing a mismatched abbreviation must get nothing, not Indiana.
    expect(getBuildingImages('', 'OH', '18003').Local).toBeNull();
  });
});

describe('CURATED_COUNTY — Nebraska', () => {
  it('holds 80 of Nebraska\'s 93 counties', () => {
    expect(nebraskaKeys).toHaveLength(80);
    expect(new Set(nebraskaKeys).size).toBe(80);
  });

  it('leaves out exactly the thirteen that have nothing, by name', () => {
    // 🔴 A COUNT IS NOT A CLAIM ABOUT WHICH ROWS. 80 + 13 = 93 would still hold if the
    // registry carried Pawnee and dropped York instead, so assert the membership.
    const present = NE_EXHAUSTED.filter((g) => nebraskaKeys.includes(g));
    expect(present).toEqual([]);
    expect(nebraskaKeys.length + NE_EXHAUSTED.length).toBe(93);
  });

  it('keeps Pawnee County out, because its photograph is of Colorado', () => {
    // The single most important absence in this file. `File:Pawnee Butte Nebraska.jpg` is
    // the Pawnee Buttes in Weld County, COLORADO — the only one of the 81 reviewed keeps
    // placed by its caption rather than by coordinate.
    expect(nebraskaKeys).not.toContain('31133');
    expect(getBuildingImages('', 'NE', '31133').Local).toBeNull();
  });

  it('writes src before focus for every Nebraska entry too', () => {
    const invisible = nebraskaKeys.filter((k) => !readableKeys.includes(k));
    expect(invisible).toEqual([]);
  });

  it('gives every Nebraska county a two-axis focus', () => {
    const bad = [];
    for (const geoid of nebraskaKeys) {
      const { focus } = getBuildingImages('', 'NE', geoid);
      if (!/^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/.test(focus.Local ?? '')) bad.push(`${geoid}: ${focus.Local}`);
    }
    expect(bad).toEqual([]);
  });

  it('serves every Nebraska county a distinct banner under counties/', () => {
    const urls = [];
    const bad = [];
    for (const geoid of nebraskaKeys) {
      const { Local } = getBuildingImages('', 'NE', geoid);
      if (!Local || !/\/politician_photos\/counties\/[a-z-]+-ne\.jpg$/.test(Local)) bad.push(`${geoid}: ${Local}`);
      else urls.push(Local);
    }
    expect(bad).toEqual([]);
    // 80 counties, 80 different photographs — a copied line would show up here.
    expect(new Set(urls).size).toBe(80);
  });

  it('does not answer a Nebraska county banner to another state', () => {
    expect(getBuildingImages('', 'IA', '31109').Local).toBeNull();
  });
});

describe('CURATED_COUNTY — California', () => {
  it('holds all 58 California counties: 54 from the wave and the 4 that were already here', () => {
    expect(californiaKeys).toHaveLength(58);
    expect(new Set(californiaKeys).size).toBe(58);
    for (const k of CA_PRE_EXISTING) expect(californiaKeys).toContain(k);
    expect(californiaKeys.filter((k) => !CA_PRE_EXISTING.includes(k))).toHaveLength(54);
  });

  it('leaves none of California held back', () => {
    // 🔴 A COUNT IS NOT A CLAIM ABOUT WHICH ROWS. 58 would still hold if the registry carried
    // Kings twice and dropped Yuba, so assert the membership too.
    expect(CA_HELD.filter((g) => californiaKeys.includes(g))).toEqual([]);
    expect(californiaKeys.length + CA_HELD.length).toBe(58);
  });

  it('serves Kings County a photograph that is not one of its five aerials', () => {
    // Kings was held because "Hanford Viaduct 2024" is an aerial. The repair is a DIFFERENT
    // photograph — a Hanford street — because all five of its geometry candidates failed and
    // two of the others are aerials as well. So pin the asset, not just the presence: putting
    // any of the rejected frames back under this geoid must fail here.
    expect(californiaKeys).toContain('06031');
    const src = getBuildingImages('', 'CA', '06031').Local;
    expect(src).toContain('counties/kings-county-ca.jpg');
    for (const rejected of ['viaduct', 'hsr', 'bollworm', 'chevron', 'kettleman']) {
      expect(src.toLowerCase()).not.toContain(rejected);
    }
  });

  it('serves San Bernardino the same photograph, on the counties/ path, with its frame gone', () => {
    // 🔑 The hold was about the FILE, not the picture: a flat chartreuse frame, RGB
    // (207, 219, 21), baked into the Commons original. The repair crops it off, so this county
    // keeps the operator's own choice — which is why the test pins the county path rather than
    // a new title, and pins the focus that was re-set from 100% to 90%.
    expect(californiaKeys).toContain('06071');
    const src = getBuildingImages('', 'CA', '06071').Local;
    expect(src).toContain('counties/san-bernardino-county-ca.jpg');
    expect(countyBody).toMatch(/'06071':[^}]*focus: '50% 90%'/);
  });

  it('names the asset each resolved county ships', () => {
    for (const [geoid, slug] of Object.entries(CA_RESOLVED)) {
      expect(getBuildingImages('', 'CA', geoid).Local).toContain(`counties/${slug}.jpg`);
    }
  });

  it('writes src before focus for every entry of the wave', () => {
    // Scoped to the 52, and that scope is the finding. 06087 Santa Cruz writes
    // { state, focus, src } — focus BEFORE src — so it does not match the strict pattern this
    // file uses as a convention check. It predates the wave and nothing covered it before.
    // ⚠ It is NOT broken today: Civic Spaces reads state, src and focus with independent
    // regexes and its generator names this very entry as the case that fix was for. The old
    // reader required src to follow state directly and dropped 06087 silently.
    const wave = californiaKeys.filter((k) => !CA_PRE_EXISTING.includes(k));
    expect(wave.filter((k) => !readableKeys.includes(k))).toEqual([]);
    // and the pre-existing exception is pinned, so a THIRD ordering cannot creep in unseen
    expect(CA_PRE_EXISTING.filter((k) => !readableKeys.includes(k))).toEqual(['06087']);
  });

  it('gives every county of the wave a two-axis focus', () => {
    // The four pre-existing entries predate the focus field and are excluded on purpose.
    const bad = [];
    for (const geoid of californiaKeys.filter((k) => !CA_PRE_EXISTING.includes(k))) {
      const { focus } = getBuildingImages('', 'CA', geoid);
      if (!/^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/.test(focus.Local ?? '')) bad.push(`${geoid}: ${focus.Local}`);
    }
    expect(bad).toEqual([]);
  });

  it('serves every county of the wave a distinct banner under counties/', () => {
    const urls = [];
    const bad = [];
    for (const geoid of californiaKeys.filter((k) => !CA_PRE_EXISTING.includes(k))) {
      const { Local } = getBuildingImages('', 'CA', geoid);
      if (!Local || !/\/politician_photos\/counties\/[a-z-]+-ca\.jpg$/.test(Local)) bad.push(`${geoid}: ${Local}`);
      else urls.push(Local);
    }
    expect(bad).toEqual([]);
    // 54 counties, 54 different photographs — a copied line would show up here. This is also
    // what proves the two repaired counties did not reuse a neighbour's picture.
    expect(new Set(urls).size).toBe(54);
  });

  it('does not answer a California county banner to another state', () => {
    expect(getBuildingImages('', 'NV', '06001').Local).toBeNull();
  });
});

describe('CURATED_COUNTY — Delaware', () => {
  it('holds all three Delaware counties', () => {
    // The first state finished completely in a single pass.
    expect(delawareKeys.sort()).toEqual(['10001', '10003', '10005']);
  });

  it('serves each one a distinct banner under counties/, with a focus', () => {
    const urls = [];
    for (const geoid of delawareKeys) {
      const { Local, focus } = getBuildingImages('', 'DE', geoid);
      expect(Local, geoid).toMatch(/\/politician_photos\/counties\/[a-z-]+-de\.jpg$/);
      expect(focus.Local, geoid).toMatch(/^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/);
      urls.push(Local);
    }
    expect(new Set(urls).size).toBe(3);
  });

  it('does not answer a Delaware county banner to another state', () => {
    expect(getBuildingImages('', 'MD', '10001').Local).toBeNull();
  });
});
