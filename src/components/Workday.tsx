import { ArrowRight, BookOpen, ExternalLink, Gauge, HeartPulse, Leaf, Scale, Shield } from 'lucide-react';
import { CANDIDATE_ARTICLES } from '../data/candidates';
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

const candidates = new Map(CANDIDATE_ARTICLES.map((c) => [c.id, c]));
const reflection = 'Klinisk reflektion · inget enkelt forskningsfacit';

function Reference({ study }: { study: CandidateArticle }) {
  return (
    <a className="link" href={study.pubmedUrl} target="_blank" rel="noopener noreferrer">
      {study.authors.split(',')[0]} ({study.year}) · PubMed <ExternalLink size={15} aria-hidden />
      <span className="sr"> {study.title}, ny flik</span>
    </a>
  );
}

export function Outcome({
  choice,
  onArticles,
}: {
  choice: DialogueTurn2Choice;
  onArticles: (id: string) => void;
}) {
  const study = candidates.get(choice.candidateId ?? '');
  const companion = candidates.get(choice.companionId ?? '');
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
      <div className="evidence">
        <h3>
          {study ? <BookOpen size={18} aria-hidden /> : <Scale size={18} aria-hidden />}
          {study ? 'Relaterad forskning' : reflection}
        </h3>
        {study && <p>{study.swedishSummary}</p>}
        <p>{choice.evidenceNote}</p>
        {study && (
          <div className="row">
            <Reference study={study} />
            {companion && (
              <span>
                Jämför med <Reference study={companion} />
              </span>
            )}
            <button className="text-button" onClick={() => onArticles(study.topicId)}>
              Fler artiklar <ArrowRight size={15} aria-hidden />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export function Chronicle({ day }: { day: DialogueState }) {
  return (
    <details className="panel chronicle">
      <summary>Dagens fyra vägval och reflektioner</summary>
      <Balance balance={day.balance} />
      {buildWorkdayConsequences(day).map((item) => {
        const study = candidates.get(item.candidateId ?? '');
        return (
          <div key={item.title}>
            <h2>{item.title}</h2>
            <p>{item.text}</p>
            {study ? <Reference study={study} /> : <strong>{reflection}</strong>}
          </div>
        );
      })}
    </details>
  );
}
