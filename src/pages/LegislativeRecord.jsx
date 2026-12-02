import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { fetchPolitician, fetchFullRecord } from '../lib/api';
import { Layout } from '../components/Layout';
import LegiScanAttribution from '../components/LegiScanAttribution';
import CouncilRecordAttribution from '../components/CouncilRecordAttribution';
import { councilLayout } from '../lib/councilRecord';
import {
  recordSource,
  earlierOfficeNote,
  legislativeGlance,
  councilGlance,
  groupVotesByBill,
  formatDateRange,
} from '../lib/recordGuide';
import { itemTopics, topicChoices } from '../lib/recordTopics';
import {
  CommitteesSection,
  BillsSection,
  VotesSection,
  CouncilSponsorshipsSection,
  CouncilVotesSection,
} from '../components/RecordGuide/sections';
import { TopicFilterContext, BackArrow } from '../components/RecordGuide/parts';
import '../components/RecordGuide/recordGuide.css';

function displayName(pol) {
  if (!pol) return '';
  return (pol.preferred_name || `${pol.first_name || ''} ${pol.last_name || ''}`).trim();
}

function Glance({ sentences, stats }) {
  if (!sentences.length && !stats.length) return null;
  return (
    <section className="rg-glance" aria-labelledby="rg-glance-h">
      <h2 className="rg-tab" id="rg-glance-h">At a glance</h2>
      <div className="rg-box">
        {sentences.length > 0 && <p className="rg-summary">{sentences.join(' ')}</p>}
        {stats.length > 0 && (
          <dl className="rg-stats" data-count={stats.length}>
            {stats.map((s) => (
              <div key={s.label} className="rg-stat">
                <dt>{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

function Contents({ sections }) {
  if (sections.length < 2) return null;
  return (
    <nav className="rg-contents" aria-label="On this page">
      {sections.map((s) => (
        <a key={s.id} href={`#${s.id}`}>
          <span className="rg-n">{s.n}</span>
          <span>{s.label}</span>
        </a>
      ))}
    </nav>
  );
}

/**
 * "Read by topic": one chip per category, then, once a category is open, one chip per subject in it.
 * `value` is 'all', a category, or one subject (see topicValue in lib/recordTopics).
 */
function TopicFilter({ choices, value, onChange }) {
  if (choices.length === 0) return null;
  const open = choices.find((c) => value === c.category || value.startsWith(`${c.category}::`));
  return (
    <section className="rg-topics" aria-labelledby="rg-topics-h">
      <div className="rg-topics-head">
        <h2 id="rg-topics-h">Read by topic</h2>
        <span className="rg-topics-note">Topics say what a bill is about, not how anyone voted on it.</span>
      </div>
      <ul className="rg-chips">
        {[{ category: 'all', label: 'Everything' }, ...choices].map((c) => (
          <li key={c.category}>
            <button
              type="button"
              className="rg-chip"
              aria-pressed={c.category === 'all' ? value === 'all' : open === c}
              onClick={() => onChange(c.category)}
            >
              {c.label}
              {c.count != null && <span className="rg-count">{c.count}</span>}
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <div className="rg-subjects" role="group" aria-label={`Subjects in ${open.label}`}>
          <ul className="rg-chips">
            <li>
              <button type="button" className="rg-chip rg-chip-sub" aria-pressed={value === open.category} onClick={() => onChange(open.category)}>
                All {open.label}
                <span className="rg-count">{open.count}</span>
              </button>
            </li>
            {open.subjects.map((s) => (
              <li key={s.value}>
                <button type="button" className="rg-chip rg-chip-sub" aria-pressed={value === s.value} onClick={() => onChange(s.value)}>
                  {s.label}
                  <span className="rg-count">{s.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function LegislativeRecordPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [pol, setPol] = useState(null);
  const [committees, setCommittees] = useState([]);
  const [leadership, setLeadership] = useState([]);
  const [bills, setBills] = useState([]);
  const [votes, setVotes] = useState([]);
  const [council, setCouncil] = useState({ total: 0, items: [] });
  const [sponsorships, setSponsorships] = useState({ items: [], failed: false });
  const [topic, setTopic] = useState('all');
  const [loading, setLoading] = useState(true);

  const layout = councilLayout({ loading, total: council.total });
  const name = displayName(pol);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setTopic('all');
    Promise.all([fetchPolitician(id), fetchFullRecord(id)])
      .then(([p, record]) => {
        setPol(p || null);
        setCouncil(record.council);
        setSponsorships(record.sponsorships);
        setCommittees(record.committees);
        setLeadership(record.leadership);
        setBills(record.bills);
        setVotes(record.votes);
      })
      .catch((err) => console.error('Error loading legislative record:', err))
      .finally(() => setLoading(false));
  }, [id]);

  const isCouncil = layout === 'council';

  // A subject tag files the page under that subject and brings the reader back to the topic row.
  const fileUnderTopic = (group) => {
    setTopic(group);
    const row = document.getElementById('rg-topics-h');
    if (row) row.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  const voteGroups = useMemo(() => groupVotesByBill(votes), [votes]);

  // Each item's subjects come straight from the API; one lookup per item object.
  const topicsOf = useMemo(() => {
    const cache = new WeakMap();
    return (item) => {
      if (!item) return [];
      if (!cache.has(item)) cache.set(item, itemTopics(item));
      return cache.get(item);
    };
  }, []);

  const choices = useMemo(() => {
    if (loading) return [];
    const items = isCouncil ? [...council.items, ...sponsorships.items] : [...bills, ...voteGroups];
    return topicChoices(items.map(topicsOf));
  }, [loading, isCouncil, council.items, sponsorships.items, bills, voteGroups, topicsOf]);

  const source = isCouncil ? null : recordSource({ bills, votes });
  const runheadRight = isCouncil
    ? (pol && pol.chamber_name_formal) || 'City council'
    : (source && source.body) || (pol && pol.chamber_name_formal) || '';
  const runheadLeft = isCouncil
    ? formatDateRange(council.items.flatMap((i) => (i.votes || []).map((v) => v.meeting_date)))
    : (source && source.detail) || formatDateRange(votes.map((v) => v.vote_date));
  const note = isCouncil
    ? ''
    : earlierOfficeNote({ name, districtType: pol && pol.district_type, officeTitle: pol && pol.office_title, source });

  const glance = isCouncil
    ? councilGlance({ name, committees, items: council.items, sponsorships: sponsorships.items })
    : legislativeGlance({ name, committees, bills, votes });

  // Sections appear only when they have something to say; their numbers follow what is shown.
  const sections = [];
  if (isCouncil) {
    if (committees.length) sections.push({ id: 'committees', label: 'Committees' });
    sections.push({ id: 'authored', label: 'Authored and co-sponsored' });
    sections.push({ id: 'votes', label: 'Council votes' });
  } else {
    if (committees.length || leadership.length) sections.push({ id: 'committees', label: 'Committees' });
    if (bills.length) sections.push({ id: 'bills', label: 'Bills' });
    if (votes.length) sections.push({ id: 'votes', label: 'Votes' });
  }
  sections.forEach((s, i) => { s.n = i + 1; });
  const num = (sid) => (sections.find((s) => s.id === sid) || {}).n;
  const empty = !loading && sections.length === 0;

  return (
    <Layout>
      <div className="rg">
        <TopicFilterContext.Provider value={fileUnderTopic}>
        <main className="rg-page">
          <button type="button" className="rg-back" onClick={() => navigate(`/politician/${id}`)}>
            <BackArrow /> Back to {name || 'profile'}
          </button>

          {loading ? (
            <div className="rg-loading" role="status" aria-label="Loading the record">
              <span /><span /><span />
            </div>
          ) : (
            <>
              <header className="rg-mast">
                <div className="rg-runhead">
                  <span>{runheadLeft}</span>
                  <span>{runheadRight}</span>
                </div>
                <h1 className="rg-name">{name || 'Legislative record'}</h1>
                <p className="rg-lede">What {name || 'this person'} has voted on and put their name to.</p>
                {note && (
                  <p className="rg-note">
                    <strong>Note: </strong>
                    {note}
                  </p>
                )}
              </header>

              {empty ? (
                <p className="rg-empty">
                  No votes, bills or committee seats are on file for {name || 'this person'} yet.
                </p>
              ) : (
                <>
                  <Glance sentences={glance.sentences} stats={glance.stats} />
                  <Contents sections={sections} />
                  <TopicFilter choices={choices} value={topic} onChange={setTopic} />
                </>
              )}

              {isCouncil ? (
                <>
                  {committees.length > 0 && (
                    <CommitteesSection n={num('committees')} committees={committees} />
                  )}
                  <CouncilSponsorshipsSection
                    n={num('authored')}
                    name={name}
                    items={sponsorships.items}
                    failed={sponsorships.failed}
                    topicsOf={topicsOf}
                    topic={topic}
                  />
                  <CouncilVotesSection n={num('votes')} items={council.items} topicsOf={topicsOf} topic={topic} />
                  <footer className="rg-credit">
                    <CouncilRecordAttribution governmentName={pol && pol.government_name} />
                  </footer>
                </>
              ) : (
                <>
                  {(committees.length > 0 || leadership.length > 0) && (
                    <CommitteesSection n={num('committees')} committees={committees} leadership={leadership} />
                  )}
                  {bills.length > 0 && (
                    <BillsSection n={num('bills')} bills={bills} topicsOf={topicsOf} topic={topic} />
                  )}
                  {votes.length > 0 && (
                    <VotesSection n={num('votes')} name={name} votes={votes} topicsOf={topicsOf} topic={topic} />
                  )}
                  <footer className="rg-credit">
                    <LegiScanAttribution bills={bills} votes={votes} />
                  </footer>
                </>
              )}
            </>
          )}
        </main>
        </TopicFilterContext.Provider>
      </div>
    </Layout>
  );
}

export default LegislativeRecordPage;
