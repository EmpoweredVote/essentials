import { Link } from 'react-router-dom';
import {
  recordPreview,
  recordSource,
  earlierOfficeNote,
  formatDate,
  formatBillNumber,
  voteResultWord,
} from '../../lib/recordGuide';
import { BillNo, Mark, Status } from './parts';
import './recordGuide.css';

function Meta({ parts }) {
  const shown = parts.filter(Boolean);
  if (!shown.length) return null;
  return (
    <div className="rg-meta">
      {shown.map((p, i) => (
        <span key={i}>{p}</span>
      ))}
    </div>
  );
}

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 8h11M9.5 3.5 14 8l-4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The profile's legislative record card, set in the same voter-guide style as the full record page:
 * a yellow tab over a boxed sheet, the newest votes with their ballot marks, the newest bills sponsored,
 * and a link to the full record. Renders nothing when the summary has no bills or votes.
 */
export default function RecordCard({ politicianId, summary, pol }) {
  const bills = (summary && summary.recent_bills) || [];
  const votes = (summary && summary.recent_votes) || [];
  if (!politicianId || (bills.length === 0 && votes.length === 0)) return null;

  const { voted, sponsored } = recordPreview({ bills, votes });
  const name = pol ? (pol.preferred_name || `${pol.first_name || ''} ${pol.last_name || ''}`).trim() : '';
  const source = recordSource({ bills, votes });
  const body = source.body || (pol && pol.chamber_name_formal) || '';
  const note = earlierOfficeNote({
    name,
    districtType: pol && pol.district_type,
    officeTitle: pol && pol.office_title,
    source,
  });

  return (
    <section className="rg rg-card" aria-labelledby="rg-card-h">
      <h2 className="rg-tab" id="rg-card-h">Legislative record</h2>
      <div className="rg-box">
        {(body || source.detail) && (
          <div className="rg-card-runhead">
            <span>{body}</span>
            {source.detail && <span>{source.detail}</span>}
          </div>
        )}
        {note && (
          <p className="rg-card-note">
            <strong>Note: </strong>
            {note}
          </p>
        )}

        {voted.length > 0 && (
          <div className="rg-card-part">
            <h3>Latest votes</h3>
            <ul className="rg-card-list">
              {voted.map((g) => {
                const v = g.latest;
                const result = voteResultWord(v.vote_question, v.result);
                return (
                  <li key={g.key} className="rg-card-row">
                    <Mark position={v.position} />
                    <div>
                      <div className="rg-title">
                        {g.number && <><BillNo number={g.number} />{' '}</>}
                        {g.title}
                      </div>
                      <Meta
                        parts={[
                          v.vote_question && v.vote_question !== g.title ? v.vote_question : null,
                          result && <Status value={result} />,
                          formatDate(v.vote_date),
                        ]}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {sponsored.length > 0 && (
          <div className="rg-card-part">
            <h3>Latest bills sponsored</h3>
            <ul className="rg-card-list">
              {sponsored.map((b) => (
                <li key={b.id || b.number} className="rg-card-row rg-card-bill">
                  <span className="rg-billno">{formatBillNumber(b.number)}</span>
                  <div>
                    <div className="rg-title">{b.title}</div>
                    <Meta
                      parts={[
                        b.is_sponsor ? 'Sponsor' : 'Co-sponsor',
                        b.status_label && <Status value={b.status_label} />,
                        formatDate(b.introduced_at),
                      ]}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="rg-card-foot">
          <Link className="rg-card-link" to={`/politician/${politicianId}/record`}>
            Read the full record <Arrow />
          </Link>
        </div>
      </div>
    </section>
  );
}
