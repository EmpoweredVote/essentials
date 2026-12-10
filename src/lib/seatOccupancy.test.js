import { describe, it, expect } from 'vitest';
import { isSeatVacant } from './seatOccupancy';

/**
 * These four cases are the two directions the cached flag gets it wrong, plus the
 * back-compat pair. See the module header for why the flag cannot be the signal.
 */
describe('isSeatVacant', () => {
  it('calls a seat vacant when no holder resolved, even though the flag was never set', () => {
    // "some genuinely empty seats were never flagged at all" — essentialsService.ts
    expect(isSeatVacant({ seat_status: 'vacant', is_vacant: false })).toBe(true);
  });

  it('calls a seat held when a holder resolved, even though the flag says vacant', () => {
    // The `is_vacant` trap: "Some offices carry a current term while still flagged is_vacant".
    // Rendering this as "Vacant" hides a sitting officeholder behind an empty card.
    expect(isSeatVacant({ seat_status: 'held', is_vacant: true })).toBe(false);
  });

  it('falls back to the flag when the API sent no seat_status', () => {
    expect(isSeatVacant({ is_vacant: true })).toBe(true);
  });

  it('is not vacant when neither signal is present', () => {
    expect(isSeatVacant({})).toBe(false);
  });
});
