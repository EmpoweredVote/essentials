// Which spokes a gesture actually changed. Every write names ONLY these, so a flip
// made here cannot revert one made in another tab or in Compass.
import { describe, it, expect } from 'vitest';
import { orientationItemsForChange } from './compass';

const allTopics = [
  { id: 'id-a', short_title: 'A' },
  { id: 'id-b', short_title: 'B' },
  { id: 'id-c', short_title: 'C' },
];

describe('orientationItemsForChange', () => {
  it('returns only the topics whose value changed', () => {
    const out = orientationItemsForChange({ A: true }, { A: true, B: true }, allTopics);
    expect(out).toEqual([{ topicId: 'id-b', inverted: true }]);
  });

  it('emits an explicit false when a flip is undone', () => {
    // Absence in the map means "the seed decides" — and the seed may say true.
    const out = orientationItemsForChange({ A: true }, {}, allTopics);
    expect(out).toEqual([{ topicId: 'id-a', inverted: false }]);
  });

  it('treats a stored false and an absent key as the same thing', () => {
    // toggleInversion writes a literal false on un-flip rather than deleting.
    expect(orientationItemsForChange({ A: false }, {}, allTopics)).toEqual([]);
    expect(orientationItemsForChange({}, { A: false }, allTopics)).toEqual([]);
  });

  it('returns nothing when the maps agree', () => {
    expect(orientationItemsForChange({ A: true }, { A: true }, allTopics)).toEqual([]);
  });

  it('skips a short_title that is not in allTopics', () => {
    // A retired or non-promoted topic must never go out as topic_id: undefined.
    const out = orientationItemsForChange({}, { 'Retired Topic': true }, allTopics);
    expect(out).toEqual([]);
  });

  it('ignores topics the gesture never touched', () => {
    // A Stance Max on a filtered card must not flatten spokes it could not see.
    const prev = { A: true, C: true };
    const next = { A: true, B: true, C: true };
    expect(orientationItemsForChange(prev, next, allTopics)).toEqual([{ topicId: 'id-b', inverted: true }]);
  });

  it('survives missing arguments', () => {
    expect(orientationItemsForChange(null, null, null)).toEqual([]);
  });
});
