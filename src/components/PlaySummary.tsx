import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { PAST_ARTICLES } from '../data/articles';
import { CANDIDATE_ARTICLES } from '../data/candidates';
import { ROLE_MAP, ROLES } from '../data/roles';
import { computeTopicAggregates } from '../lib/analytics';
import type { GameSubmission, TopicCard } from '../types';

interface PlaySummaryProps {
  submission: GameSubmission;
  allSubmissions: GameSubmission[];
  topics: TopicCard[];
  syncNote: string;
  showingSampleData: boolean;
  onExploreInsights: () => void;
  onExploreCandidates: () => void;
  onStartNextPlayer: () => void;
}

export function PlaySummary({
  submission,
  allSubmissions,
  topics,
  syncNote,
  showingSampleData,
  onExploreInsights,
  onExploreCandidates,
  onStartNextPlayer,
}: PlaySummaryProps) {
  const roleMeta = ROLE_MAP[submission.role];
  const aggregates = computeTopicAggregates(topics, allSubmissions);

  // Topics this player specifically marked as crucial for their role or whole team
  const playerTopIds = Object.entries(submission.votes)
    .filter(([, choice]) => choice === 'my_role' || choice === 'whole_team')
    .sort(([, a], [, b]) => (a === 'my_role' ? -1 : b === 'my_role' ? 1 : 0))
    .map(([id]) => id);

  const comparedRows = aggregates
    .filter((agg) => playerTopIds.includes(agg.topic.id))
    .slice(0, 4);

  const matchingArticles = PAST_ARTICLES.filter((art) =>
    art.topicIds.some((tid) => playerTopIds.includes(tid)),
  ).slice(0, 3);

  const matchingCandidates = playerTopIds
    .flatMap((tid) => CANDIDATE_ARTICLES.filter((c) => c.topicId === tid).slice(0, 1))
    .slice(0, 3);

  const myRoleCount = Object.values(submission.votes).filter((v) => v === 'my_role').length;
  const teamCount = Object.values(submission.votes).filter((v) => v === 'whole_team').length;

  return (
    <section className="play-stage summary-stack" aria-label="Ditt resultat">
      <div className="summary-hero">
        <span
          className="role-chip"
          style={{
            background: roleMeta.tint,
            color: roleMeta.color,
            border: `1px solid ${roleMeta.border}`,
          }}
        >
          <CheckCircle2 size={14} aria-hidden="true" />
          Tack, {roleMeta.label}!
        </span>

        <h2>Dina svar hjälper oss välja nästa Journal Club</h2>
        <p style={{ color: 'var(--ink-secondary)', maxWidth: '58ch' }}>
          Du markerade <strong className="tabular">{myRoleCount}</strong> ämnen som avgörande för din yrkesroll och{' '}
          <strong className="tabular">{teamCount}</strong> ämnen som viktiga för hela operationsteamet.
        </p>

        <div className="summary-sync-note">
          <span>{syncNote}</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
          <button type="button" className="btn btn-primary" onClick={onExploreInsights}>
            <BarChart3 size={17} aria-hidden="true" />
            Se hela rolljämförelsen
          </button>
          <button type="button" className="btn btn-secondary" onClick={onStartNextPlayer}>
            <RefreshCw size={16} aria-hidden="true" />
            Nästa kollega (ny runda)
          </button>
        </div>
      </div>

      {comparedRows.length > 0 && (
        <div className="panel">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
            <h3>Så svarade yrkesrollerna på dina toppval</h3>
            {showingSampleData && (
              <span className="pill pill-pulse">Inkl. exempeldata</span>
            )}
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
            Andel i respektive yrkesgrupp som vill ta upp ämnet på Journal Club (särskilt för egen
            roll eller gemensamt i teamet).
          </p>

          <div className="compare-list">
            {comparedRows.map((row) => (
              <div key={row.topic.id} className="compare-row">
                <div className="compare-row-title">{row.topic.title}</div>
                <div className="mini-role-bars">
                  {ROLES.map((r) => {
                    const pct = row.byRole[r.id].relevancePct;
                    return (
                      <div key={r.id} className="mini-bar-item">
                        <div className="mini-bar-head">
                          <span style={{ color: r.id === submission.role ? r.color : undefined }}>
                            {r.shortLabel}
                            {r.id === submission.role ? ' (du)' : ''}
                          </span>
                          <span className="tabular">{pct !== null ? `${pct}%` : '–'}</span>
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
        </div>
      )}

      {matchingCandidates.length > 0 && (
        <div className="panel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={18} style={{ color: 'var(--role-an)' }} aria-hidden="true" />
              <h3>Föreslagna kandidatartiklar för dina toppval</h3>
            </div>
            <button
              type="button"
              className="inline-link-btn"
              onClick={onExploreCandidates}
            >
              Visa alla {CANDIDATE_ARTICLES.length} kandidater
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginBottom: 14 }}>
            Peer-reviewed artiklar från PubMed som matchar ämnena du nyss prioriterade:
          </p>

          <div style={{ display: 'grid', gap: 10 }}>
            {matchingCandidates.map((cand) => (
              <a
                key={cand.id}
                href={cand.pubmedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="match-row"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div style={{ maxWidth: '52ch' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.93rem' }}>
                    {cand.title}{' '}
                    <span style={{ fontWeight: 500, color: 'var(--ink-muted)' }}>
                      ({cand.journal}, {cand.year})
                    </span>
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                    {cand.swedishSummary}
                  </div>
                </div>
                <span className="article-link">
                  PubMed <ExternalLink size={14} aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      {matchingArticles.length > 0 && (
        <div className="panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <BookOpen size={18} style={{ color: 'var(--role-op)' }} aria-hidden="true" />
            <h3>Redan diskuterat i vår Journal Club</h3>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginBottom: 14 }}>
            Flera av dina prioriterade ämnen har redan belysts i tidigare träffar — perfekt för snabb läsning:
          </p>

          <div style={{ display: 'grid', gap: 10 }}>
            {matchingArticles.map((art) => (
              <a
                key={art.id}
                href={art.url}
                target="_blank"
                rel="noopener noreferrer"
                className="match-row"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div style={{ maxWidth: '52ch' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.93rem' }}>{art.title}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                    {art.swedishTakeaway}
                  </div>
                </div>
                <span className="article-link">
                  Öppna <ExternalLink size={14} aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      <div style={{ textAlign: 'center', paddingTop: 4 }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onExploreInsights}>
          Gå till Insikter & export <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
