import { useMemo, useState } from 'react';
import { ArrowRight, Download, FileJson, RefreshCw, Users } from 'lucide-react';
import { ROLES } from '../data/roles';
import { SCENARIOS } from '../data/scenarios';
import { DEFAULT_TOPICS } from '../data/topics';
import { SAMPLE_SUBMISSIONS } from '../data/sampleResponses';
import {
  computeScenarioAggregates,
  computeTopicAggregates,
  countByRole,
  MIN_GROUP_SIZE,
  ROLE_LEAD,
} from '../lib/analytics';
import { exportRawJson, exportSummaryCsv } from '../lib/export';
import type { GameSubmission } from '../types';
import { Priorities, RoleComparison } from './TopicReport';
import '../styles/insights.css';

interface InsightsProps {
  responses: GameSubmission[];
  error: boolean;
  refreshing: boolean;
  refresh: () => void;
  onPlay: () => void;
  onArticles: (id: string) => void;
}

function Angles({ data }: { data: GameSubmission[] }) {
  const angles = computeScenarioAggregates(SCENARIOS, data);
  return (
    <section className="panel angles">
      <h2>Kliniska vinklar</h2>
      <p>
        Här ingår både svar från Snabbduellen och val i dialogen som kopplats till en fråga. Det senaste valet
        per fråga räknas. Andelarna bygger på dem som har ett svar på just den frågan.
      </p>
      {angles.map(({ scenario, options, totalResponses }) => (
        <details key={scenario.id}>
          <summary>
            {scenario.title} · {totalResponses} svar
          </summary>
          {totalResponses > 0 ? (
            options.map((option) => (
              <div key={option.id} className="angle">
                <strong>{option.label}</strong>
                <div>
                  {ROLES.map((r) => {
                    const percent = option.pctByRole[r.id];
                    return (
                      <span data-role={r.id} key={r.id}>
                        {r.shortLabel}{' '}
                        <b>{percent === null ? '–' : percent + ' % (' + option.byRole[r.id] + ')'}</b>
                      </span>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <p>Ännu inga svar på den här frågan.</p>
          )}
        </details>
      ))}
    </section>
  );
}

export default function InsightsView({
  responses,
  refreshing,
  refresh,
  error,
  onPlay,
  onArticles,
}: InsightsProps) {
  const [preview, setPreview] = useState(false);
  const data = preview ? SAMPLE_SUBMISSIONS : responses;
  const rows = useMemo(() => computeTopicAggregates(DEFAULT_TOPICS, data), [data]);
  const counts = countByRole(data);
  const smallGroups = ROLES.filter((r) => counts[r.id] < MIN_GROUP_SIZE);
  const localCount = responses.filter((r) => r.source === 'local').length;
  return (
    <section className="report stack enter">
      <div className="row page-title">
        <div>
          <div className="eyebrow">
            <span className="dash" />
            Insikter
          </div>
          <h1>Vad vill teamet läsa om?</h1>
        </div>
        <div className="actions">
          <button className="btn" onClick={refresh} disabled={refreshing || preview}>
            <RefreshCw size={17} aria-hidden />
            {refreshing ? 'Hämtar…' : 'Uppdatera'}
          </button>
          {!preview && !!responses.length && (
            <>
              <button
                className="btn"
                onClick={() => exportSummaryCsv(DEFAULT_TOPICS, responses)}
                aria-label="Exportera sammanställning som CSV"
              >
                <Download size={17} aria-hidden />
                CSV
              </button>
              <button
                className="btn"
                onClick={() => exportRawJson(responses)}
                aria-label="Exportera anonyma svar som JSON"
              >
                <FileJson size={17} aria-hidden />
                JSON
              </button>
            </>
          )}
        </div>
      </div>
      <div className={'row source' + (preview ? ' demo' : '')}>
        <span role="status">
          {preview
            ? 'Exempeldata · 9 simulerade svar. Inga riktiga svar ingår.'
            : refreshing
              ? 'Hämtar gemensamma svar…'
              : error
                ? 'Kunde inte uppdatera. Visar senast tillgängliga svar.'
                : responses.length +
                  (responses.length === 1 ? ' anonymt svar' : ' anonyma svar') +
                  (localCount ? ' · ' + localCount + ' endast i enhetens underlag' : '')}
        </span>
        <button className="text-button" onClick={() => setPreview(!preview)}>
          {preview ? 'Visa riktiga svar (' + responses.length + ')' : 'Visa exempeldata'}
        </button>
      </div>
      {!data.length && !refreshing && (
        <div className="panel empty">
          <Users size={36} aria-hidden />
          <h2>Inga svar att visa ännu</h2>
          <p>
            Efter första rundan kan du se vilka ämnen som fått röster. Prova gärna översikten med exempeldata.
          </p>
          <button className="btn primary" onClick={onPlay}>
            Till Spela <ArrowRight size={18} aria-hidden />
          </button>
        </div>
      )}
      {!!data.length && (
        <>
          <div className="tally">
            {ROLES.map((r) => (
              <div data-role={r.id} key={r.id}>
                <strong>{counts[r.id]}</strong>
                <span>{r.shortLabel}</span>
                <small>{r.label}</small>
              </div>
            ))}
          </div>
          {smallGroups.length > 0 && (
            <p className="caution">
              Få svar från {smallGroups.map((r) => r.shortLabel).join(', ')}. Samla in minst {MIN_GROUP_SIZE}{' '}
              svar per yrkesgrupp innan ni jämför gemensamma och rollspecifika intressen.
            </p>
          )}
          <details className="method">
            <summary>Så räknar vi</summary>
            <p>
              Andelen visar hur många i gruppen som valt ämnet av alla som svarat på det. Ett streck betyder
              att svar saknas. Rollsnittet ger varje grupp med svar samma vikt. Vid lika många röster avgör
              rollsnittet ordningen.
            </p>
            <p>
              För att lyfta ett mönster krävs minst {MIN_GROUP_SIZE} svar om ämnet per grupp. Ett gemensamt
              intresse kräver att minst en tredjedel i varje grupp valt ämnet. Ett särskilt intresse kräver
              minst {ROLE_LEAD} procentenheters försprång framför nästa grupp. Gränserna är stöd för
              planeringen. Tolka små grupper försiktigt.
            </p>
            {!preview && (
              <p>
                Underlaget omfattar upp till 500 av de senaste gemensamma svaren och svar på den här enheten.
                Samma svars-id räknas bara en gång. En person kan ha svarat flera gånger.
              </p>
            )}
          </details>
          <Priorities rows={rows} onArticles={onArticles} />
          <RoleComparison key={String(preview)} rows={rows} onArticles={onArticles} />
          <Angles data={data} />
        </>
      )}
    </section>
  );
}
