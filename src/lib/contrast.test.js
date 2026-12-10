/**
 * The contrast module is the repo's one place for "is this legible?", so its own numbers
 * have to be right. They are pinned two ways:
 *
 *  1. against the ratios @empoweredvote/ev-ui records in its own token comments
 *     (`evCoral: "#FF5740" // 3.14:1 on white — large text / UI only`), and
 *  2. against PAINTED PIXELS read off production on 2026-12-10 — a headless Chromium
 *     screenshot of the vacant card decoded through a canvas. If `composite()` ever stops
 *     reproducing those bytes, it has stopped describing what a browser actually draws.
 */

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  channels, luminance, contrast, composite, isLargeText, minRatio, meetsAA,
  AA_TEXT, AA_LARGE_TEXT, AA_NON_TEXT,
} from './contrast.js';

describe('the WCAG maths', () => {
  it('puts white on black at 21:1 and a colour on itself at 1:1', () => {
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 5);
    expect(contrast('#00657c', '#00657c')).toBeCloseTo(1, 5);
  });

  it('is symmetric — neither argument is "the foreground"', () => {
    expect(contrast('#4a5568', '#ffffff')).toBeCloseTo(contrast('#ffffff', '#4a5568'), 10);
  });

  it('accepts shorthand hex and channel arrays as well as #rrggbb', () => {
    expect(channels('#fff')).toEqual([255, 255, 255]);
    expect(contrast('#fff', [0, 0, 0])).toBeCloseTo(21, 5);
  });

  it('reproduces the ratios ev-ui records against its own brand tokens', () => {
    // Lifted from node_modules/@empoweredvote/ev-ui tokens — their comments, our maths.
    expect(contrast('#ff5740', '#ffffff')).toBeCloseTo(3.14, 2); // evCoral — "large text / UI only"
    expect(contrast('#00657c', '#ffffff')).toBeCloseTo(6.66, 2); // evMutedBlue — "AA body text safe"
    expect(contrast('#59b0c4', '#ffffff')).toBeCloseTo(2.49, 2); // evLightBlue — "decorative / dark bg only"
    expect(contrast('#e61b00', '#ffffff')).toBeCloseTo(4.64, 2); // accessibleText.coral
    expect(contrast('#7b640e', '#ffffff')).toBeCloseTo(5.72, 2); // accessibleText.yellow
  });

  it('luminance is ordered the way the eye is: green outweighs red outweighs blue', () => {
    expect(luminance(channels('#00ff00'))).toBeGreaterThan(luminance(channels('#ff0000')));
    expect(luminance(channels('#ff0000'))).toBeGreaterThan(luminance(channels('#0000ff')));
  });
});

describe('composite — what `opacity` actually paints', () => {
  /**
   * 🔴 THE TRAP THIS FUNCTION EXISTS FOR. `opacity` on an element is not a hint about text
   * colour; it opens a stacking context and composites the WHOLE subtree against whatever is
   * BEHIND it — the page, not the card the text sits on. So neither the declared text colour
   * nor the declared card colour is what a reader sees, and getComputedStyle reports both
   * unchanged. Only the painted pixel knows.
   */
  /**
   * ⚠ Chromium TRUNCATES each composited channel where this module rounds, so a painted
   * byte can sit one step below the arithmetic. That is a 1/255 difference and it moves a
   * ratio by ~0.01 — irrelevant to a 4.5 threshold, but it means "byte for byte" is the
   * wrong claim to make. Each channel is asserted within one step, and the RATIO, which is
   * what any decision rests on, within 0.02 of the pixels actually read off production.
   */
  const withinOneStep = (got, want) =>
    channels(got).every((c, i) => Math.abs(c - channels(want)[i]) <= 1);

  it('scores the vacant card exactly as production painted it', () => {
    // Every hex below is a PIXEL, read off a screenshot of the live card on 2026-12-10 and
    // decoded through a canvas — the glyph core against the surface beside it. Nothing here
    // is derived from a stylesheet, so these assertions calibrate the ratio maths itself.
    expect(contrast('#525961', '#11161d')).toBeCloseTo(2.56, 2); // office title + description
    expect(contrast('#848a90', '#11161d')).toBeCloseTo(5.21, 2); // the name "Vacant"
    expect(contrast('#929496', '#92372d')).toBeCloseTo(2.46, 2); // white on the coral badge
    expect(contrast('#939da8', '#f6fafb')).toBeCloseTo(2.62, 2); // light: title + description
    expect(contrast('#6aa6b3', '#f6fafb')).toBeCloseTo(2.59, 2); // light: the name
  });

  it('predicts those painted pixels from the colours the stylesheet declared', () => {
    // Declared: #8b949e text on a #161b22 card. Painted: neither, because `opacity: 0.55`
    // composited both against the page behind them. This is the step a declared-colour
    // audit skips, and skipping it is how 2.56:1 passed for a 5.62:1 pair.
    expect(withinOneStep(composite('#8b949e', '#0d1117', 0.55), '#525961')).toBe(true);
    expect(withinOneStep(composite('#161b22', '#0d1117', 0.55), '#11161d')).toBe(true);
  });

  it('is the identity at full opacity and the background at zero', () => {
    expect(composite('#8b949e', '#0d1117', 1)).toBe('#8b949e');
    expect(composite('#8b949e', '#0d1117', 0)).toBe('#0d1117');
  });
});

describe('the AA threshold depends on the size the text is actually set at', () => {
  it('treats 24px, and 18.66px bold, as large text', () => {
    expect(isLargeText(24, 400)).toBe(true);
    expect(isLargeText(18.66, 700)).toBe(true);
    expect(isLargeText(18.66, 400)).toBe(false);
  });

  it('does NOT treat 14px bold as large text — the usual mistake', () => {
    // Every text element on the vacant card is below the large-text line, so all of it
    // owes 4.5:1. "It's bold, so 3:1 is fine" is how a failing card passes review.
    expect(isLargeText(14, 700)).toBe(false);
    expect(minRatio(14, 700)).toBe(AA_TEXT);
    expect(minRatio(24, 400)).toBe(AA_LARGE_TEXT);
  });

  it('meetsAA judges a pair against the size it is set at', () => {
    expect(meetsAA('#ffffff', '#ff5740', { fontSizePx: 10, fontWeight: 600 })).toBe(false);
    expect(meetsAA('#ffffff', '#ff5740', { fontSizePx: 30, fontWeight: 400 })).toBe(true);
  });

  it('exposes the non-text threshold for controls and boundaries', () => {
    expect(AA_NON_TEXT).toBe(3);
  });
});

/**
 * 🔴 WHY THIS MODULE EXISTS AT ALL, AND WHY THIS GUARD DOES.
 *
 * The faint-text defect keeps coming back, and the reason is structural: before this file
 * there was nowhere to put the answer. The WCAG luminance coefficients had been typed out
 * three separate times — in CompassIntro.test.js, and twice inside LensChipRow.jsx — so
 * "is this legible?" was re-derived from scratch at each site, and nothing carried the
 * thresholds, the composite rule, or the knowledge that dark is the default theme.
 *
 * A fourth copy means somebody is about to answer that question alone again. The two that
 * predate this module are listed; anything else fails. Migrating them is a separate change
 * — delete the entry when one goes.
 */
describe('the standard lives in one place', () => {
  const SRC_DIR = fileURLToPath(new URL('..', import.meta.url));

  const GRANDFATHERED = [
    'components/CompassIntro.test.js', // lifts LIGHT/DARK literals, asserts its own ratios
    'components/LensChipRow.jsx', // lightenForDark + darkenForLight, two more copies
  ];

  function walk(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const full = join(dir, e.name);
      if (e.isDirectory()) return walk(full);
      return /\.(js|jsx)$/.test(e.name) ? [full] : [];
    });
  }

  it('is the only place the WCAG luminance coefficients are written down', () => {
    const copies = walk(SRC_DIR)
      .filter((f) => /0\.2126|0\.7152|12\.92/.test(readFileSync(f, 'utf8')))
      .map((f) => relative(SRC_DIR, f).split(sep).join('/'))
      .filter((f) => f !== 'lib/contrast.js' && f !== 'lib/contrast.test.js')
      .sort();

    expect(copies).toEqual(GRANDFATHERED.slice().sort());
  });
});
