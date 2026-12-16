import { useState } from 'react';
import { ArrowRight, BookOpen, ExternalLink, Users, Search } from 'lucide-react';
import { getCandidatesForTopic } from '../data/candidates';
import { points, rankReadings, type ReadingData } from '../lib/readings';
import { ROLE_MAP, ROLES } from '../data/roles';
import { byVotes, planMeetings, type TopicAggregate } from '../lib/analytics';
import type { RoleId } from '../types';
import { RoleBars } from './RoleBars';

const comparison: Record<string, [string, string]> = {
  'fasting-thirst-prep': ['34106289', 'Individuella fastebesked på avdelningen'],
  'positioning-safety': ['42870350', 'Förebyggande insatser i flera vårdfaser'],
  'amputation-gabapentin': ['17065896', 'Vuxna med behandlingsstart efter ingreppet'],
  'perioperative-hypothermia': ['39001782', 'Aktiv värmning hos förskolebarn'],
  'catheter-bladder-safety': ['37437464', 'Hur patienterna upplever blåskontroller'],
  'pediatric-ortho': ['41612559', 'Barnets, förälderns och personalens perspektiv'],
  'workflow-roles': ['28437261', 'Observerad rapport inom anestesi'],
  'psych-safety': ['42788934', 'Intervjuer med operationssjuksköterskor och kirurger'],
  'green-or-materials': ['37058987', 'Mindre engångsset på ett barnsjukhus'],
  'ergonomics-radiation': ['33049927', 'Ergonomiutbildning som komplement'],
  'supervision-rotation': ['40013687', 'Hur nya sjuksköterskor utvecklar sin kompetens'],
  'recovery-oncall': ['35896350', 'Svensk enkät om kort dygnsvila'],
  'geriatric-delirium': ['34663229', 'Svenska 4AT i en bredare patientgrupp'],
};
type ReportProps = {
  data: ReadingData;
  rows: TopicAggregate[];
  onArticles: (id: string, pmid?: string) => void;
};

function Reading({ row, data, onArticles }: Omit<ReportProps, 'rows'> & { row: TopicAggregate }) {
  const studies = rankReadings(row.topic.id, data);
  const best = studies[0];
  if (!best) return null;
  const { study } = best;
  const pair = comparison[row.topic.id];
  const bank = getCandidatesForTopic(row.topic.id);
  const other = bank.find((c) => c.pmid === pair?.[0] && c !== study) ?? studies[1]?.study;
  return (
    <div className="reading">
      <strong>
        <BookOpen size={16} aria-hidden />
        {best.clinicalTotal ? 'Läs först' : 'Preliminär läsning'} · {study.studyType}
      </strong>
      <p>{study.focus ?? row.topic.subtitle}</p>
      <a href={study.pubmedUrl} target="_blank" rel="noopener noreferrer">
        <span lang="en">{study.title}</span> ({study.year}){' '}
        <span>
          PubMed <ExternalLink size={14} aria-hidden />
        </span>
      </a>
      {!best.clinicalTotal && (
        <p className="reading-warning">
          <b>Kliniska svar kan inte visas.</b> Varje alternativ behöver minst tre svar.
          {best.rounds
            ? ' Förslaget bygger på synliga dialogval och redaktionell bedömning.'
            : ' Här visas redaktionens grundförslag.'}
        </p>
      )}
      <details>
        <summary>Varför denna artikel?</summary>
        {best.majority ? (
          <p>
            Majoritet · {best.chosen} av {best.clinicalTotal} kliniska svar. Mer än hälften avgör artikelvalet
            oavsett poäng.
          </p>
        ) : (
          best.clinicalTotal > 0 && <p>Ingen majoritet. Artikeln fick högst poäng efter sammanvägning.</p>
        )}
        <p>
          Kliniska vinklar {points(best.angles)} av {points(best.weights.angles)} · Dialog{' '}
          {points(best.dialogue)} av {points(best.weights.dialogue)} · Redaktionell bedömning{' '}
          {points(best.editorial)} av 15.
        </p>
        <p className="small">Dolda eller saknade svar ger inga poäng. Läs mer under Så räknar vi.</p>
      </details>
      <details>
        <summary>Resultat och diskussionsfråga</summary>
        <p>{study.swedishSummary}</p>
        <p>{study.discussionPrompt}</p>
        {other && (
          <a href={other.pubmedUrl} target="_blank" rel="noopener noreferrer">
            Fördjupning · {other.pmid === pair?.[0] ? pair[1] : (other.focus ?? other.studyType)} (
            {other.year}) <ExternalLink size={14} aria-hidden />
          </a>
        )}
      </details>
      <button className="text-button" onClick={() => onArticles(row.topic.id, study.pmid)}>
        Alla {bank.length} artiklar<span className="sr"> om {row.topic.title}</span>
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

export function Priorities({ rows, data, onArticles }: ReportProps) {
  const { shortlist: top, runoff } = planMeetings(rows);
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
            <p>Det synliga underlaget räcker ännu inte för att visa ett gemensamt intresse.</p>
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
            <p>Ingen tydlig skillnad kan visas med det synliga underlaget.</p>
          )}
        </section>
      </div>
      <div className="section-title">
        <h2>Förslag till terminens två träffar</h2>
        <p>Egen roll och hela teamet väger lika tungt. Flest röster bland de synliga ämnena visas först.</p>
        {top.length === 1 && <p>Vänta med det andra ämnet tills det finns fler svar.</p>}
        {runoff.length > 0 && (
          <p className="caution">
            Delad placering. Håll en separat omröstning bland de markerade ämnena för{' '}
            {top.length === runoff.length ? 'båda platserna' : 'den andra platsen'}. Ge varje deltagare en
            röst per ledig plats. Vid fortsatt lika resultat får gruppen gemensamt bestämma ordningen.
          </p>
        )}
      </div>
      <div className="top-topics">
        {top.map((row) => (
          <article className="card recommendation" key={row.topic.id}>
            <div className="row">
              <strong>
                {row.totalVotes} {row.totalVotes === 1 ? 'röst' : 'röster'}
              </strong>
              {row.balancedScore !== null && <small>Rollsnitt {row.balancedRelevancePct} %</small>}
            </div>
            <h3>
              {runoff.includes(row) && <small>Delad placering · </small>}
              {row.topic.title}
            </h3>
            <Signals row={row} />
            <RoleBars row={row} />
            <Reading data={data} row={row} onArticles={onArticles} />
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

export function RoleComparison({ rows, data, onArticles }: ReportProps) {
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
        {filtered.length} av {rows.length} ämnen. Öppna ett ämne för att se tillgängliga andelar och förslag
        på läsning.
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
            <Reading data={data} row={row} onArticles={onArticles} />
          </div>
        </details>
      ))}
    </section>
  );
}
