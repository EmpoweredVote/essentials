// Subjects on the legislative record. The API tags every bill with `subjects`:
// [{ key, label, category }], where a subject with `key: null` is the category's "Other" box.
// `null` means the bill is not classified yet; `[]` means ceremonial or nothing fits. Both show no tags.
// A tag says what a bill is about, never what the member thinks of it.
import { shortCategory } from './recordGuide';

const SEP = '::';
const OTHER_KEY = '_other';

/** The filter value for a whole category, or for one subject inside it. 'all' means no filter. */
export function topicValue(category, key) {
  return key === undefined ? category : `${category}${SEP}${key === null ? OTHER_KEY : key}`;
}

function parseTopic(value) {
  const i = String(value).indexOf(SEP);
  return i < 0 ? { category: value, key: undefined } : { category: value.slice(0, i), key: value.slice(i + SEP.length) };
}

/** Normalised subjects for one record item: [{ category, key, label, value }]. */
export function itemTopics(item) {
  const subjects = item && Array.isArray(item.subjects) ? item.subjects : [];
  return subjects
    .filter((s) => s && s.category)
    .map((s) => ({
      category: s.category,
      key: s.key || null,
      label: s.key ? s.label : `Other ${shortCategory(s.category)}`,
      value: topicValue(s.category, s.key || null),
    }));
}

/** Whether the item matches the chosen category or subject ('all' matches everything). */
export function matchesTopic(topics, value) {
  if (!value || value === 'all') return true;
  const want = parseTopic(value);
  return (topics || []).some(
    (t) => t.category === want.category && (want.key === undefined || (t.key || OTHER_KEY) === want.key),
  );
}

/**
 * The filter's choices: categories by item count, each with its subjects by item count, "Other" last.
 * `taggedItems` is a list of tag lists, one per item. An item counts once per category and once per subject.
 */
export function topicChoices(taggedItems) {
  const cats = new Map();
  for (const tags of taggedItems) {
    const seenCat = new Set();
    const seenSub = new Set();
    for (const t of tags) {
      if (!cats.has(t.category)) cats.set(t.category, { category: t.category, label: shortCategory(t.category), count: 0, subs: new Map() });
      const c = cats.get(t.category);
      if (!seenCat.has(t.category)) { seenCat.add(t.category); c.count += 1; }
      if (seenSub.has(t.value)) continue;
      seenSub.add(t.value);
      const s = c.subs.get(t.value) || { value: t.value, key: t.key, label: t.label, count: 0 };
      s.count += 1;
      c.subs.set(t.value, s);
    }
  }
  const byCount = (a, b) => b.count - a.count || a.label.localeCompare(b.label);
  return [...cats.values()]
    .map((c) => ({
      category: c.category,
      label: c.label,
      count: c.count,
      subjects: [...c.subs.values()].sort((a, b) => (a.key === null) - (b.key === null) || byCount(a, b)),
    }))
    .sort(byCount);
}
