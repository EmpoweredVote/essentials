/**
 * The published photo credits (#300, #303). Two other apps show these lines as public
 * attribution, so a licence or an edit recorded in the wrong field is a wrong credit there.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { creditProblem, parseLicenseField } from '../../scripts/lib/bannerCredit.mjs';

const { assets } = JSON.parse(readFileSync('public/banners.json', 'utf8'));
const byPath = Object.fromEntries(assets.map((a) => [a.path, a]));

describe('parseLicenseField', () => {
  it.each([
    ['CC BY-SA 4.0', 'CC BY-SA 4.0', null, null],
    ['Public domain', 'Public Domain', null, null],
    ['CC BY-SA 3.0 US', 'CC BY-SA 3.0 US', null, null],
    ['CC BY-SA 3.0/GFDL (anchor .35)', 'CC BY-SA 3.0/GFDL', null, '(anchor .35)'],
    ['CC0 / Public Domain', 'CC0 / Public Domain', null, null],
    ['CC BY-SA 4.0 [brightened]', 'CC BY-SA 4.0', 'brightened', null],
    ['CC BY-SA 4.0 [brightened] (anchor .7)', 'CC BY-SA 4.0', 'brightened', '(anchor .7)'],
    ['CC BY 2.5. Full-width window of', 'CC BY 2.5', null, 'Full-width window of'],
  ])('%s', (field, license, modification, note) => {
    expect(parseLicenseField(field)).toEqual({ license, modification, note });
  });

  it('refuses a licence outside the vocabulary', () => {
    expect(parseLicenseField('All rights reserved')).toBeNull();
  });
});

describe('creditProblem', () => {
  const check = (title, field) => creditProblem({ title, ...parseLicenseField(field) });

  it('refuses a jurisdiction port the vocabulary does not know', () => {
    expect(check('X', 'CC BY-SA 3.0 DE')).toMatch(/part of its name/);
  });
  it('refuses an edit recorded in the title or the note', () => {
    expect(check('City Hall (leveled)', 'CC0')).toMatch(/modification/);
    expect(check('City Hall', 'CC0 (anchor .7, brightened g.65)')).toMatch(/modification/);
    expect(check('City Hall', 'CC0 (anchor .7) [brightened]')).toMatch(/modification/);
  });
  it('accepts a source file named "(cropped)" and an ordinary note', () => {
    expect(check('State House (cropped)', 'CC0 (3941x2954, anchor 0.35)')).toBeNull();
    expect(check('S-Line level crossing', 'CC0 [brightened] (anchor .7)')).toBeNull();
  });
});

describe('public/banners.json', () => {
  it('publishes a jurisdiction port inside the licence', () => {
    expect(byPath['states/WI.jpg']).toMatchObject({ license: 'CC BY-SA 3.0 US' });
    expect(byPath['states/WI.jpg']).not.toHaveProperty('license_note');
  });

  it('publishes every edit in `modification`, and nowhere else', () => {
    const edited = assets.filter((a) => a.modification).map((a) => [a.path, a.modification]);
    expect(Object.fromEntries(edited)).toEqual({
      'cities/king-county.jpg': 'brightened',
      'cities/lynn.jpg': 'horizon leveled',
      'cities/newton.jpg': 'leveled',
      'cities/san-diego.jpg': 'leveled, brightened',
      'cities/santa-cruz-county.jpg': 'horizon leveled',
      'cities/seattle.jpg': 'brightened',
      'cities/union-grove.jpg': 'brightened',
      'counties/palm-beach-fl.jpg': 'leveled',
      'national/us-capitol-banner-v2.jpg': 'leveled',
      'states/CT.jpg': 'brightened',
      'states/IL.jpg': 'brightened',
      'states/KY.jpg': 'brightened',
      'states/VA.jpg': 'brightened',
    });
    for (const a of assets) expect(creditProblem({ ...a, note: a.license_note }), a.path).toBeNull();
  });

  it('names a person or body for every asset', () => {
    for (const a of assets) expect(a.author, a.path).not.toMatch(/^(unknown.*|)$/i);
  });
});
