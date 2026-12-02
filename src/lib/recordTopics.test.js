import { describe, it, expect } from 'vitest';
import { itemTopics, topicChoices, matchesTopic, topicValue } from './recordTopics';

const HOUSING = { key: 'housing', label: 'Housing', category: 'Economic Policy and Labor' };
const TAXES = { key: 'taxes', label: 'Taxes and Public Spending', category: 'Economic Policy and Labor' };
const GUNS = { key: 'gun-policy', label: 'Gun Policy', category: 'Public Safety and Law Enforcement' };
const OTHER_SAFETY = { key: null, label: 'Public Safety and Law Enforcement', category: 'Public Safety and Law Enforcement' };

describe('itemTopics', () => {
  it('reads the API subjects', () => {
    expect(itemTopics({ subjects: [HOUSING] })).toEqual([
      { category: 'Economic Policy and Labor', key: 'housing', label: 'Housing', value: 'Economic Policy and Labor::housing' },
    ]);
  });
  it('names an "Other" box by its category', () => {
    expect(itemTopics({ subjects: [OTHER_SAFETY] })[0].label).toBe('Other Public Safety');
  });
  it('shows nothing when unclassified (null), ceremonial ([]) or absent', () => {
    expect(itemTopics({ subjects: null })).toEqual([]);
    expect(itemTopics({ subjects: [] })).toEqual([]);
    expect(itemTopics({})).toEqual([]);
  });
});

describe('matchesTopic', () => {
  const tags = itemTopics({ subjects: [HOUSING, OTHER_SAFETY] });
  it('matches everything for "all"', () => {
    expect(matchesTopic([], 'all')).toBe(true);
  });
  it('matches a whole category or one subject', () => {
    expect(matchesTopic(tags, 'Economic Policy and Labor')).toBe(true);
    expect(matchesTopic(tags, topicValue('Economic Policy and Labor', 'housing'))).toBe(true);
    expect(matchesTopic(tags, topicValue('Economic Policy and Labor', 'taxes'))).toBe(false);
    expect(matchesTopic(tags, topicValue('Public Safety and Law Enforcement', null))).toBe(true);
    expect(matchesTopic(tags, 'Public Safety and Law Enforcement::gun-policy')).toBe(false);
  });
});

describe('topicChoices', () => {
  it('groups subjects under categories, most items first, "Other" last, counting an item once', () => {
    const items = [
      itemTopics({ subjects: [HOUSING, TAXES] }),
      itemTopics({ subjects: [TAXES, OTHER_SAFETY] }),
      itemTopics({ subjects: [GUNS, OTHER_SAFETY] }),
    ];
    const choices = topicChoices(items);
    expect(choices.map((c) => [c.label, c.count])).toEqual([['Economic Policy', 2], ['Public Safety', 2]]);
    expect(choices[0].subjects.map((s) => [s.label, s.count])).toEqual([['Taxes and Public Spending', 2], ['Housing', 1]]);
    expect(choices[1].subjects.map((s) => [s.label, s.count])).toEqual([['Gun Policy', 1], ['Other Public Safety', 2]]);
  });
});
