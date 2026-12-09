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
  it('imports both filters', () => {
    const line = results.match(/^import \{([^}]*)\} from '\.\.\/lib\/officeVisibility';$/m);
    expect(line, 'the officeVisibility import should still exist').not.toBeNull();
    const named = line[1].split(',').map((x) => x.trim());
    expect(named).toContain('withoutWaterDistricts');
    expect(named).toContain('withoutWaterRaces');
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

  it('filters the Elections tab on the one value that feeds it', () => {
    expect(results).toMatch(/mergeUpcomingBallot\(withoutWaterRaces\(electionsData\)\)/);
  });

  it('leaves the election DATE memos on the raw data — a date is not a race list', () => {
    for (const name of ['electionsLabelSuffix', 'electionsDaysAway']) {
      const start = results.indexOf(`const ${name} = useMemo`);
      expect(start, `${name} should still exist`).toBeGreaterThan(-1);
      const block = results.slice(start, start + 900);
      expect(block, `${name} must not filter`).not.toMatch(/withoutWaterRaces/);
    }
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
