import { useState } from 'react';
import { BookOpen, ExternalLink, MessageCircle, RotateCcw } from 'lucide-react';
import { eligibleIds } from '../data/scenarios';
import { PAST_ARTICLES } from '../data/articles';
import { CANDIDATE_ARTICLES, LEADS, getCandidatesForTopic } from '../data/candidates';
import { PILLAR_LABELS, ROLE_MAP, ROLES } from '../data/roles';
import { DEFAULT_TOPICS } from '../data/topics';
import type { CandidateArticle, PastArticle } from '../types';
import '../styles/archive.css';

const topicById = new Map(DEFAULT_TOPICS.map((topic) => [topic.id, topic]));
type Article = CandidateArticle | PastArticle;

function Paper({
  article,
  featured = false,
  fromReport,
}: {
  article: Article;
  featured?: boolean;
  fromReport?: boolean;
}) {
  const candidate = 'pmid' in article;
  return (
    <article className="paper card" data-featured={featured || undefined}>
      <div className="paper-info">
        <div className="article-topic">
          {candidate ? (
            <>
              {featured
                ? fromReport
                  ? 'Läsförslag från Insikter · '
                  : 'Från ditt vägval · '
                : LEADS[article.topicId] === article.pmid
                  ? 'Grundförslag · '
                  : eligibleIds.has(article.pmid)
                    ? 'Huvudartikel · '
                    : 'Bakgrund / fördjupning · '}
              {article.focus ?? topicById.get(article.topicId)?.title}
            </>
          ) : (
            PILLAR_LABELS[article.pillar]
          )}
        </div>
        <h2 lang="en">{article.title}</h2>
        <p className="small">
          {article.authors} · <i>{article.journal}</i> ({article.year})
        </p>
        <p className="study">
          {candidate ? (
            <>
              {article.studyType} · PMID {article.pmid}
              {article.isSwedish && ' · Svensk studie'}
            </>
          ) : (
            article.discussedLabel
          )}
        </p>
        <div className="actions">
          <a
            className="link"
            href={candidate ? article.pubmedUrl : article.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {candidate ? 'PubMed' : 'Läs artikeln'}
            <ExternalLink size={15} aria-hidden />
            <span className="sr"> {article.title}, ny flik</span>
          </a>
          {candidate && article.doi && (
            <a
              className="link"
              href={'https://doi.org/' + article.doi}
              target="_blank"
              rel="noopener noreferrer"
            >
              DOI / tidskrift
              <ExternalLink size={15} aria-hidden />
              <span className="sr"> {article.title}, ny flik</span>
            </a>
          )}
        </div>
      </div>
      <div className="paper-overview">
        <p>{candidate ? article.swedishSummary : article.swedishTakeaway}</p>
        {candidate && (
          <div className="discussion">
            <strong>
              <MessageCircle size={16} aria-hidden />
              Att diskutera
            </strong>
            {article.discussionPrompt}
          </div>
        )}
        <div className="actions">
          {article.primaryRoles.map((id) => (
            <span className="role-label" data-role={id} key={id}>
              {ROLE_MAP[id].shortLabel}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

export default function ArchiveView({
  initialTopicId,
  initialPmid,
  fromReport,
}: {
  initialTopicId: string;
  initialPmid?: string;
  fromReport?: boolean;
}) {
  const [past, setPast] = useState(false);
  const [topic, setTopic] = useState(initialTopicId);
  const [pillar, setPillar] = useState('all');
  const [role, setRole] = useState('all');
  const [swedish, setSwedish] = useState(false);
  const [query, setQuery] = useState('');
  function reset() {
    setRole('all');
    setTopic('all');
    setPillar('all');
    setSwedish(false);
    setQuery('');
  }
  const articles: Article[] = past ? PAST_ARTICLES : CANDIDATE_ARTICLES;
  const search = query.trim().toLocaleLowerCase('sv');
  const visible = articles.filter((article) => {
    if (role !== 'all' && !article.primaryRoles.some((id) => id === role)) return false;
    const terms = [article.title, article.authors, article.journal, article.year];
    if ('pmid' in article) {
      if ((topic !== 'all' && article.topicId !== topic) || (swedish && !article.isSwedish)) return false;
      terms.push(
        article.pmid,
        article.focus ?? '',
        article.studyType,
        article.doi ?? '',
        article.swedishSummary,
        article.discussionPrompt,
        topicById.get(article.topicId)?.title ?? '',
      );
    } else {
      if (pillar !== 'all' && article.pillar !== pillar) return false;
      terms.push(article.swedishTakeaway, PILLAR_LABELS[article.pillar]);
    }
    return terms.join(' ').toLocaleLowerCase('sv').includes(search);
  });
  // Keep the story paper within the same filters and totals as the rest of the bank.
  const featured =
    !past && topic === initialTopicId && initialPmid
      ? visible.find((article) => 'pmid' in article && article.pmid === initialPmid)
      : undefined;
  return (
    <section className="library stack enter">
      <div className="row page-title">
        <div>
          <div className="eyebrow">
            <span className="dash" />
            Artiklar
          </div>
          <h1>Artikelbank för Journal Club</h1>
        </div>
        <div className="switch" role="group" aria-label="Artikelurval">
          <button aria-pressed={!past} onClick={() => setPast(false)}>
            Kandidater ({CANDIDATE_ARTICLES.length})
          </button>
          <button aria-pressed={past} onClick={() => setPast(true)}>
            Diskuterade ({PAST_ARTICLES.length})
          </button>
        </div>
      </div>
      <p className="small">
        ”Grundförslag” visar det redaktionella urvalet. I Insikter påverkar även gruppens svar läsförslaget.
        Grundförslaget och två andra huvudartiklar per ämne kan väljas. Yrkesrollerna visar vem artikeln kan
        vara relevant för. Vilka som deltog framgår av studien. Följ gällande PM i det kliniska arbetet.
      </p>
      {featured && <Paper article={featured} fromReport={fromReport} featured />}
      <div className="panel filters">
        <label>
          Sök i artikelbanken
          <input
            type="search"
            autoComplete="off"
            spellCheck={false}
            placeholder={past ? 'Titel, författare eller ämne' : 'Titel, ämne eller PMID'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {past ? (
          <label>
            Kunskapsområde
            <select value={pillar} onChange={(e) => setPillar(e.target.value)}>
              <option value="all">Alla områden</option>
              {Object.entries(PILLAR_LABELS).map(([id, name]) => (
                <option key={id} value={id}>
                  {name} ({PAST_ARTICLES.filter((a) => a.pillar === id).length})
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            Ämne
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="all">Alla ämnen</option>
              {DEFAULT_TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({getCandidatesForTopic(t.id).length})
                </option>
              ))}
              <option value="safeguarding">Våldsutsatthet och oro för barn (2)</option>
            </select>
          </label>
        )}
        <label>
          Yrkesroll
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="all">Alla roller</option>
            {ROLES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.shortLabel}
              </option>
            ))}
          </select>
        </label>
        {!past && (
          <label className="check">
            <input type="checkbox" checked={swedish} onChange={(e) => setSwedish(e.target.checked)} />
            Svenska studier
          </label>
        )}
      </div>
      <div className="row library-count">
        <span role="status">
          <BookOpen size={17} aria-hidden />
          Visar {visible.length} av {articles.length} artiklar
        </span>
        <button className="text-button" onClick={reset}>
          <RotateCcw size={15} aria-hidden />
          Återställ filter
        </button>
      </div>
      {!visible.length && (
        <p className="panel">Inga artiklar matchar ditt urval. Ändra sökningen eller återställ filtren.</p>
      )}
      {!past && topicById.has(topic) && <p className="panel">{topicById.get(topic)?.subtitle}</p>}
      {visible
        .filter((article) => article !== featured)
        .map((article) => (
          <Paper key={article.id} article={article} />
        ))}
      {!past && (
        <p className="small">
          Artikeluppgifterna är kontrollerade mot PubMed. Tillgång till fulltext kan kräva sjukhusets
          tidskriftsprenumeration.
        </p>
      )}
    </section>
  );
}
