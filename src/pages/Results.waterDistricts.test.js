// Guards the CALLER, not the helper.
//
// officeVisibility.test.js proves the predicate is right. That proves nothing
// about whether Results.jsx ever calls it: the whole point of putting the
// filter at the single `list` derivation was that a new fetch lane cannot skip
// it. These tests pin that placement.
//
// Source-level on purpose: this repo has no jsdom (see Results.autoStanceMax.test.js).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const results = readFileSync(new URL('./Results.jsx', import.meta.url), 'utf8');

describe('Results.jsx hides water boards from every lane', () => {
  it('imports the filter', () => {
    expect(results).toMatch(/import \{ withoutWaterDistricts \} from '\.\.\/lib\/officeVisibility'/);
  });

  it('filters the browse channel, which every browse/ZIP/coordinate lane writes to', () => {
    expect(results).toMatch(/const visibleBrowseResults = useMemo\(\s*\(\) => withoutWaterDistricts\(browseResults\)/);
  });

  it('filters the address channel — the hook and the sessionStorage cache', () => {
    expect(results).toMatch(
      /const addressList = useMemo\(\s*\(\) => withoutWaterDistricts\(cachedResult \? cachedResult\.list : hookData\)/,
    );
  });

  it('feeds splitByShare the FILTERED list, so hidden rows cannot reappear in the ZIP sliver disclosure', () => {
    expect(results).toMatch(/splitByShare\(visibleBrowseResults \|\| \[\]\)/);
    expect(results).not.toMatch(/splitByShare\(browseResults/);
  });

  it('derives `list` only from the filtered channels', () => {
    const start = results.indexOf('const list = (searchMode');
    expect(start, 'the list derivation should still exist').toBeGreaterThan(-1);
    const block = results.slice(start, results.indexOf('const phase =', start));
    expect(block).toMatch(/visibleBrowseResults/);
    expect(block).toMatch(/addressList/);
    // The raw, unfiltered arrays must not be read here.
    expect(block).not.toMatch(/\bbrowseResults\b(?!\w)/);
    expect(block).not.toMatch(/\bhookData\b/);
  });
});
