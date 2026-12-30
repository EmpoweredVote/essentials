/**
 * One geoid, one place.
 *
 * 🔴🔴 THE DEFECT THIS EXISTS FOR TAKES A BANNER AWAY FROM A CITY, AND NOTHING HERE GOES RED.
 *
 * `coverage.json` is published as two lists — cities and counties — and Civic Spaces' banner
 * generator walks the cities and THEN the counties, writing both into one map keyed by geoid.
 * The later loop overwrites the earlier one. So a geoid that appears in BOTH lists is not a
 * duplicate row that a reader would shrug at: it is the county quietly winning a geoid the
 * city already owned, in another product, with no error on either side.
 *
 * Measured on 2026-12-02 while adding Indiana's county tier. Indianapolis and Marion County
 * are one consolidated government sharing geoid 18097, and the Indianapolis city row already
 * claims it. With a Marion County row briefly in place, Civic Spaces' generated table moved
 * geoid 18097 from `cities/indianapolis.jpg` to `counties/marion-county-in.jpg`.
 *
 * ⚠ Essentials' own registry does NOT have this bug and cannot catch it: `getBuildingImages`
 * matches the city KEY before it looks at the county geoid, so "a city banner always wins"
 * holds here however these lists are written. The rule only breaks where the name is gone and
 * the geoid is all that is left — which is why the guard belongs on the coverage data rather
 * than on the banner lookup.
 *
 * ▶ The next consolidated city-county modelled on its county's geoid hits the same wall.
 */
import { describe, it, expect } from 'vitest';
import { COVERAGE_STATES, COVERAGE_COUNTIES } from './coverage.js';
import { getBuildingImages } from './buildingImages';

const cityGeoids = new Map();   // geoid -> label
for (const state of COVERAGE_STATES) {
  for (const area of state.areas ?? []) {
    for (const g of area.browseGovernmentList ?? []) cityGeoids.set(g, `${area.label}, ${state.abbrev}`);
  }
}
const countyGeoids = new Map();
for (const c of COVERAGE_COUNTIES) {
  for (const g of c.browseGovernmentList ?? []) countyGeoids.set(g, `${c.label}, ${c.browseStateAbbrev}`);
}

describe('coverage geoids', () => {
  it('never claims the same geoid as both a city and a county', () => {
    const shared = [...countyGeoids.keys()]
      .filter((g) => cityGeoids.has(g))
      .map((g) => `${g}: city "${cityGeoids.get(g)}" vs county "${countyGeoids.get(g)}"`);
    expect(shared).toEqual([]);
  });

  it('lists no geoid twice within the counties', () => {
    const all = COVERAGE_COUNTIES.flatMap((c) => c.browseGovernmentList ?? []);
    const dupes = [...new Set(all.filter((g, i) => all.indexOf(g) !== i))];
    expect(dupes).toEqual([]);
  });

  it('gives every county row a distinct label', () => {
    // Labels are what a reader picks from, and what Treasury Tracker shows. Two "Washington
    // County" rows are two different states and cannot be told apart once rendered.
    const labels = COVERAGE_COUNTIES.map((c) => c.label);
    const dupes = [...new Set(labels.filter((l, i) => labels.indexOf(l) !== i))];
    expect(dupes).toEqual([]);
  });

  it('is a real test, not one that passes on an empty read', () => {
    // The positive control: these lists must actually have been loaded. A guard computed from
    // an empty array reports "no collisions" forever.
    expect(cityGeoids.size).toBeGreaterThan(200);
    expect(countyGeoids.size).toBeGreaterThan(100);
    expect(cityGeoids.get('18097')).toBe('Indianapolis, IN');
  });

  it('carries Indiana\'s county tier', () => {
    const indiana = [...countyGeoids.keys()].filter((g) => g.startsWith('18'));
    expect(indiana).toHaveLength(91);
    // Elkhart, Starke and Switzerland were held out while they had a banner but no seeded
    // county government. ev-accounts CC_0574 seated all three on 2026-12-02 (19 offices each,
    // every one held), and each was re-probed through the live browse path before it was
    // added here, so they are now claimed like any other county.
    for (const present of ['18039', '18149', '18155']) {
      expect(countyGeoids.has(present)).toBe(true);
    }
    // 🔴 Marion stays out for a different reason entirely, and it is not a coverage gap:
    // geoid 18097 is Indianapolis's, and a county row here takes that city's banner away in
    // Civic Spaces. See the note in coverage.js.
    expect(countyGeoids.has('18097')).toBe(false);
  });

  it('never lets two city rows claim one geoid', () => {
    // 🔴 cityGeoids is a Map, so a duplicate COLLAPSES rather than erroring, and the collision
    // tests above read that Map — they cannot see a city-versus-city clash at all. Two rows on
    // one geoid means one of them browses to the other's officials, with nothing to say so.
    const all = COVERAGE_STATES.flatMap((st) =>
      (st.areas ?? []).flatMap((a) => (a.browseGovernmentList ?? []).map((g) => `${g} (${a.label}, ${st.abbrev})`))
    );
    const codes = all.map((x) => x.split(' ')[0]);
    const dupes = all.filter((x, i) => codes.indexOf(x.split(' ')[0]) !== i);
    expect(dupes).toEqual([]);
  });
});

/**
 * 🔴🔴 A COVERAGE ROW'S GEOID IS NOT GUARDED BY ANYTHING ELSE IN THIS SUITE.
 *
 * Measured 2026-12-08 while adding the seven cities below: changing Carmel's geoid from
 * 1810342 to 9999999 and running the whole suite gave 58 files, 946 tests, ALL PASSING. A
 * wrong geoid ships silently — the chip renders, the browse call returns the federal, state
 * and county tiers for somewhere, and only a human who knows Carmel would notice that none of
 * the rows is Carmel's.
 *
 * So these are fixtures, and that is the point: each pair was measured against the LIVE browse
 * API before it was written here, and the test's job is to hold the measured value still.
 */
describe('Indiana city coverage rows', () => {
  const indiana = COVERAGE_STATES.find((s) => s.abbrev === 'IN');

  // label -> geoid, and the count of ITS OWN rows the live browse path returned on 2026-12-08.
  // ⚠ The row TOTAL is not recorded and must never be used: ~90 rows come back for any Indiana
  // place because the federal, state and county tiers answer every request. Only the count of
  // rows whose government_name is the city's own supports a coverage claim — the Elkhart rule.
  const MEASURED = [
    ['Carmel', '1810342', 11],
    ['Evansville', '1822000', 11],
    ['Kokomo', '1840392', 11],
    ['Muncie', '1851876', 10], // 11 offices, one flagged vacant; browse does not surface it
    ['Noblesville', '1854180', 12],
    ['South Bend', '1871000', 11],
    ['Terre Haute', '1875428', 11],
  ];

  it('is reading a populated Indiana block', () => {
    // the positive control: everything below is vacuous against an empty or renamed list
    expect(indiana).toBeDefined();
    expect(indiana.areas.length).toBeGreaterThanOrEqual(13);
    expect(indiana.areas.some((a) => a.label === 'Bloomington')).toBe(true);
  });

  it.each(MEASURED)('%s browses on geoid %s', (label, geoid) => {
    const row = indiana.areas.find((a) => a.label === label);
    expect(row, `no coverage row labelled "${label}"`).toBeDefined();
    expect(row.browseGovernmentList).toEqual([geoid]);
    expect(row.browseStateAbbrev).toBe('IN');
  });

  it('claims no compass coverage for any of the seven', () => {
    // hasContext is a claim that a reader will find stances. Six have zero answers; Evansville
    // has eight rows from ONE official of eleven seated. 🔴 One in eleven is not city coverage
    // — the Beverly Hills call. Flip it when the council is covered, not when the count moves.
    for (const [label] of MEASURED) {
      const row = indiana.areas.find((a) => a.label === label);
      expect(row.hasContext, `${label} claims compass coverage`).toBe(false);
    }
  });

  it('gives every one of the seven its own banner, with the operator\'s crop', () => {
    // This is why the rows exist. Civic Spaces resolves a CITY banner by joining this label to
    // the registry key, and its city loop has NO registry fallback — so without a row here the
    // photograph is published, paid for in review time, and shown to nobody.
    const got = {};
    for (const [label] of MEASURED) {
      const r = getBuildingImages(`${label}, IN`, 'IN', undefined);
      got[label] = r.Local ? r.Local.split('politician_photos/')[1] : null;
    }
    expect(got).toEqual({
      Carmel: 'cities/carmel.jpg',
      Evansville: 'cities/evansville.jpg',
      Kokomo: 'cities/kokomo.jpg',
      Muncie: 'cities/muncie.jpg',
      Noblesville: 'cities/noblesville.jpg',
      'South Bend': 'cities/south-bend.jpg',
      'Terre Haute': 'cities/terre-haute-v2.jpg',
    });
  });

  it('still answers nothing for the two Indiana rows that have no banner', () => {
    // The negative control for the test above: a matcher that returned a banner for everything
    // would pass it. Ellettsville and Stinesville are covered and correctly fall through to the
    // Indiana state shot.
    for (const label of ['Ellettsville', 'Stinesville']) {
      expect(getBuildingImages(`${label}, IN`, 'IN', undefined).Local).toBeNull();
    }
  });
});

/**
 * The 2026-12-11 pass: Honolulu, seventeen Maine cities and eighteen Indiana cities.
 *
 * These are FIXTURES, for the reason spelled out above the Indiana block: a wrong geoid ships
 * silently and nothing else in this suite would go red. Every pair below was measured against
 * the LIVE browse API on 2026-12-11 before it was written into coverage.js, and this test's
 * only job is to hold the measured value still.
 *
 * ⚠ The number recorded is rows whose government_name is the place's OWN — never the row total,
 * which is meaningless because the federal, state and county tiers answer every request.
 */
describe('coverage rows added 2026-12-11', () => {
  // [state, label, geoid, its-own rows on 2026-12-11]
  const MEASURED = [
    ['HI', 'Honolulu', '15003', 11],

    ['ME', 'Augusta', '2302100', 18],
    ['ME', 'Bath', '2303355', 9],
    ['ME', 'Belfast', '2303950', 6],
    ['ME', 'Brewer', '2306925', 5], // 5 rows, 4 named: one seat vacant, and browse returns it
    ['ME', 'Calais', '2309585', 7],
    ['ME', 'Caribou', '2310565', 7],
    ['ME', 'Eastport', '2321730', 5],
    ['ME', 'Ellsworth', '2323200', 7],
    ['ME', 'Gardiner', '2327085', 8],
    ['ME', 'Hallowell', '2330550', 8],
    ['ME', 'Old Town', '2355225', 7],
    ['ME', 'Presque Isle', '2360825', 7],
    ['ME', 'Rockland', '2363590', 5],
    ['ME', 'Saco', '2364675', 8],
    ['ME', 'Sanford', '2365725', 7],
    ['ME', 'Waterville', '2380740', 8],
    ['ME', 'Westbrook', '2382105', 15],

    ['IN', 'Beech Grove', '1804204', 9],
    ['IN', 'Bluffton', '1806220', 9], // 9 rows, 8 named: one seat vacant, and browse returns it
    ['IN', 'Elkhart', '1820728', 11],
    ['IN', 'Fishers', '1823278', 12],
    ['IN', 'Goshen', '1828386', 9],
    ['IN', 'Greensburg', '1829718', 9],
    ['IN', 'Greenwood', '1829898', 11],
    ['IN', 'Hammond', '1831000', 11],
    ['IN', 'Jasper', '1837782', 9],
    ['IN', 'Jeffersonville', '1838358', 11],
    ['IN', 'Lafayette', '1840788', 11],
    ['IN', 'Lawrence', '1842426', 11],
    ['IN', 'Michigan City', '1848798', 11],
    ['IN', 'Mishawaka', '1849932', 11],
    ['IN', 'New Albany', '1852326', 11],
    ['IN', 'New Haven', '1852992', 9],
    ['IN', 'Warsaw', '1880306', 9],
    ['IN', 'Westfield', '1882700', 9],
  ];

  const find = (abbrev, label) =>
    COVERAGE_STATES.find((s) => s.abbrev === abbrev)?.areas.find((a) => a.label === label);

  it('is reading populated blocks, Hawaii included', () => {
    // The positive control: everything below is vacuous if a block is missing or renamed.
    expect(MEASURED).toHaveLength(36);
    expect(COVERAGE_STATES.find((s) => s.abbrev === 'HI'), 'no Hawaii block').toBeDefined();
    expect(COVERAGE_STATES.find((s) => s.abbrev === 'ME').areas.length).toBe(23);
    expect(COVERAGE_STATES.find((s) => s.abbrev === 'IN').areas.length).toBe(31);
  });

  it.each(MEASURED)('%s %s browses on geoid %s', (abbrev, label, geoid) => {
    const row = find(abbrev, label);
    expect(row, `no coverage row labelled "${label}" in ${abbrev}`).toBeDefined();
    expect(row.browseGovernmentList).toEqual([geoid]);
    expect(row.browseStateAbbrev).toBe(abbrev);
  });

  it('claims compass coverage for none of the thirty-six', () => {
    // hasContext is a claim that a reader will find stances. Thirty-four have zero answers
    // outright. 🔴 The two that look covered — Waterville and Brewer — each have ONE official
    // who also holds a State of Maine seat, where those answers were earned. Unearned twice
    // over: on depth (1 of 8, 1 of 4 — the Beverly Hills call) and on provenance.
    for (const [abbrev, label] of MEASURED) {
      expect(find(abbrev, label).hasContext, `${label}, ${abbrev} claims compass coverage`).toBe(false);
    }
  });

  it('gives Honolulu its banner and the other thirty-five the state shot', () => {
    // Honolulu's photograph was already published and referenced by nothing — the unusedAssets
    // shape. The rest have no curated key and correctly fall through; that half is the NEGATIVE
    // control, without which a matcher returning a banner for everything would pass.
    expect(getBuildingImages('Honolulu, HI', 'HI', undefined).Local)
      .toBe('https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/honolulu.jpg');
    for (const [abbrev, label] of MEASURED) {
      if (label === 'Honolulu') continue;
      expect(getBuildingImages(`${label}, ${abbrev}`, abbrev, undefined).Local,
        `${label}, ${abbrev} unexpectedly resolved a city banner`).toBeNull();
    }
  });

  it('resolves the same banner whether the caller browsed or searched an address', () => {
    // browse hands us "Honolulu, HI"; an address hands us "Honolulu". The 2026-12-03 defect was
    // exactly this gap, and it was invisible until someone compared the two call shapes.
    for (const [abbrev, label] of MEASURED) {
      expect(getBuildingImages(`${label}, ${abbrev}`, abbrev, undefined).Local)
        .toBe(getBuildingImages(label, abbrev, undefined).Local);
    }
  });
});
