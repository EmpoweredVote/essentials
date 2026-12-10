/**
 * Legibility, in one place.
 *
 * ════════════════════════════════════════════════════════════════════════════════════
 *  THE STANDARD THIS REPO HOLDS ITSELF TO
 * ════════════════════════════════════════════════════════════════════════════════════
 *
 *  Text under 24px (or under 18.66px when bold) needs 4.5:1 against what is behind it.
 *  Larger text, and non-text marks that carry meaning (controls, focus rings, chart
 *  strokes, boundaries), need 3:1. Those are the only two numbers.
 *
 *  🔴 DARK IS THE DEFAULT THEME, not an opt-in: `public/theme-init.js` adds `.dark`
 *  unless a choice of `light` was made on an Empowered Vote site. So a fix written
 *  under `html:not(.dark)` or against a LIGHT palette does not reach most readers.
 *  BOTH themes get measured, every time.
 *
 *  The palette already carries its own verdicts. `@empoweredvote/ev-ui` annotates each
 *  brand colour with the ratio it achieves and the job it is therefore allowed to do:
 *
 *      evCoral      #FF5740   3.14:1 on white — large text / UI only
 *      evLightBlue  #59B0C4   2.49:1 on white — decorative / dark bg only
 *      evYellow     #FED12E   1.46:1 on white — accent / dark bg only
 *      evMutedBlue  #00657C   6.66:1 on white — AA body text safe
 *
 *  and ships `accessibleText` (the AA-safe variant of each brand colour: coral #E61B00,
 *  teal #00657C, skyblue #327E8F, yellow #7B640E) plus `semanticTokens.light/.dark`,
 *  whose every layer records its measured ratio. Reach for those before inventing a hex.
 *  Note also `opacity` there: disabled .4, muted .6, subtle .8 — a dim outside that set
 *  is an invention, and the one this module was written for (0.55) was.
 *
 * ════════════════════════════════════════════════════════════════════════════════════
 *  TWO WAYS THIS GETS MEASURED WRONG
 * ════════════════════════════════════════════════════════════════════════════════════
 *
 *  🔴 NEVER regex a colour out of `getComputedStyle`. Tailwind v4 emits `oklch(...)` and
 *  `oklab(... / 0.05)`; a `match(/\d+/g)` grabs lightness/chroma/hue and calls them RGB.
 *  On 2026-10-19 that reported a chip at 1.03:1 that is really 6.58:1, and two failing
 *  labels at 8.31:1 that are really 2.6:1 — it inverted the one that was actually broken.
 *  In a browser, resolve every colour through a 1x1 canvas and read the sRGB bytes.
 *
 *  🔴 NEVER read a declared colour and call it the painted one when an ancestor carries
 *  `opacity`. That opens a stacking context: the whole subtree is composited against what
 *  is BEHIND it — the page, not the card the text sits on. Use `composite()`. This is the
 *  defect the vacant card shipped with: declared 5.62:1, painted 2.56:1.
 *
 *  Sanity check whatever you get back. A ratio near 1.0 between two colours you can tell
 *  apart means the measurement failed, not that the design did.
 */

/** WCAG AA for body text: under 24px, or under 18.66px bold. */
export const AA_TEXT = 4.5;
/** WCAG AA for large text: 24px+, or 18.66px+ bold. */
export const AA_LARGE_TEXT = 3;
/** WCAG 1.4.11 for non-text marks that carry meaning: controls, focus rings, boundaries. */
export const AA_NON_TEXT = 3;

const LARGE_PX = 24;
const LARGE_PX_BOLD = 18.66;
const BOLD = 700;

/** '#rgb' | '#rrggbb' | [r,g,b] -> [r,g,b]. */
export function channels(color) {
  if (Array.isArray(color)) return color.map((c) => Math.round(c));
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color).trim());
  if (!m) throw new Error(`contrast: not a hex colour: ${color}`);
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** [r,g,b] -> '#rrggbb'. */
export function toHex(rgb) {
  return `#${channels(rgb).map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

/** WCAG 2.x relative luminance of an [r,g,b] triple. */
export function luminance(rgb) {
  const [r, g, b] = channels(rgb).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1..21. Order does not matter. */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * What `alpha` — an `opacity` on an ancestor, or an rgba fill — actually paints when `fg`
 * is drawn over `backdrop`. Returns '#rrggbb'. Composite every layer down to the opaque
 * surface before asking for a ratio.
 */
export function composite(fg, backdrop, alpha) {
  const f = channels(fg);
  const b = channels(backdrop);
  return toHex(f.map((c, i) => Math.round(b[i] + (c - b[i]) * alpha)));
}

/** WCAG "large text": 24px, or 18.66px when bold. */
export function isLargeText(fontSizePx, fontWeight = 400) {
  const size = parseFloat(fontSizePx);
  const weight = Number(fontWeight) || 400;
  return weight >= BOLD ? size >= LARGE_PX_BOLD : size >= LARGE_PX;
}

/** The ratio text of this size owes: 4.5:1, or 3:1 once it counts as large. */
export function minRatio(fontSizePx, fontWeight = 400) {
  return isLargeText(fontSizePx, fontWeight) ? AA_LARGE_TEXT : AA_TEXT;
}

/** Does this pair clear AA for text set at this size? */
export function meetsAA(fg, bg, { fontSizePx = 16, fontWeight = 400 } = {}) {
  return contrast(fg, bg) >= minRatio(fontSizePx, fontWeight);
}
