import { BookOpen, Gauge, HeartPulse, Leaf, Shield } from 'lucide-react';
import { getCandidate } from '../data/candidates';
import type { RoundProps } from './PlayView';
import {
  buildWorkdayConsequences,
  type DialogueState,
  type DialogueTurn1Choice,
  type DialogueTurn2Choice,
  type WorkdayBalance,
} from '../data/dialogueCampaign';
import { ArticleLinks, RelatedReading } from './ArticleLinks';
import '../styles/bars.css';

const meters = [
  { key: 'patientCare', label: 'Patienten', Icon: Shield, color: '#0f6b6e' },
  { key: 'flow', label: 'Flöde', Icon: Gauge, color: '#275c9c' },
  {
    key: 'teamWellbeing',
    label: 'Teamets ork',
    Icon: HeartPulse,
    color: '#97551e',
  },
  {
    key: 'sustainability',
    label: 'Lärande & miljö',
    Icon: Leaf,
    color: '#347548',
  },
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
              <span key={value} data-changed={diff !== 0}>
                {diff === 0 ? '–' : diff > 0 ? '+' + diff : diff}
              </span>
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
  details,
  onDetails,
}: {
  prompt: string;
  details: boolean;
  onDetails: (open: boolean) => void;
  choices: T[];
  choose: (choice: T) => void;
}) {
  return (
    <section className="choices enter" data-count={choices.length} aria-labelledby="prompt">
      <h2 id="prompt" aria-describedby="speaker spoken" tabIndex={-1}>
        {prompt}
      </h2>
      {choices.map((choice, i) => (
        <button key={choice.id} className="choice" onClick={() => choose(choice)}>
          <span className="letter" aria-hidden>
            {String.fromCharCode(65 + i)}
          </span>
          <span>
            <strong>{choice.label}</strong>
            {details && <span>{choice.action}</span>}
          </span>
        </button>
      ))}
      <button className="text-button details" aria-expanded={details} onClick={() => onDetails(!details)}>
        {details ? 'Dölj beskrivningar' : 'Beskriv alla alternativ'}
      </button>
    </section>
  );
}

type ReadingProps = Pick<RoundProps, 'onArticles'> & {
  choice: DialogueTurn2Choice;
};

function Reading({ choice, onArticles, recap }: ReadingProps & { recap?: boolean }) {
  const study = getCandidate(choice.candidateId);
  const opening = getCandidate(choice.firstArticleId);
  const companion = choice.companionId && getCandidate(choice.companionId);
  return (
    <div className="evidence">
      <h3>
        <BookOpen size={18} aria-hidden />
        <span>Relaterad forskning · {study.focus ?? study.studyType}</span>
      </h3>
      {!recap && <p>{study.swedishSummary}</p>}
      <p>{choice.evidenceNote}</p>
      <ArticleLinks study={study} onArticles={onArticles} />
      {companion && companion !== opening && <RelatedReading study={companion} onArticles={onArticles} />}
      {opening !== study && (
        <RelatedReading study={opening} onArticles={onArticles} label="Från ditt första val" />
      )}
    </div>
  );
}

export function Outcome({ choice, onArticles }: ReadingProps) {
  return (
    <section className="outcome enter">
      <h2 id="outcome-title" aria-describedby="speaker spoken" tabIndex={-1}>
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
      <details className="research-fold">
        <summary>Visa forskning</summary>
        <Reading choice={choice} onArticles={onArticles} />
      </details>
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
