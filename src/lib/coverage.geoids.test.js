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
});
