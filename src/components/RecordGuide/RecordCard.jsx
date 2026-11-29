import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchFullRecord } from '../../lib/api';
import { recordOverview, roleWord } from '../../lib/recordGuide';
import './recordGuide.css';

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 8h11M9.5 3.5 14 8l-4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The profile's "Record in office" section, set in the same voter-guide style as the full record page:
 * a yellow tab over a boxed sheet with where the record comes from, the record page's "At a glance"
 * summary and counts, committee seats, and a link to the full record.
 * Renders nothing while loading, and nothing at all for an office with nothing on file.
 */
export default function RecordCard({ politicianId, pol }) {
  const [record, setRecord] = useState(null);

  useEffect(() => {
    if (!politicianId) return undefined;
    let live = true;
    setRecord(null);
    fetchFullRecord(politicianId)
      .then((r) => { if (live) setRecord(r); })
      .catch((err) => console.error(`Record in office failed to load for ${politicianId}:`, err));
    return () => { live = false; };
  }, [politicianId]);

  if (!record) return null;
  const o = recordOverview({ pol: pol || {}, record });
  if (!o.show) return null;

  return (
    <section className="rg rg-card" aria-labelledby="rg-card-h">
      <h2 className="rg-tab" id="rg-card-h">Record in office</h2>
      <div className="rg-box">
        {(o.body || o.detail) && (
          <div className="rg-card-runhead">
            <span>{o.body}</span>
            {o.detail && <span>{o.detail}</span>}
          </div>
        )}
        {o.note && (
          <p className="rg-card-note">
            <strong>Note: </strong>
            {o.note}
          </p>
        )}
        {o.sentences.length > 0 && <p className="rg-summary">{o.sentences.join(' ')}</p>}
        {o.stats.length > 0 && (
          <dl className="rg-stats" data-count={o.stats.length}>
            {o.stats.map((s) => (
              <div key={s.label} className="rg-stat">
                <dt>{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {(o.committees.length > 0 || o.leadership.length > 0) && (
          <div className="rg-card-part">
            <h3>Committees</h3>
            <ul className="rg-list">
              {o.leadership.map((role, i) => (
                <li key={`lead-${i}`} className="rg-row rg-row-2">
                  <span className="rg-title">{role.title}{role.chamber ? `, ${role.chamber}` : ''}</span>
                  <span className="rg-status" data-lead="true">Leadership</span>
                </li>
              ))}
              {o.committees.map((c, i) => (
                <li key={c.id || c.committee_id || `${c.committee_name}-${i}`} className="rg-row rg-row-2">
                  <span className="rg-title">
                    {c.url ? (
                      <a href={c.url} target="_blank" rel="noopener noreferrer">{c.committee_name}</a>
                    ) : (
                      c.committee_name
                    )}
                  </span>
                  <span className="rg-status" data-lead={/^member$/i.test(String(c.role || 'member')) ? 'false' : 'true'}>
                    {roleWord(c.role)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {o.hasRecord && (
          <div className="rg-card-foot">
            <Link className="rg-card-link" to={`/politician/${politicianId}/record`}>
              Read the full record <Arrow />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
