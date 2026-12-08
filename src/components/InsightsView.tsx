import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Download,
  ExternalLink,
  FileJson,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react';
import { getCandidatesForTopic } from '../data/candidates';
import { ROLE_MAP, ROLES } from '../data/roles';
import { SCENARIOS } from '../data/scenarios';
import {
  computeScenarioAggregates,
  computeTopicAggregates,
  countByRole,
  recommendNextTopics,
  type TopicAggregate,
} from '../lib/analytics';
import { exportRawJson, exportSummaryCsv } from '../lib/export';
import type { GameSubmission, RoleId, TopicCard } from '../types';

interface InsightsViewProps {
  topics: TopicCard[];
  realSubmissions: GameSubmission[];
  displayedSubmissions: GameSubmission[];
  includeSampleData: boolean;
  onToggleSampleData: (next: boolean) => void;
  onRefreshRemote: () => void;
  isRefreshing: boolean;
  syncProviderLabel: string;
  onJumpToPlay: () => void;
  onOpenCandidatesForTopic: (topicId: string) => void;
}

type MatrixFilter =
  | 'all'
  | 'omvardnadsrad'
  | 'bridges'
  | 'gaps'
  | 'role_focus'
  | RoleId;

function originTag(origin: TopicCard['origin']): { label: string; cls: string } {
  if (origin === 'omvardnadsrad') {
    return { label: 'Omvårdnadsråd', cls: 'pill-council' };
  }
  if (origin === 'both_forums') {
    return { label: 'Omvårdnadsråd + APT', cls: 'pill-both' };
  }
  if (origin === 'apt_unit') {
    return { label: 'APT', cls: 'pill-pulse' };
  }
  if (origin === 'past_jc') {
    return { label: 'Tidigare i JC', cls: 'pill-past' };
  }
  return { label: 'Framtidsspår', cls: 'pill-frontier' };
}

function categoryLabel(agg: TopicAggregate): { label: string; cls: string } {
  if (agg.category === 'gap_priority') {
    return { label: 'Hög efterfrågan · Ej i JC än', cls: 'pill-pulse' };
  }
  if (agg.category === 'bridge') {
    return { label: 'Gemensam teambro', cls: 'pill-past' };
  }
  if (agg.category === 'role_focus' && agg.topRole) {
    return {
      label: `Starkt fokus: ${ROLE_MAP[agg.topRole].shortLabel}`,
      cls: 'pill-frontier',
    };
  }
  return { label: 'Bred relevans', cls: 'pill-neutral' };
}

export function InsightsView({
  topics,
  realSubmissions,
  displayedSubmissions,
  includeSampleData,
  onToggleSampleData,
  onRefreshRemote,
  isRefreshing,
  syncProviderLabel,
  onJumpToPlay,
  onOpenCandidatesForTopic,
}: InsightsViewProps) {
  const [filter, setFilter] = useState<MatrixFilter>('all');

  const roleCounts = useMemo(
    () => countByRole(displayedSubmissions),
    [displayedSubmissions],
  );

  const aggregates = useMemo(
    () => computeTopicAggregates(topics, displayedSubmissions),
    [topics, displayedSubmissions],
  );

  const top3 = useMemo(() => recommendNextTopics(aggregates), [aggregates]);

  const scenarioAggs = useMemo(
    () => computeScenarioAggregates(SCENARIOS, displayedSubmissions),
    [displayedSubmissions],
  );

  const sortedRows = useMemo(() => {
    const filtered = aggregates.filter((agg) => {
      if (filter === 'all') return true;
      if (filter === 'omvardnadsrad') {
        return (
          agg.topic.origin === 'omvardnadsrad' ||
          agg.topic.origin === 'both_forums'
        );
      }
      if (filter === 'bridges') return agg.minRoleRelevancePct >= 65;
      if (filter === 'gaps') return !agg.hasPastArticle;
      if (filter === 'role_focus') return agg.spreadPct >= 25;
      return (agg.byRole[filter].relevancePct ?? 0) >= 60;
    });

    return [...filtered].sort((a, b) => {
      if (filter === 'op_ssk' || filter === 'an_ssk' || filter === 'usk') {
        const diff =
          (b.byRole[filter].relevancePct ?? -1) -
          (a.byRole[filter].relevancePct ?? -1);
        if (diff !== 0) return diff;
        return (
          (b.byRole[filter].directRolePct ?? -1) -
          (a.byRole[filter].directRolePct ?? -1)
        );
      }
      if (filter === 'role_focus') {
        return b.spreadPct - a.spreadPct;
      }
      if (filter === 'bridges') {
        return b.minRoleRelevancePct - a.minRoleRelevancePct;
      }
      return b.balancedRelevancePct - a.balancedRelevancePct;
    });
  }, [aggregates, filter]);

  const hasData = displayedSubmissions.length > 0;

  return (
    <section aria-label="Insikter per yrkesroll">
      <div className="page-header">
        <div>
          <h1>Relevans per yrkesroll</h1>
          <p>
            Jämför vilka ämnen som är viktigast för operationssjuksköterskor,
            anestesisjuksköterskor och undersköterskor — likvärdigt viktat per
            yrkesgrupp.
          </p>
        </div>

        <div className="toolbar-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRefreshRemote}
            disabled={isRefreshing}
          >
            <RefreshCw size={15} aria-hidden="true" />
            {syncProviderLabel}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => exportSummaryCsv(topics, displayedSubmissions)}
            disabled={!hasData}
          >
            <Download size={15} aria-hidden="true" />
            Exportera CSV
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => exportRawJson(displayedSubmissions)}
            disabled={!hasData}
          >
            <FileJson size={15} aria-hidden="true" />
            JSON
          </button>
        </div>
      </div>

      {includeSampleData && (
        <div className="sample-banner" role="status">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <AlertCircle size={17} aria-hidden="true" />
            <span>
              <strong>Exempeldata visas</strong> (9 simulerade svar, 3 per roll
              {realSubmissions.length > 0
                ? ` + ${realSubmissions.length} riktiga svar`
                : ''}
              ) så att du ser hur rollmatrisen fungerar innan laget röstat.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onToggleSampleData(false)}
          >
            Visa endast riktiga svar ({realSubmissions.length})
          </button>
        </div>
      )}

      {!includeSampleData && realSubmissions.length === 0 && (
        <div className="panel" style={{ textAlign: 'center', padding: '42px 24px', marginBottom: 22 }}>
          <h2 style={{ fontSize: '1.3rem', marginBottom: 8 }}>
            Inga riktiga svar insamlade ännu
          </h2>
          <p style={{ color: 'var(--ink-secondary)', maxWidth: '48ch', margin: '0 auto 18px' }}>
            Spela en runda själv eller dela länken med kollegorna — alla svar synkas automatiskt
            hit. Du kan också slå på exempeldata för att förhandsgranska rapporten.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={onJumpToPlay}>
              Spela första rundan
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onToggleSampleData(true)}
            >
              Visa exempeldata
            </button>
          </div>
        </div>
      )}

      {!includeSampleData && realSubmissions.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onToggleSampleData(true)}
          >
            Jämför med exempeldata
          </button>
        </div>
      )}

      {hasData && (
        <>
          <div className="role-tally-strip">
            {ROLES.map((r) => (
              <div key={r.id} className="tally-item">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 2 }}>
                    <span className="role-dot" style={{ background: r.color }} />
                    <span className="tally-label">{r.label}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    {roleCounts[r.id] === 1 ? '1 inlämnat svar' : `${roleCounts[r.id]} inlämnade svar`}
                  </div>
                </div>
                <span className="tally-value tabular" style={{ color: r.color }}>
                  {roleCounts[r.id]}
                </span>
              </div>
            ))}
          </div>

          {/* Top 3 recommendations */}
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} style={{ color: 'var(--role-op)' }} aria-hidden="true" />
            <h2 style={{ fontSize: '1.25rem' }}>Starkaste förslagen till nästa Journal Club</h2>
          </div>

          <div className="rec-grid">
            {top3.map((agg, idx) => {
              const topicCandidates = getCandidatesForTopic(agg.topic.id);
              const leadCandidate = topicCandidates[0];
              return (
                <article key={agg.topic.id} className="rec-item">
                  <div>
                    <div className="rec-rank tabular">
                      <span>Förslag {idx + 1}</span>
                      <span>·</span>
                      <span>{agg.balancedRelevancePct}% snittrelevans</span>
                    </div>
                    <h3>{agg.topic.title}</h3>
                    <p className="rec-rationale" style={{ marginTop: 6 }}>
                      {agg.hasPastArticle
                        ? 'Fortsatt hög efterfrågan — bygg vidare på tidigare diskuterad evidens.'
                        : 'Hög relevans över flera yrkesroller och ännu obelyst i vår Journal Club.'}
                    </p>
                  </div>

                  <div style={{ display: 'grid', gap: 10 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {ROLES.map((r) => (
                        <span
                          key={r.id}
                          className="role-chip tabular"
                          style={{
                            background: r.tint,
                            color: r.color,
                          }}
                        >
                          {r.shortLabel}:{' '}
                          {agg.byRole[r.id].relevancePct !== null
                            ? `${agg.byRole[r.id].relevancePct}%`
                            : '–'}
                        </span>
                      ))}
                    </div>

                    {leadCandidate && (
                      <div className="rec-candidate">
                        <a
                          href={leadCandidate.pubmedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rec-candidate-link"
                        >
                          {leadCandidate.title} ({leadCandidate.year}){' '}
                          <ExternalLink
                            size={12}
                            style={{ verticalAlign: '-1px' }}
                            aria-hidden="true"
                          />
                        </a>
                        <div>
                          <button
                            type="button"
                            className="inline-link-btn"
                            onClick={() => onOpenCandidatesForTopic(agg.topic.id)}
                          >
                            Visa alla {topicCandidates.length} kandidatartiklar
                            <ArrowRight size={13} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Role Relevance Matrix */}
          <div className="matrix-controls">
            <h2 style={{ fontSize: '1.25rem' }}>Yrkesmatris — alla {topics.length} ämnen</h2>

            <div className="filter-pills" role="group" aria-label="Filtrera matris">
              {(
                [
                  ['all', 'Alla'],
                  ['omvardnadsrad', 'Omvårdnadsråd / SBAR'],
                  ['bridges', 'Gemensamma broar'],
                  ['gaps', 'Ej diskuterat i JC'],
                  ['role_focus', 'Störst skillnad mellan roller'],
                  ['op_ssk', 'Topp Op-ssk'],
                  ['an_ssk', 'Topp An-ssk'],
                  ['usk', 'Topp USK'],
                ] as Array<[MatrixFilter, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-pill ${filter === key ? 'is-active' : ''}`}
                  onClick={() => setFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="matrix-wrap">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>Ämne & status</th>
                  <th>Op-ssk</th>
                  <th>An-ssk</th>
                  <th>USK</th>
                  <th>Balanserat snitt</th>
                </tr>
              </thead>
              <tbody>
                {sortedRows.map((agg) => {
                  const badge = categoryLabel(agg);
                  const origin = originTag(agg.topic.origin);
                  const candCount = getCandidatesForTopic(agg.topic.id).length;
                  return (
                    <tr key={agg.topic.id}>
                      <td>
                        <div className="matrix-topic-title">{agg.topic.title}</div>
                        <div className="matrix-topic-meta">
                          <span className={`pill ${origin.cls}`}>{origin.label}</span>
                          <span className={`pill ${badge.cls}`}>{badge.label}</span>
                          {candCount > 0 && (
                            <button
                              type="button"
                              className="inline-link-btn tabular"
                              onClick={() => onOpenCandidatesForTopic(agg.topic.id)}
                            >
                              {candCount} kandidatartiklar
                              <ArrowRight size={12} aria-hidden="true" />
                            </button>
                          )}
                          {agg.hasPastArticle && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: '0.77rem',
                                color: 'var(--ink-muted)',
                              }}
                            >
                              <BookOpen size={13} aria-hidden="true" />
                              {agg.topic.relatedArticleIds.length} tidig. artikel
                            </span>
                          )}
                        </div>
                      </td>

                      {ROLES.map((r) => {
                        const stat = agg.byRole[r.id];
                        return (
                          <td key={r.id} className="heat-cell">
                            <div className="heat-meter">
                              <span className="heat-pct tabular" style={{ color: r.color }}>
                                {stat.relevancePct !== null ? `${stat.relevancePct}%` : '–'}
                              </span>
                              <div className="bar-track" style={{ flex: 1 }}>
                                <div
                                  className="bar-fill"
                                  style={{
                                    background: r.color,
                                    transform: `scaleX(${(stat.relevancePct ?? 0) / 100})`,
                                  }}
                                />
                              </div>
                            </div>
                            <div className="heat-sub tabular">
                              {stat.total > 0
                                ? `${stat.myRole} egen roll · ${stat.wholeTeam} gemensamt`
                                : 'Inga svar'}
                            </div>
                          </td>
                        );
                      })}

                      <td className="tabular" style={{ fontWeight: 700, fontSize: '0.98rem' }}>
                        {agg.balancedRelevancePct}%
                        <div className="heat-sub">Spridning: {agg.spreadPct} %-enh</div>
                      </td>
                    </tr>
                  );
                })}
                {sortedRows.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: 28 }}>
                      Inga ämnen matchar det valda filtret just nu.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Scenario Angle Breakdown */}
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} style={{ color: 'var(--role-an)' }} aria-hidden="true" />
            <h2 style={{ fontSize: '1.25rem' }}>Vilken forskningsvinkel vill varje roll ha?</h2>
          </div>

          <div className="scenario-insights-grid">
            {scenarioAggs.map((sc) => (
              <article key={sc.scenario.id} className="scenario-insight-block">
                <h3>{sc.scenario.title}</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                  {sc.scenario.question}
                </p>

                <div className="scenario-insight-rows">
                  {sc.options.map((opt) => (
                    <div key={opt.id} className="scenario-insight-opt">
                      <div className="scenario-opt-top">
                        <span className="scenario-opt-name">{opt.label}</span>
                        <span className="pill pill-neutral tabular">
                          {opt.totalCount} val
                        </span>
                      </div>
                      <div className="mini-role-bars">
                        {ROLES.map((r) => {
                          const pct = opt.pctByRole[r.id];
                          return (
                            <div key={r.id} className="mini-bar-item">
                              <div className="mini-bar-head">
                                <span>{r.shortLabel}</span>
                                <span className="tabular">
                                  {pct !== null ? `${pct}% (${opt.byRole[r.id]})` : '–'}
                                </span>
                              </div>
                              <div className="bar-track">
                                <div
                                  className="bar-fill"
                                  style={{
                                    background: r.color,
                                    transform: `scaleX(${(pct ?? 0) / 100})`,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
