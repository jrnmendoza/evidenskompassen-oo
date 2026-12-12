import { useState } from 'react';
import { ArrowRight, BookOpen, ExternalLink, Users, Search } from 'lucide-react';
import { getCandidatesForTopic } from '../data/candidates';
import { ROLE_MAP, ROLES } from '../data/roles';
import { byVotes, recommendNextTopics, type TopicAggregate } from '../lib/analytics';
import type { RoleId } from '../types';
import { RoleBars } from './RoleBars';

type ReportProps = {
  rows: TopicAggregate[];
  onArticles: (id: string) => void;
};

// Choose within the curated topic only. These subjects have a more specific fit
// than the first record in the catalogue. Never infer a paper from a keyword.
const preferred: Record<string, string> = {
  'positioning-safety': '39884798',
  'safe-surgery-handover': '38214596',
  'pediatric-ortho': '35075716',
  'workflow-roles': '37465651',
  'psych-safety': '36620282',
};

function Reading({ row, onArticles }: Pick<ReportProps, 'onArticles'> & { row: TopicAggregate }) {
  const studies = getCandidatesForTopic(row.topic.id);
  const focus = row.focusRole;
  const related = focus ? studies.filter((c) => c.primaryRoles.includes(focus)) : [];
  const pool = related.length ? related : studies;
  const study = pool.find((c) => c.pmid === preferred[row.topic.id]) ?? pool[0];
  if (!study) return null;
  return (
    <div className="reading">
      <strong>
        <BookOpen size={16} aria-hidden />
        Förslag till läsning
      </strong>
      <a href={study.pubmedUrl} target="_blank" rel="noopener noreferrer">
        <span lang="en">{study.title}</span> ({study.year}){' '}
        <span>
          PubMed <ExternalLink size={14} aria-hidden />
        </span>
      </a>
      <details>
        <summary>Diskussionsfråga</summary>
        <p>{study.discussionPrompt}</p>
      </details>
      <button className="text-button" onClick={() => onArticles(row.topic.id)}>
        Alla {studies.length} artiklar<span className="sr"> om {row.topic.title}</span>
        <ArrowRight size={16} aria-hidden />
      </button>
    </div>
  );
}

function Signals({ row }: { row: TopicAggregate }) {
  return (
    <div className="signals">
      {row.bridge && <span>Gemensamt intresse</span>}
      {row.focusRole && (
        <span data-role={row.focusRole}>
          {ROLE_MAP[row.focusRole].shortLabel} +{row.leadPct} procentenheter
        </span>
      )}
      {!row.hasPastArticle && <small>Nytt i Journal Club</small>}
    </div>
  );
}

export function Priorities({ rows, onArticles }: ReportProps) {
  const top = recommendNextTopics(rows);
  const shared = rows
    .filter((r) => r.bridge)
    .sort((a, b) => b.minRoleRelevancePct! - a.minRoleRelevancePct! || byVotes(a, b))[0];
  const gap = rows.filter((r) => r.focusRole).sort((a, b) => b.leadPct! - a.leadPct! || byVotes(a, b))[0];
  if (!top.length) return <p className="panel">Inga ämnen har fått röster ännu.</p>;
  return (
    <>
      <div className="takeaways">
        <section>
          <h2>
            <Users size={20} aria-hidden />
            Gemensamt för alla tre
          </h2>
          {shared ? (
            <>
              <h3>{shared.topic.title}</h3>
              <p>
                Minst {shared.minRoleRelevancePct} % i varje yrkesgrupp valde ämnet. Låt varje grupp ta med
                ett exempel från sin vardag.
              </p>
              <button className="text-button" onClick={() => onArticles(shared.topic.id)}>
                Se artiklar om ämnet <ArrowRight size={16} aria-hidden />
              </button>
            </>
          ) : (
            <p>Inget ämne når gränsen för gemensamt intresse ännu.</p>
          )}
        </section>
        <section>
          <h2>
            <Search size={20} aria-hidden />
            Frågor som lätt missas
          </h2>
          {gap?.focusRole ? (
            <>
              <h3>{gap.topic.title}</h3>
              <p>
                {ROLE_MAP[gap.focusRole].shortLabel} ligger {gap.leadPct} procentenheter över nästa grupp. Be
                dem beskriva vad de andra kan ha svårt att se.
              </p>
              <button className="text-button" onClick={() => onArticles(gap.topic.id)}>
                Se artiklar om ämnet <ArrowRight size={16} aria-hidden />
              </button>
            </>
          ) : (
            <p>Ingen yrkesgrupp sticker ut tydligt i underlaget ännu.</p>
          )}
        </section>
      </div>
      <div className="section-title">
        <h2>Flest röster inför nästa termin</h2>
        <p>En röst för den egna rollen väger lika mycket som en röst för hela teamet.</p>
      </div>
      <div className="top-topics">
        {top.map((row) => (
          <article className="card recommendation" key={row.topic.id}>
            <div className="row">
              <strong>
                {row.totalVotes} {row.totalVotes === 1 ? 'röst' : 'röster'}
              </strong>
              <small>Rollsnitt {row.balancedRelevancePct} %</small>
            </div>
            <h3>{row.topic.title}</h3>
            <Signals row={row} />
            <RoleBars row={row} />
            <Reading row={row} onArticles={onArticles} />
          </article>
        ))}
      </div>
    </>
  );
}

type Filter = 'all' | 'bridges' | 'focus' | 'gaps' | 'council' | RoleId;
function matrixRows(rows: TopicAggregate[], filter: Filter) {
  switch (filter) {
    case 'all':
      return [...rows].sort(
        (a, b) => (b.balancedRelevancePct ?? -1) - (a.balancedRelevancePct ?? -1) || byVotes(a, b),
      );
    case 'bridges':
      return rows.filter((r) => r.bridge).sort((a, b) => b.minRoleRelevancePct! - a.minRoleRelevancePct!);
    case 'focus':
      return rows.filter((r) => r.focusRole).sort((a, b) => b.leadPct! - a.leadPct!);
    case 'gaps':
      return rows.filter((r) => !r.hasPastArticle).sort(byVotes);
    case 'council':
      return rows.filter((r) => ['omvardnadsrad', 'both_forums'].includes(r.topic.origin)).sort(byVotes);
    default:
      return rows
        .filter((r) => r.byRole[filter].relevancePct)
        .sort((a, b) => b.byRole[filter].relevancePct! - a.byRole[filter].relevancePct! || byVotes(a, b));
  }
}

export function RoleComparison({ rows, onArticles }: ReportProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const filtered = matrixRows(rows, filter);
  return (
    <section className="panel compare">
      <div className="row">
        <h2>Jämför yrkesgrupper</h2>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as Filter)}
          aria-label="Visa och sortera ämnen"
        >
          <option value="all">Alla ämnen efter rollsnitt</option>
          <option value="bridges">Gemensamt för alla tre</option>
          <option value="focus">Särskilt intresse i en roll</option>
          <option value="gaps">Nytt i Journal Club</option>
          <option value="council">Omvårdnadsrådet och SBAR</option>
          {ROLES.map((r) => (
            <option value={r.id} key={r.id}>
              Valda av {r.shortLabel}
            </option>
          ))}
        </select>
      </div>
      <p className="small" role="status">
        {filtered.length} av {rows.length} ämnen. Öppna ett ämne för att se fördelningen mellan egen roll och
        hela teamet.
      </p>
      {filtered.map((row) => (
        <details key={row.topic.id}>
          <summary>
            <span className="compare-title">{row.topic.title}</span>
            <span className="compare-shares">
              {ROLES.map((r) => {
                const percent = row.byRole[r.id].relevancePct;
                return (
                  <span data-role={r.id} key={r.id}>
                    {r.shortLabel} <b>{percent === null ? '–' : percent + ' %'}</b>
                  </span>
                );
              })}
            </span>
            <span className="mean">
              {row.balancedRelevancePct !== null ? row.balancedRelevancePct + ' %' : '–'}
              <small>Rollsnitt</small>
            </span>
          </summary>
          <div className="comparison-body">
            <div>
              <Signals row={row} />
              <p>
                {row.totalVotes} av {row.totalResponses} svar för ämnet
                {row.spreadPct !== null &&
                  ' · ' + row.spreadPct + ' procentenheter mellan högst och lägst andel'}
              </p>
              <RoleBars row={row} detailed />
            </div>
            <Reading row={row} onArticles={onArticles} />
          </div>
        </details>
      ))}
    </section>
  );
}
