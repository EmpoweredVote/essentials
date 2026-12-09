import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { track } from '@empoweredvote/analytics';
import { StanceAccordion } from '@empoweredvote/ev-ui';
import { API_ORIGIN } from '../lib/apiOrigin';

const OTHER_CATEGORY = 'Other Issues';

// Each category gets a descriptive stroke icon (24×24, lucide-style) and its
// own color, so groups are told apart at a glance. Matched by a word in the
// category title rather than the exact title so a renamed category keeps its
// look; anything unmatched falls back to the neutral list icon.
// `light` / `dark` are the icon colors for each theme.
const CATEGORY_STYLES = [
  {
    key: 'econom', light: '#ca8a04', dark: '#facc15', // banknote
    icon: (
      <>
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M6 12h.01M18 12h.01" />
      </>
    ),
  },
  {
    key: 'education', light: '#f97316', dark: '#fb923c', // graduation cap
    icon: (
      <>
        <path d="M22 10 12 5 2 10l10 5 10-5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
        <path d="M22 10v6" />
      </>
    ),
  },
  {
    // Teal, not purple. This color is also the politician's answer dot
    // (polDotColor, below), and the reader's own dot is purple (#7C6B9E, ev-ui
    // StanceAccordion's USER_DOT) — two purple dots in one row left no way to
    // tell whose answer was whose.
    //
    // Teal is the open slot between Environment (142 deg) and Health (192 deg):
    // 85 deg from the reader's purple, and the nearest other category is Health
    // cyan at 15 deg, which reads clearly bluer than this. Sky blue was the
    // other candidate and is NOT free — it lands 7 deg from Health.
    // Contrast 5.23:1 on the light header, 9.29:1 on the dark card.
    key: 'civil rights', light: '#0F766E', dark: '#2DD4BF', // people
    icon: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
  },
  {
    key: 'governance', light: '#18181b', dark: '#f5f5f4', // ballot box
    icon: (
      <>
        <path d="m9 12 2 2 4-4" />
        <path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z" />
        <path d="M22 19H2" />
      </>
    ),
  },
  {
    key: 'judicial', light: '#78350f', dark: '#a47148', // gavel
    icon: (
      <>
        <path d="m14.5 12.5-8 8a2.12 2.12 0 1 1-3-3l8-8" />
        <path d="m16 16 6-6" />
        <path d="m8 8 6-6" />
        <path d="m9 7 8 8" />
        <path d="m21 11-8-8" />
      </>
    ),
  },
  {
    key: 'public safety', light: '#dc2626', dark: '#f87171', // police siren
    icon: (
      <>
        <path d="M7 18v-6a5 5 0 1 1 10 0v6" />
        <path d="M5 21a1 1 0 0 1-1-1v-1a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1z" />
        <path d="M21 12h1M2 12h1M12 2v1M18.5 4.5 18 5M4.93 4.93l.71.71" />
        <path d="M12 12v6" />
      </>
    ),
  },
  {
    key: 'health', light: '#0891b2', dark: '#22d3ee', // stethoscope
    icon: (
      <>
        <path d="M11 2v2M5 2v2" />
        <path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1" />
        <path d="M8 15a6 6 0 0 0 12 0v-3" />
        <circle cx="20" cy="10" r="2" />
      </>
    ),
  },
  {
    key: 'foreign', light: '#2563eb', dark: '#60a5fa', // globe
    icon: (
      <>
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </>
    ),
  },
  {
    key: 'environment', light: '#16a34a', dark: '#4ade80', // leaf
    icon: (
      <>
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      </>
    ),
  },
  {
    key: 'technology', light: '#71717a', dark: '#a1a1aa', // chip
    icon: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <rect x="9" y="9" width="6" height="6" />
        <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
      </>
    ),
  },
];

const FALLBACK_STYLE = {
  light: '#6b7280', dark: '#a1a1aa', // list
  icon: (
    <>
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </>
  ),
};

function categoryStyle(title) {
  const lower = title.toLowerCase();
  return CATEGORY_STYLES.find((s) => lower.includes(s.key)) || FALLBACK_STYLE;
}

/**
 * Bucket topics by their primary (first-listed) category, largest group first,
 * ties broken alphabetically so the order is stable across renders. A topic
 * belongs to exactly one group, so the totals in the headers add up to the
 * number of topics the politician has answered.
 *
 * Exported for unit tests — this file has no jsdom render, matching the
 * SectionBanner.test.js pattern.
 */
export function groupTopicsByCategory(topics) {
  const byTitle = new Map();
  for (const topic of topics || []) {
    const title = topic.categories?.[0]?.title || OTHER_CATEGORY;
    if (!byTitle.has(title)) byTitle.set(title, []);
    byTitle.get(title).push(topic);
  }
  return [...byTitle.entries()]
    .map(([title, groupTopics]) => ({ title, topics: groupTopics }))
    .sort((a, b) => b.topics.length - a.topics.length || a.title.localeCompare(b.title));
}

/**
 * CompassCard passes API_ORIGIN to StanceAccordion. Fall back to the same
 * value here so the hoisted quote fetch and the accordion's fetch always
 * address the same host (and, in local dev, the /api proxy).
 */
export function quotesApiUrl(apiUrl) {
  return apiUrl || API_ORIGIN;
}

// Quote lists by request URL, kept as promises so a request already in flight is shared.
// CompassCard starts the read at the same time as the politician's answers; this panel
// mounts only after the answers arrive, and picks up the same request instead of starting
// a second one after it. Bounded so a long session does not hold every list it has seen.
const quotesCache = new Map();
const QUOTES_CACHE_MAX = 20;

/**
 * The politician's full quote list ([] on any failure). One request per politician
 * and host; a failed read is not cached, so the next caller tries again.
 */
export function fetchPoliticianQuotes(politicianId, apiUrl) {
  const url = `${quotesApiUrl(apiUrl)}/api/essentials/quotes?politician_id=${politicianId}`;
  if (quotesCache.has(url)) return quotesCache.get(url);
  const request = (async () => {
    try {
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json()).quotes || [];
    } catch {
      quotesCache.delete(url);
      return [];
    }
  })();
  if (quotesCache.size >= QUOTES_CACHE_MAX) quotesCache.delete(quotesCache.keys().next().value);
  quotesCache.set(url, request);
  return request;
}

/**
 * The title of the group holding `topicId`, or null. Ids are compared as
 * strings because the deep link carries them as text.
 */
export function groupTitleForTopic(groups, topicId) {
  if (!topicId) return null;
  const group = groups.find((g) => g.topics.some((t) => String(t.id) === String(topicId)));
  return group ? group.title : null;
}

/**
 * The picks ({ [groupTitle]: { id, n, spent } }) whose topic is still in their
 * group. A lens change can narrow a group's topics while the group itself
 * survives; a pick left pointing at a topic the group no longer renders would
 * have StanceAccordion fetch context for a row that never appears. Returns the
 * same object when nothing was dropped, so it is safe as a state updater.
 */
export function reconcilePicks(picks, groups) {
  let dropped = false;
  const next = {};
  for (const [title, pick] of Object.entries(picks)) {
    const group = groups.find((g) => g.title === title);
    if (group && group.topics.some((t) => String(t.id) === String(pick.id))) next[title] = pick;
    else dropped = true;
  }
  return dropped ? next : picks;
}

/**
 * The initialExpandedTopicId a group's StanceAccordion gets. A pick passes its
 * topic for one commit only: StanceAccordion's auto-open effect is keyed on
 * [initialExpandedTopicId, topics.length] and toggles, so an id left in place
 * re-fires whenever the group's topic count changes (research states arriving,
 * a lens change) and collapses the topic the reader is reading. Once the
 * accordion has opened it, the pick is marked `spent` and the id is withdrawn.
 * A deep-linked topic is handled the same way: `deepLinkSpent` once its group's
 * accordion has opened it.
 */
export function accordionTopicIdFor(pick, { isDeepLinkGroup, initialExpandedTopicId, deepLinkSpent = false }) {
  if (pick) return pick.spent ? undefined : pick.id;
  return isDeepLinkGroup && !deepLinkSpent ? initialExpandedTopicId : undefined;
}

/**
 * The group's topics with the picked one first. StanceAccordion pins its
 * initialExpandedTopicId to the top itself, but only while that id is set; the
 * pick's id is withdrawn after one commit, so the order is held here instead and
 * the opened topic does not jump back down the list.
 */
export function pickedFirst(topics, pick) {
  if (!pick) return topics;
  const i = topics.findIndex((t) => String(t.id) === String(pick.id));
  if (i <= 0) return topics;
  return [topics[i], ...topics.slice(0, i), ...topics.slice(i + 1)];
}

/** DOM id of a group's panel (the target of its header's aria-controls). */
function panelIdFor(title) {
  return `stance-group-${title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`;
}

/**
 * Which group should be open before the reader touches anything: the
 * deep-linked one when there is one, otherwise the largest. Never nothing —
 * ten collapsed headers is not a stance breakdown — unless the caller opts
 * into `collapsedByDefault`, where only a deep link opens a group (the guest
 * CompassCard layout, whose intro sits centred beside the closed headers).
 */
export function initialOpenTitle(groups, initialExpandedTopicId, { collapsedByDefault = false } = {}) {
  if (!groups.length) return null;
  const deepLinked = groupTitleForTopic(groups, initialExpandedTopicId);
  if (collapsedByDefault) return deepLinked;
  return deepLinked || groups[0].title;
}

function CategoryIcon({ title, darkMode }) {
  const style = categoryStyle(title);
  const color = darkMode ? style.dark : style.light;
  return (
    <span
      style={{
        flexShrink: 0,
        width: 36,
        height: 36,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color,
        // 8-digit hex: the category color at ~12% (light) / ~18% (dark) opacity
        backgroundColor: `${color}${darkMode ? '2e' : '1f'}`,
      }}
    >
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {style.icon}
      </svg>
    </span>
  );
}

/**
 * Groups a politician's stances into collapsible issue categories. Each topic
 * lands under its primary (first-listed) category so it appears exactly once;
 * groups are ordered largest first. Opening a group reveals the usual
 * StanceAccordion for just that group's questions and answers.
 *
 * The group holding initialExpandedTopicId (a deep-linked topic) starts open.
 */
export default function CategorizedStances({
  topics,
  polAnswers,
  userAnswerMap,
  politicianId,
  allTopics,
  darkMode,
  apiUrl,
  verdictsByQuote,
  initialExpandedTopicId,
  focusTopic,
  onPickedTopicsChange,
  onOpenChange,
  collapsedByDefault = false,
  politicianName,
  researchStates,
}) {
  const groups = useMemo(() => groupTopicsByCategory(topics), [topics]);

  // The group that owns the deep-linked topic, if any. Recomputed rather than
  // captured once, because `initialExpandedTopicId` is set in
  // CompassContext.loadCompassData behind several awaits and can arrive after
  // this component has already mounted with its topics.
  const deepLinkTitle = useMemo(
    () => groupTitleForTopic(groups, initialExpandedTopicId),
    [groups, initialExpandedTopicId]
  );

  // One group is always open. Collapsing all ten leaves the reader — and a
  // signed-out visitor in particular — looking at a column of empty headers,
  // where the previous accordion showed four positions straight away.
  const initialTitle = initialOpenTitle(groups, initialExpandedTopicId, { collapsedByDefault });
  const [openTitles, setOpenTitles] = useState(() => new Set(initialTitle ? [initialTitle] : []));

  // Refs take their value on the first render only, which is what we want:
  // they record what this component opened by itself, so a late deep link can
  // replace that choice without overriding the reader's.
  const autoSeeded = useRef(deepLinkTitle ? null : initialTitle);
  const honouredDeepLink = useRef(deepLinkTitle);
  const userToggled = useRef(false);

  // `groups` can be empty on the first render while the topics load.
  useEffect(() => {
    if (collapsedByDefault || autoSeeded.current || userToggled.current || deepLinkTitle || !groups.length) return;
    autoSeeded.current = groups[0].title;
    setOpenTitles((prev) => (prev.size ? prev : new Set([groups[0].title])));
  }, [groups, deepLinkTitle, collapsedByDefault]);

  // Open the deep-linked group once the id resolves, and drop the group we had
  // opened only as a fallback — unless the reader has already chosen for
  // themselves, in which case nothing of theirs is closed.
  useEffect(() => {
    if (!deepLinkTitle || honouredDeepLink.current === deepLinkTitle) return;
    honouredDeepLink.current = deepLinkTitle;
    setOpenTitles((prev) => {
      const next = new Set(prev);
      if (!userToggled.current && autoSeeded.current && autoSeeded.current !== deepLinkTitle) {
        next.delete(autoSeeded.current);
      }
      next.add(deepLinkTitle);
      return next;
    });
  }, [deepLinkTitle]);

  // A topic picked from outside the panel (a radar label click in CompassCard)
  // toggles: a pick opens its group, counted as the reader's own choice, and
  // brings it into view; picking the same topic again while its group is still
  // open closes the group. Another topic in the same open group is shown rather
  // than closing the group under it. Runs on every pick (`focusTopic.n`),
  // unlike the one-shot deep link above.
  //
  // StanceAccordion does not report which row is expanded, so "the same topic"
  // means the last pick in that group, not the row on screen: if the reader has
  // collapsed the picked topic by hand, picking it again closes the group, and a
  // further pick re-opens both. A pick whose topic has left its group (a lens
  // change) is dropped, so picking it again after that opens it afresh.
  const focusTitle = useMemo(
    () => groupTitleForTopic(groups, focusTopic?.id),
    [groups, focusTopic?.id]
  );
  const rootRef = useRef(null);
  // The last pick in each group ({ id, n, spent }), kept per group so a pick
  // elsewhere does not collapse the question an earlier pick expanded. The refs
  // mirror the latest state for the pick effect, which must not re-run when
  // either changes. `picks` is read through reconcilePicks so a pick whose topic
  // a lens change removed from its group is never rendered, even for the one
  // render before the prune below lands.
  const [rawPicks, setPicks] = useState({});
  const picks = useMemo(() => reconcilePicks(rawPicks, groups), [rawPicks, groups]);
  const picksNow = useRef(picks);
  picksNow.current = picks;
  useEffect(() => {
    setPicks((prev) => reconcilePicks(prev, groups));
  }, [groups]);
  // Withdraw each new pick's id once its accordion has opened the topic. Effects
  // run child-first, so by the time this runs the remounted StanceAccordion
  // (keyed by the pick count) has already called handleToggle for it. See
  // accordionTopicIdFor for why the id must not stay set.
  // The deep-linked topic, the same way: once its group has rendered open with
  // the id (and no pick of its own overriding it), the accordion has opened the
  // topic, so the id is withdrawn. Keyed by the id, so a new deep link is honoured.
  const [spentDeepLink, setSpentDeepLink] = useState(null);
  useEffect(() => {
    if (!deepLinkTitle || picks[deepLinkTitle] || !openTitles.has(deepLinkTitle)) return;
    const id = String(initialExpandedTopicId);
    if (spentDeepLink !== id) setSpentDeepLink(id);
  }, [deepLinkTitle, picks, openTitles, initialExpandedTopicId, spentDeepLink]);
  useEffect(() => {
    if (!Object.values(rawPicks).some((p) => !p.spent)) return;
    setPicks((prev) => Object.fromEntries(
      Object.entries(prev).map(([title, p]) => [title, p.spent ? p : { ...p, spent: true }])
    ));
  }, [rawPicks]);
  const openTitlesNow = useRef(openTitles);
  openTitlesNow.current = openTitles;
  useEffect(() => {
    if (!focusTitle) return undefined;
    userToggled.current = true;
    if (picksNow.current[focusTitle]?.id === focusTopic.id && openTitlesNow.current.has(focusTitle)) {
      setPicks((prev) => {
        const next = { ...prev };
        delete next[focusTitle];
        return next;
      });
      setOpenTitles((prev) => {
        const next = new Set(prev);
        next.delete(focusTitle);
        return next;
      });
      return undefined;
    }
    setPicks((prev) => ({ ...prev, [focusTitle]: { id: focusTopic.id, n: focusTopic.n } }));
    setOpenTitles((prev) => (prev.has(focusTitle) ? prev : new Set(prev).add(focusTitle)));
    // After the group renders and the accordion expands the topic.
    const id = setTimeout(() => {
      const panel = rootRef.current?.querySelector(`#${CSS.escape(panelIdFor(focusTitle))}`);
      panel?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
    return () => clearTimeout(id);
  }, [focusTitle, focusTopic?.id, focusTopic?.n]);

  // Lets the parent lay out around the panel (CompassCard top-aligns its intro
  // while any group is open, and centres it when all are closed).
  const anyOpen = openTitles.size > 0;
  // Layout effect: the parent re-lays out before the browser paints the opened
  // group, so there is no frame where the intro sits centred beside it.
  useLayoutEffect(() => { onOpenChange?.(anyOpen); }, [anyOpen, onOpenChange]);

  // Tell the parent which picked topics are showing (picked, and their group
  // still open), so CompassCard can highlight their radar labels.
  useEffect(() => {
    onPickedTopicsChange?.(
      Object.entries(picks).filter(([title]) => openTitles.has(title)).map(([, p]) => p.id)
    );
  }, [picks, openTitles, onPickedTopicsChange]);
  // And clear them when the panel goes away (a lens change can unmount it), so
  // a radar label is not left highlighted for a topic nothing is showing.
  const onPickedNow = useRef(onPickedTopicsChange);
  onPickedNow.current = onPickedTopicsChange;
  useEffect(() => () => onPickedNow.current?.([]), []);

  // One quote fetch for the whole panel. Left to itself each StanceAccordion
  // keeps its own cache ref and re-requests the politician's full quote list
  // the first time a topic is expanded inside its group, so the page paid for
  // it once per group opened. ev-ui 0.14.0 takes the list as a prop; until this
  // resolves it stays undefined, which leaves the accordion's own fetch as the
  // fallback for an expand that beats us to it.
  const [quotes, setQuotes] = useState(undefined);
  useEffect(() => {
    if (!politicianId) return undefined;
    let cancelled = false;
    fetchPoliticianQuotes(politicianId, apiUrl).then((list) => {
      if (!cancelled) setQuotes(list);
    });
    return () => { cancelled = true; };
  }, [politicianId, apiUrl]);

  const toggle = (title) => {
    const opening = !openTitles.has(title);
    userToggled.current = true;
    track('essentials_compass_category_toggled', { category: title, open: opening, context: 'profile' });
    setOpenTitles((prev) => {
      const next = new Set(prev);
      if (opening) next.add(title);
      else next.delete(title);
      return next;
    });
  };

  // Light values are a step darker than gray-500/200: at 11–12px, #6b7280 only
  // just cleared AA, and #e5e7eb borders vanished against the white card.
  const muted = darkMode ? '#9ca3af' : '#4b5563';
  const border = darkMode ? 'rgba(255,255,255,0.08)' : '#d8dde4';

  return (
    <div ref={rootRef} style={{ display: 'flex', flexDirection: 'column', gap: 8, fontFamily: "'Manrope', sans-serif" }}>
      {/* One heading for the panel. Each StanceAccordion prints its own
          "Stance Breakdown" by default, so with every group open the page
          carried one per group — four on a real profile, and four duplicate
          h3s in its outline. */}
      <h3
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: muted,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          margin: '0 0 4px',
        }}
      >
        Stance Breakdown
      </h3>
      {groups.map((group) => {
        const open = openTitles.has(group.title);
        const panelId = panelIdFor(group.title);
        // A group with a pick passes that topic for one commit and is keyed by
        // the pick count: StanceAccordion expands initialExpandedTopicId only
        // when that id changes, so a remount is what re-opens a topic picked a
        // second time.
        const pick = picks[group.title];
        const isDeepLinkGroup = group.title === deepLinkTitle;
        // Held first while its id is withdrawn: the pick, else the deep link.
        const pinned = pick ?? (isDeepLinkGroup ? { id: initialExpandedTopicId } : undefined);
        const { light, dark } = categoryStyle(group.title);
        return (
          <div
            key={group.title}
            style={{
              border: `1px solid ${border}`,
              borderLeft: `4px solid ${darkMode ? dark : light}`,
              borderRadius: 12,
              overflow: 'hidden',
            }}
          >
            {/* aria-controls is dropped while the group is closed: the panel
                it names is rendered only when open, and an aria-controls
                pointing at nothing fails the "ARIA attributes must point to a
                valid element" rule. */}
            <button
              type="button"
              onClick={() => toggle(group.title)}
              aria-expanded={open}
              aria-controls={open ? panelId : undefined}
              className="w-full bg-slate-50 hover:bg-slate-100 dark:bg-transparent dark:hover:bg-white/5 transition-colors"
              style={{
                // No `background` here: it is shorthand for background-color,
                // and an inline declaration would beat the hover: classes above.
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 14px',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                color: 'inherit',
              }}
            >
              <CategoryIcon title={group.title} darkMode={darkMode} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 15, fontWeight: 700 }}>{group.title}</span>
                <span style={{ display: 'block', fontSize: 13, color: muted }}>
                  {group.topics.length} {group.topics.length === 1 ? 'topic' : 'topics'}
                </span>
              </span>
              <svg
                width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={muted}
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                style={{ flexShrink: 0, transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'none' }}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {open && (
              <div id={panelId} style={{ padding: '4px 14px 14px', borderTop: `1px solid ${border}` }}>
                {/* initialExpandedTopicId goes only to the group that holds the
                    topic. Given to every group, each accordion fires a context
                    fetch for an id it does not render and then sits on a
                    spinner that never resolves to a visible row. */}
                <StanceAccordion
                  key={pick ? `pick-${pick.n}` : 'base'}
                  topics={pickedFirst(group.topics, pinned)}
                  polAnswers={polAnswers}
                  userAnswerMap={userAnswerMap}
                  politicianId={politicianId}
                  allTopics={allTopics}
                  darkMode={darkMode}
                  apiUrl={apiUrl}
                  verdictsByQuote={verdictsByQuote}
                  initialExpandedTopicId={accordionTopicIdFor(pick, {
                    isDeepLinkGroup,
                    initialExpandedTopicId,
                    deepLinkSpent: spentDeepLink === String(initialExpandedTopicId),
                  })}
                  polDotColor={darkMode ? dark : light}
                  quotes={quotes}
                  showHeading={false}
                  politicianName={politicianName}
                  researchStates={researchStates}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
