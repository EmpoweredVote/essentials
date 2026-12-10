/**
 * The vacant card on the results page — source-text and pure-logic only (no jsdom, no React
 * render), matching src/pages/Profile.seatTransition.test.js.
 *
 * Two separate defects are pinned here:
 *
 *  1. The card decided vacancy from `pol.is_vacant`, a CACHED FLAG on the office. It disagrees
 *     with reality in both directions, and it cannot flip on its own date — so a seat that
 *     empties on a known day kept showing its departed holder. See src/lib/seatOccupancy.js.
 *
 *  2. The card rendered no explanation at all. EV-Accounts CC_0299 wrote voter-facing sentences
 *     onto 20 California seats and closed with "WHETHER THE CARD RENDERS IT CANNOT BE CHECKED
 *     FROM THIS REPO" — it did not. `office_description` appeared nowhere in this codebase, so
 *     every one of those sentences reached the API and was never shown to anyone.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { isSeatVacant } from '../lib/seatOccupancy.js';
import { contrast, composite, minRatio, AA_TEXT } from '../lib/contrast.js';

const SRC = readFileSync(new URL('./Results.jsx', import.meta.url), 'utf8');

/** The vacant-card branch only, so a match elsewhere on the page cannot satisfy these. */
const VACANT_BRANCH = SRC.slice(SRC.indexOf('if (isVacant) {'), SRC.indexOf('const hasStances'));

describe('the vacant card explains itself', () => {
  it('renders the seat description, so an empty seat says why it is empty', () => {
    expect(VACANT_BRANCH).toContain('office_description');
  });

  it('keeps the successor block — an empty seat is where "who is arriving" matters most', () => {
    expect(VACANT_BRANCH).toContain('SeatTransition');
  });
});

describe('the vacant card asks the derived question, not the cached flag', () => {
  it('decides vacancy with isSeatVacant', () => {
    expect(SRC).toMatch(/const isVacant = isSeatVacant\(pol\)/);
  });

  it('never reads pol.is_vacant for the display decision', () => {
    expect(SRC).not.toMatch(/const isVacant = pol\.is_vacant/);
  });

  // The two directions the flag gets wrong, asserted against real logic rather than source text.
  it('shows a sitting officeholder rather than an empty card when the flag is stale', () => {
    expect(isSeatVacant({ seat_status: 'held', is_vacant: true })).toBe(false);
  });

  it('shows an empty seat as vacant even though nobody flagged it', () => {
    expect(isSeatVacant({ seat_status: 'vacant', is_vacant: false })).toBe(true);
  });
});

/**
 * 🔴 TWO EMPTY SEATS WITH THE SAME TITLE ARE ONE REACT KEY.
 *
 * The vacant card keyed on `vacant-${pol.office_title}`. That was survivable while only the
 * address lane returned vacant seats — one district, one seat of each title. ev-accounts #2140
 * puts them on browse, and the federal browse page returns TWO vacant seats both titled
 * "Representative". Measured on production 2026-12-10: 6 governments hold more than one vacant
 * seat sharing a title, led by nine vacant Missouri "Representative" seats and two federal ones.
 *
 * `office_id` is the key such a row actually has — EV-Accounts selects `o.id AS office_id` on
 * every politician query precisely because "a seat with no current term returns a row whose p.*
 * columns are all NULL ... so such a row could not be keyed on anything at all".
 */
describe('two vacant seats with the same title are two cards', () => {
  it('keys the vacant card on the office, never on the title alone', () => {
    expect(VACANT_BRANCH).not.toMatch(/`vacant-\$\{pol\.office_title\}`/);
    expect(VACANT_BRANCH).toMatch(/pol\.office_id/);
  });

  it('CONTROL: a held card still keys on the person', () => {
    expect(VACANT_BRANCH).toMatch(/key=\{pol\.id \|\|/);
  });

  it('the keys two same-titled vacant seats produce are different', () => {
    // The expression under test, applied to the two federal rows that collide today.
    const keyOf = (pol) => pol.id || `vacant-${pol.office_id || pol.office_title}`;
    const a = { id: null, office_id: '4e1ab309-a5d2-4c98-9a0d-11034f4896b2', office_title: 'Representative' };
    const b = { id: null, office_id: 'b746cfac-5e06-413e-abde-898c4e4b8a2d', office_title: 'Representative' };

    expect(keyOf(a)).not.toBe(keyOf(b));
  });
});

/**
 * 🔴 THE CARD WAS LEGIBLE IN THE STYLESHEET AND NOT ON THE SCREEN.
 *
 * `opacity: 0.55` on the wrapper is not a hint about text colour — it opens a stacking
 * context, so every glyph inside was composited against the PAGE, not against the card the
 * glyph sits on. Declared 5.62:1; painted 2.56:1. Measured on production 2026-12-10 by
 * screenshotting the live card and decoding the pixels through a canvas:
 *
 *      element                     dark (DEFAULT)   light    undimmed
 *      name "Vacant" 14/700             5.21         2.59    14.64 / 6.66
 *      office title  12/400             2.56  ✗      2.62 ✗   5.62 / 7.53
 *      office_description 13/400        2.56  ✗      2.62 ✗   5.62 / 7.53
 *      "VACANT" badge 10/600            2.46  ✗      1.95 ✗   3.14 / 3.14
 *      avatar initial 16/700            3.77  ✗      2.59 ✗   6.66 / 6.66
 *
 * Nothing on the card reaches WCAG large text (24px, or 18.66px bold), so all of it owes
 * 4.5:1. Reaching that by raising the opacity would have needed 0.87 in dark and 0.80 in
 * light — not a dim at all — so the dim is gone and the vacancy is signalled by the name,
 * the badge and the explanation instead.
 *
 * ⚠ The badge was ALREADY failing before the dim: white on brand coral is 3.14:1, and
 * ev-ui's own token says so (`evCoral: "#FF5740" // 3.14:1 on white — large text / UI only`).
 * It is flipped to near-black ON the coral, which keeps the locked brand colour.
 */
describe('the vacant card is legible — measured, not declared', () => {
  const CSS = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

  /** Pull a declared value straight out of src/index.css, so the test reads what ships. */
  function declared(selector, prop = 'color') {
    const at = CSS.indexOf(`${selector} {`);
    if (at === -1) throw new Error(`src/index.css declares no rule for \`${selector}\``);
    const body = CSS.slice(at, CSS.indexOf('}', at));
    const m = body.match(new RegExp(`[;{]\\s*${prop}:\\s*(#[0-9a-f]{3,6})`, 'i'));
    if (!m) throw new Error(`\`${selector}\` declares no ${prop}`);
    return m[1];
  }

  // Surfaces. The dark card colour is ours; the light card and the badge chip are ev-ui's
  // (`colors.bgWhite`, `colors.evCoral`), which this repo does not redeclare.
  const DARK_CARD = declared('.dark .ev-politician-card', 'background-color');
  const LIGHT_CARD = '#ffffff';
  const BADGE_CHIP = '#ff5740';

  it('no longer dims the card with an opacity group', () => {
    expect(VACANT_BRANCH).not.toMatch(/opacity:\s*0?\.\d+/);
  });

  it('CONTROL: the colours it shipped with fail this very assertion', () => {
    // Same threshold, applied to what was on screen yesterday. If this ever passes, the
    // numbers above have drifted and the rest of this block is measuring nothing.
    const ink = composite('#8b949e', '#0d1117', 0.55);
    const surface = composite('#161b22', '#0d1117', 0.55);
    expect(contrast(ink, surface)).toBeLessThan(AA_TEXT);
  });

  it('states the explanation in a colour the cascade will actually honour', () => {
    // `.dark .ev-politician-card p { color: #8b949e !important }` out-specifies an inline
    // style, so `style={{ color: isDark ? '#cbd5e0' : ... }}` was dead code in dark mode —
    // getComputedStyle returned #8b949e, never #cbd5e0. A class that carries the extra
    // specificity is the only way to win.
    expect(VACANT_BRANCH).not.toMatch(/isDark \? '#cbd5e0'/);
    expect(VACANT_BRANCH).toMatch(/className="ev-vacant-note"/);
    expect(CSS).toContain('.dark .ev-politician-card p.ev-vacant-note {');
    expect(CSS).toContain('.dark .ev-politician-card p {'); // the rule it must beat
  });

  it('sets the explanation above 4.5:1 in BOTH themes — dark is the default', () => {
    expect(contrast(declared('.ev-politician-card p.ev-vacant-note'), LIGHT_CARD))
      .toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(declared('.dark .ev-politician-card p.ev-vacant-note'), DARK_CARD))
      .toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('makes the badge readable without giving up the locked brand coral', () => {
    expect(contrast(declared('.ev-politician-card > span'), BADGE_CHIP))
      .toBeGreaterThanOrEqual(AA_TEXT);
    expect(BADGE_CHIP).toBe('#ff5740');
  });

  it('CONTROL: white on that same chip is the failure being fixed', () => {
    expect(contrast('#ffffff', BADGE_CHIP)).toBeLessThan(AA_TEXT);
  });

  it('leaves the name and the office title clear of 4.5:1 too', () => {
    // These come from rules the card already had; undimmed they pass, and this pins them
    // so a later palette change cannot quietly undo the fix.
    expect(contrast(declared('.dark .ev-politician-card h3'), DARK_CARD))
      .toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(declared('.dark .ev-politician-card p'), DARK_CARD))
      .toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast('#00657c', LIGHT_CARD)).toBeGreaterThanOrEqual(AA_TEXT); // ev-ui h3, light
    expect(contrast('#4a5568', LIGHT_CARD)).toBeGreaterThanOrEqual(AA_TEXT); // subtitle, light
  });

  it('none of this text is WCAG "large", so 4.5:1 is the right bar for all of it', () => {
    expect(minRatio(14, 700)).toBe(AA_TEXT); // name
    expect(minRatio(13, 400)).toBe(AA_TEXT); // description
    expect(minRatio(12, 400)).toBe(AA_TEXT); // office title
    expect(minRatio(10, 600)).toBe(AA_TEXT); // badge
    expect(minRatio(16, 700)).toBe(AA_TEXT); // avatar initial
  });
});
