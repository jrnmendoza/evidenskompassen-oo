import { useEffect, useMemo, useState } from 'react';
import { BookOpen, ExternalLink, MessageSquare, Sparkles } from 'lucide-react';
import { PAST_ARTICLES } from '../data/articles';
import { CANDIDATE_ARTICLES } from '../data/candidates';
import { PILLAR_LABELS, ROLE_MAP, ROLES } from '../data/roles';
import type { PillarId, RoleId, TopicCard } from '../types';

const ALL_PILLARS: PillarId[] = [
  'team_culture',
  'vulnerable_patients',
  'ergonomics_recovery',
  'green_or',
  'clinical_safety',
  'learning_growth',
];

export type ArchiveMode = 'candidates' | 'past';

interface ArchiveViewProps {
  topics: TopicCard[];
  initialMode?: ArchiveMode;
  initialTopicId?: string;
}

export function ArchiveView({
  topics,
  initialMode = 'candidates',
  initialTopicId = 'all',
}: ArchiveViewProps) {
  const [mode, setMode] = useState<ArchiveMode>(initialMode);
  const [roleFilter, setRoleFilter] = useState<'all' | RoleId>('all');
  const [pillarFilter, setPillarFilter] = useState<'all' | PillarId>('all');
  const [topicFilter, setTopicFilter] = useState<string>(initialTopicId);
  const [swedishOnly, setSwedishOnly] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setTopicFilter(initialTopicId);
  }, [initialTopicId]);

  const topicMap = useMemo(() => {
    const map = new Map<string, TopicCard>();
    for (const t of topics) map.set(t.id, t);
    return map;
  }, [topics]);

  const pillarCounts = useMemo(() => {
    const map: Record<PillarId, number> = {
      team_culture: 0,
      vulnerable_patients: 0,
      ergonomics_recovery: 0,
      green_or: 0,
      clinical_safety: 0,
      learning_growth: 0,
    };
    for (const art of PAST_ARTICLES) {
      map[art.pillar] += 1;
    }
    return map;
  }, []);

  const visiblePastArticles = useMemo(() => {
    return PAST_ARTICLES.filter((art) => {
      if (roleFilter !== 'all' && !art.primaryRoles.includes(roleFilter)) {
        return false;
      }
      if (pillarFilter !== 'all' && art.pillar !== pillarFilter) {
        return false;
      }
      return true;
    });
  }, [roleFilter, pillarFilter]);

  const visibleCandidates = useMemo(() => {
    return CANDIDATE_ARTICLES.filter((cand) => {
      if (topicFilter !== 'all' && cand.topicId !== topicFilter) return false;
      if (roleFilter !== 'all' && !cand.primaryRoles.includes(roleFilter)) return false;
      if (swedishOnly && !cand.isSwedish) return false;
      return true;
    });
  }, [topicFilter, roleFilter, swedishOnly]);

  const swedishCount = useMemo(
    () => CANDIDATE_ARTICLES.filter((c) => c.isSwedish).length,
    [],
  );

  return (
    <section aria-label="Artiklar och kandidatbibliotek">
      <div className="page-header">
        <div>
          <h1>Artikelbank för Journal Club</h1>
          <p>
            Utforska {CANDIDATE_ARTICLES.length} peer-reviewed kandidatartiklar verifierade på
            PubMed för våra 15 ämnen — eller bläddra bland de {PAST_ARTICLES.length} artiklar vi
            redan diskuterat på Operation Ortopedi.
          </p>
        </div>
      </div>

      <div className="segmented-bar" role="tablist" aria-label="Välj artikelvy">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'candidates'}
          className={`segmented-btn ${mode === 'candidates' ? 'is-active' : ''}`}
          onClick={() => setMode('candidates')}
        >
          <Sparkles size={15} aria-hidden="true" />
          Kandidatartiklar
          <span className="nav-count tabular">{CANDIDATE_ARTICLES.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'past'}
          className={`segmented-btn ${mode === 'past' ? 'is-active' : ''}`}
          onClick={() => setMode('past')}
        >
          <BookOpen size={15} aria-hidden="true" />
          Tidigare diskuterade
          <span className="nav-count tabular">{PAST_ARTICLES.length}</span>
        </button>
      </div>

      {mode === 'candidates' ? (
        <>
          <div className="matrix-controls" style={{ alignItems: 'flex-end' }}>
            <div style={{ flex: '1 1 280px', maxWidth: 440 }}>
              <label htmlFor="cand-topic-select" className="field-label">
                Filtrera på ämneskort
              </label>
              <select
                id="cand-topic-select"
                className="select-input"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
              >
                <option value="all">Alla 15 ämnen ({CANDIDATE_ARTICLES.length} artiklar)</option>
                {topics
                  .filter((t) => !t.isCustom)
                  .map((t) => {
                    const cnt = CANDIDATE_ARTICLES.filter((c) => c.topicId === t.id).length;
                    return (
                      <option key={t.id} value={t.id}>
                        {t.title} ({cnt})
                      </option>
                    );
                  })}
              </select>
            </div>

            <div className="filter-pills" role="group" aria-label="Filtrera kandidatartiklar">
              <button
                type="button"
                className={`filter-pill ${roleFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => setRoleFilter('all')}
              >
                Alla roller
              </button>
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`filter-pill ${roleFilter === r.id ? 'is-active' : ''}`}
                  onClick={() => setRoleFilter(r.id)}
                >
                  {r.shortLabel}
                </button>
              ))}
              <button
                type="button"
                className={`filter-pill ${swedishOnly ? 'is-active' : ''}`}
                onClick={() => setSwedishOnly((prev) => !prev)}
              >
                Svenska studier ({swedishCount})
              </button>
            </div>
          </div>

          <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', marginBottom: 12 }} className="tabular">
            Visar {visibleCandidates.length} av {CANDIDATE_ARTICLES.length} peer-reviewed
            kandidatartiklar
          </div>

          <div className="article-list">
            {visibleCandidates.map((cand) => {
              const topic = topicMap.get(cand.topicId);
              return (
                <article key={cand.id} className="article-row">
                  <div className="article-head">
                    <div style={{ maxWidth: '64ch' }}>
                      <h2 className="article-title">{cand.title}</h2>
                      <div className="article-meta" style={{ marginTop: 4 }}>
                        {cand.authors} · <em>{cand.journal}</em> ({cand.year}) · PMID {cand.pmid}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {cand.isSwedish && <span className="pill pill-past">Svensk studie</span>}
                      <span className="pill pill-neutral">{cand.studyType}</span>
                    </div>
                  </div>

                  {topic && (
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--role-op)' }}>
                      Ämne: {topic.title}
                    </div>
                  )}

                  <p className="article-takeaway">{cand.swedishSummary}</p>

                  <div className="article-prompt">
                    <MessageSquare size={15} aria-hidden="true" />
                    <span>
                      <strong>Diskussionsfråga till JC:</strong> {cand.discussionPrompt}
                    </span>
                  </div>

                  <div className="article-foot">
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {cand.primaryRoles.map((rid) => {
                        const rm = ROLE_MAP[rid];
                        return (
                          <span
                            key={rid}
                            className="role-chip"
                            style={{ background: rm.tint, color: rm.color }}
                          >
                            {rm.shortLabel}
                          </span>
                        );
                      })}
                    </div>

                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                      <a
                        href={cand.pubmedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="article-link"
                      >
                        PubMed
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                      {cand.doi && (
                        <a
                          href={`https://doi.org/${cand.doi}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="article-link"
                          style={{ color: 'var(--role-an)' }}
                        >
                          DOI / Tidskrift
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {visibleCandidates.length === 0 && (
              <div className="panel" style={{ textAlign: 'center', padding: 32 }}>
                <p style={{ color: 'var(--ink-secondary)', marginBottom: 12 }}>
                  Inga kandidatartiklar matchar just den här filterkombinationen.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setTopicFilter('all');
                    setRoleFilter('all');
                    setSwedishOnly(false);
                  }}
                >
                  Återställ filter
                </button>
              </div>
            )}
          </div>

          <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 18 }}>
            Bibliografiska data och PMID verifierade via NCBI PubMed. Kontrollera respektive
            tidskrifts licensvillkor och sjukhusets tidskriftsprenumeration (t.ex. Region Skånes
            bibliotek) för fulltext.
          </p>
        </>
      ) : (
        <>
          <div className="coverage-strip" aria-label="Täckning per kunskapsområde">
            {ALL_PILLARS.map((p) => {
              const count = pillarCounts[p];
              const isActive = pillarFilter === p;
              return (
                <button
                  key={p}
                  type="button"
                  className="coverage-cell"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: isActive ? 'var(--ink)' : undefined,
                    background: isActive ? 'var(--surface-subtle)' : undefined,
                  }}
                  onClick={() => setPillarFilter(isActive ? 'all' : p)}
                >
                  <div
                    className="coverage-count tabular"
                    style={{ color: count === 0 ? 'var(--role-usk)' : 'var(--ink)' }}
                  >
                    {count} {count === 1 ? 'artikel' : 'artiklar'}
                  </div>
                  <div className="coverage-name">{PILLAR_LABELS[p]}</div>
                  {count === 0 && (
                    <div
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: 'var(--role-usk)',
                        marginTop: 3,
                      }}
                    >
                      Kunskapslucka i JC
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="matrix-controls">
            <div className="filter-pills" role="group" aria-label="Filtrera på yrkesroll">
              <button
                type="button"
                className={`filter-pill ${roleFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => setRoleFilter('all')}
              >
                Alla roller
              </button>
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`filter-pill ${roleFilter === r.id ? 'is-active' : ''}`}
                  onClick={() => setRoleFilter(r.id)}
                >
                  {r.label}
                </button>
              ))}
            </div>

            {pillarFilter !== 'all' && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setPillarFilter('all')}
              >
                Visa alla kunskapsområden
              </button>
            )}
          </div>

          <div className="article-list">
            {visiblePastArticles.map((art) => (
              <article key={art.id} className="article-row">
                <div className="article-head">
                  <div style={{ maxWidth: '64ch' }}>
                    <h2 className="article-title">{art.title}</h2>
                    <div className="article-meta" style={{ marginTop: 4 }}>
                      {art.authors} · <em>{art.journal}</em> ({art.year})
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="pill pill-past">{art.discussedLabel}</span>
                    <span className="pill pill-neutral">{PILLAR_LABELS[art.pillar]}</span>
                  </div>
                </div>

                <p className="article-takeaway">{art.swedishTakeaway}</p>

                <div className="article-foot">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {art.primaryRoles.map((rid) => {
                      const rm = ROLE_MAP[rid];
                      return (
                        <span
                          key={rid}
                          className="role-chip"
                          style={{ background: rm.tint, color: rm.color }}
                        >
                          {rm.shortLabel}
                        </span>
                      );
                    })}
                  </div>

                  <a
                    href={art.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="article-link"
                  >
                    Läs publik artikel
                    <ExternalLink size={15} aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}

            {visiblePastArticles.length === 0 && (
              <div className="panel" style={{ textAlign: 'center', padding: 32 }}>
                <p style={{ color: 'var(--ink-secondary)', marginBottom: 12 }}>
                  Det finns inga tidigare Journal Club-artiklar inom detta kunskapsområde ännu —
                  kika under Kandidatartiklar för peer-reviewed förslag!
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setMode('candidates')}
                >
                  Öppna kandidatartiklar
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
