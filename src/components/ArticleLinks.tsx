import { ArrowRight, ExternalLink } from 'lucide-react';
import type { CandidateArticle } from '../types';
import type { RoundProps } from './PlayView';

export function Reference({ study, label }: { study: CandidateArticle; label?: string }) {
  return (
    <a className="link" href={study.pubmedUrl} target="_blank" rel="noopener noreferrer">
      {label ?? `${study.authors.split(',')[0]} (${study.year})`} · PubMed{' '}
      <ExternalLink size={15} aria-hidden />
      <span className="sr"> {study.title}, ny flik</span>
    </a>
  );
}

export function ArticleLinks({
  study,
  onArticles,
}: Pick<RoundProps, 'onArticles'> & { study: CandidateArticle }) {
  return (
    <div className="row">
      <Reference study={study} />
      <button type="button" className="text-button" onClick={() => onArticles(study.topicId, study.pmid)}>
        Visa i artikelbanken <ArrowRight size={15} aria-hidden />
        <span className="sr"> {study.title}</span>
      </button>
    </div>
  );
}

export function RelatedReading({
  study,
  onArticles,
  label = 'Läs också',
}: Pick<RoundProps, 'onArticles'> & { study: CandidateArticle; label?: string }) {
  return (
    <div className="companion">
      <button type="button" className="text-button" onClick={() => onArticles(study.topicId, study.pmid)}>
        <span>
          {label} · {study.focus ?? study.studyType}
        </span>
        <ArrowRight size={15} aria-hidden />
      </button>
      <Reference study={study} />
    </div>
  );
}
