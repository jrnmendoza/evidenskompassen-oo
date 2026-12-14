import { ArrowRight, BookOpen, ExternalLink, Gauge, HeartPulse, Leaf, Shield } from 'lucide-react';
import { getCandidate } from '../data/candidates';
import type { RoundProps } from './PlayView';
import {
  buildWorkdayConsequences,
  type DialogueState,
  type DialogueTurn1Choice,
  type DialogueTurn2Choice,
  type WorkdayBalance,
} from '../data/dialogueCampaign';
import type { CandidateArticle } from '../types';

const meters = [
  { key: 'patientCare', label: 'Patienten', Icon: Shield, color: '#0f6b6e' },
  { key: 'flow', label: 'Flöde', Icon: Gauge, color: '#275c9c' },
  { key: 'teamWellbeing', label: 'Teamets ork', Icon: HeartPulse, color: '#97551e' },
  { key: 'sustainability', label: 'Lärande & miljö', Icon: Leaf, color: '#347548' },
] as const;

export function Balance({ balance, before }: { balance: WorkdayBalance; before?: WorkdayBalance }) {
  return (
    <div className="balance card" role="group" aria-label="Balans under passet">
      {meters.map(({ key, label, Icon, color }) => {
        const value = balance[key];
        const diff = before ? value - before[key] : 0;
        return (
          <div key={key} style={{ color: 'var(--meter-color, ' + color + ')' }}>
            <div className="meter-name">
              <Icon size={15} aria-hidden />
              {label}
              <span>{diff === 0 ? '–' : diff > 0 ? '+' + diff : diff}</span>
            </div>
            <div
              className="track"
              role="meter"
              aria-label={label}
              aria-valuenow={value}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span style={{ transform: 'scaleX(' + value / 100 + ')' }} />
            </div>
          </div>
        );
      })}
      <span className="sr" role="status" aria-atomic="true">
        {before &&
          meters
            .map((m) => {
              const delta = balance[m.key] - before[m.key];
              return delta ? m.label + (delta > 0 ? ' ökar med ' : ' minskar med ') + Math.abs(delta) : '';
            })
            .filter(Boolean)
            .join('. ')}
      </span>
    </div>
  );
}

type Choice = DialogueTurn1Choice | DialogueTurn2Choice;
export function Choices<T extends Choice>({
  prompt,
  choices,
  choose,
}: {
  prompt: string;
  choices: T[];
  choose: (choice: T) => void;
}) {
  return (
    <section className="choices enter" aria-labelledby="prompt">
      <h2 id="prompt" tabIndex={-1}>
        {prompt}
      </h2>
      {choices.map((choice, i) => (
        <button key={choice.id} className="choice" onClick={() => choose(choice)}>
          <span className="letter" aria-hidden>
            {'ABC'[i]}
          </span>
          <span>
            <strong>{choice.label}</strong>
            <span>{choice.action}</span>
          </span>
        </button>
      ))}
    </section>
  );
}

type ReadingProps = Pick<RoundProps, 'onArticles'> & { choice: DialogueTurn2Choice };

function Reference({ study }: { study: CandidateArticle }) {
  return (
    <a className="link" href={study.pubmedUrl} target="_blank" rel="noopener noreferrer">
      {study.authors.split(',')[0]} ({study.year}) · PubMed <ExternalLink size={15} aria-hidden />
      <span className="sr"> {study.title}, ny flik</span>
    </a>
  );
}

function Reading({ choice, onArticles, recap }: ReadingProps & { recap?: boolean }) {
  const study = getCandidate(choice.candidateId);
  const companion = choice.companionId && getCandidate(choice.companionId);
  return (
    <div className="evidence">
      <h3>
        <BookOpen size={18} aria-hidden />
        <span>Relaterad forskning · {study.focus ?? study.studyType}</span>
      </h3>
      {!recap && <p>{study.swedishSummary}</p>}
      <p>{choice.evidenceNote}</p>
      <div className="row">
        <Reference study={study} />
        <button type="button" className="text-button" onClick={() => onArticles(study.topicId, study.pmid)}>
          Visa i artikelbanken <ArrowRight size={15} aria-hidden />
          <span className="sr"> {study.title}</span>
        </button>
      </div>
      {companion && (
        <div className="companion">
          <button
            type="button"
            className="text-button"
            onClick={() => onArticles(companion.topicId, companion.pmid)}
          >
            <span>Läs också · {companion.focus ?? companion.studyType}</span>
            <ArrowRight size={15} aria-hidden />
          </button>
          <Reference study={companion} />
        </div>
      )}
    </div>
  );
}

export function Outcome({ choice, onArticles }: ReadingProps) {
  return (
    <section className="outcome enter">
      <h2 id="outcome-title" tabIndex={-1}>
        {choice.takeawayHeading}
      </h2>
      <div className="tradeoff">
        <div>
          <h3>Det fick utrymme</h3>
          <p>{choice.protectedNote}</p>
        </div>
        <div>
          <h3>Det kom under press</h3>
          <p>{choice.tradeoffNote}</p>
        </div>
      </div>
      <Reading choice={choice} onArticles={onArticles} />
    </section>
  );
}

export function Chronicle({ day, onArticles }: Pick<RoundProps, 'onArticles'> & { day: DialogueState }) {
  return (
    <details className="panel chronicle">
      <summary>Dagens fyra vägval och relaterad forskning</summary>
      <Balance balance={day.balance} />
      {buildWorkdayConsequences(day).map(({ title, choice }) => (
        <div key={choice.id}>
          <h2>{title}</h2>
          <strong>{choice.label}</strong>
          <p>
            {choice.protectedNote} {choice.tradeoffNote}
          </p>
          <Reading choice={choice} onArticles={onArticles} recap />
        </div>
      ))}
    </details>
  );
}
