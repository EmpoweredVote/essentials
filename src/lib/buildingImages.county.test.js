/**
 * The county tier of the registry, read the way its CONSUMERS read it.
 *
 * 🔴 THE TRAP THESE TESTS EXIST FOR: `focus` CAN MAKE A COUNTY INVISIBLE TO CIVIC SPACES,
 * AND NOTHING GOES RED.
 *
 * Civic Spaces does not import this module. `scripts/generate-banners.mjs` over there reads
 * the CURATED_COUNTY literal as TEXT, with:
 *
 *     /'(\d{5})':\s*\{\s*state:\s*'([A-Z]{2})',\s*src:\s*'([^']+)'/g
 *
 * which requires `src` to follow `state` IMMEDIATELY. Any key written
 * `{ state, focus, src }` is skipped. Measured 2026-12-01 against the registry as it then
 * stood: 13 of its 14 county keys matched, and the one that did not was Santa Cruz
 * (06087) — the only entry carrying a focus. It still reaches Civic Spaces, but only
 * because it also has a coverage.json row; a county without one simply vanishes there,
 * with nothing failing on either side.
 *
 * Indiana's 92 counties all carry a focus and none has a coverage row, so the whole state
 * would have disappeared from that product on the strength of a field order. Writing `src`
 * before `focus` costs nothing — this module reads the object, not its text — so the fix is
 * a convention, and a convention needs a test or it is a comment.
 *
 * ⚠ These read the FILE, not the module, because the defect is textual. A test that only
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

describe('CURATED_COUNTY', () => {
  it('holds all 92 Indiana counties', () => {
    expect(indianaKeys).toHaveLength(92);
    expect(new Set(indianaKeys).size).toBe(92);
  });

  it('writes src before focus, so Civic Spaces can read every Indiana county', () => {
    const invisible = indianaKeys.filter((k) => !readableKeys.includes(k));
    expect(invisible).toEqual([]);
  });

  it('is a real test of field order, not of the regex being lenient', () => {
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
