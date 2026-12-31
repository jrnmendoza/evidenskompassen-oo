import { useState, type ReactNode } from 'react';
import { ArrowRight, BarChart3, CloudOff, RotateCcw } from 'lucide-react';
import { DEFAULT_TOPICS } from '../data/topics';
import type { Receipt } from '../lib/useResponses';
import { useStep } from '../lib/useStep';
import type { RoundProps } from './PlayView';
import { ScenarioReadings } from './ScenarioRound';
import { TopicArt } from './TopicGraphic';

// The needle settles once when the vote has been received.
function Compass() {
  return (
    <svg className="settling-compass" viewBox="0 0 48 48" width="72" height="72" fill="none" aria-hidden>
      <circle cx="24" cy="24" r="22.5" fill="#115c58" />
      <circle cx="24" cy="24" r="17.5" stroke="#90c6bb" strokeWidth="1.1" />
      <path d="M24 3v7m0 28v7M3 24h7m28 0h7" stroke="#fcf9eb" strokeWidth="1.7" strokeLinecap="round" />
      <g className="needle">
        <path d="M36.5 11.5 29 29l-17.5 7.5L19 19Z" fill="#fffdf3" />
        <path d="M36.5 11.5 29 29 19 19Z" fill="#f3bf80" />
      </g>
      <circle cx="24" cy="24" r="3" fill="#115c58" />
    </svg>
  );
}

export function PlaySummary({
  receipt: initialReceipt,
  submit,
  children,
  onReset,
  onInsights,
  onArticles,
}: RoundProps & {
  receipt: Receipt;
  children?: ReactNode;
}) {
  const [receipt, setReceipt] = useState(initialReceipt);
  const [sending, setSending] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);
  const title = useStep();
  const { submission, synced, stored } = receipt;
  const selected = DEFAULT_TOPICS.filter((t) =>
    ['selected', 'my_role', 'whole_team'].includes(submission.votes[t.id]),
  );
  return (
    <section className="narrow stack enter">
      <div className="thanks">
        {synced ? <Compass /> : <CloudOff size={36} aria-hidden />}
        <h1 ref={title} tabIndex={-1}>
          {synced ? 'Tack för din röst!' : stored ? 'Sparat på den här enheten' : 'Svaret kunde inte sparas'}
        </h1>
        <p role="status">
          {synced
            ? 'Svaret är mottaget och hjälper oss att planera två träffar på 90 minuter.'
            : 'Överföringen kunde inte bekräftas.' +
              (onInsights ? ' Räknaren i Insikter bygger enbart på mottagna svar.' : '')}
        </p>
        {!synced && (
          <>
            <button
              className="btn primary"
              disabled={sending}
              onClick={async () => {
                if (sending) return;
                setSending(true);
                const next = await submit(submission, submission.id);
                setReceipt(next);
                setRetryFailed(!next.synced);
                setSending(false);
              }}
            >
              {sending ? 'Skickar…' : 'Försök igen med samma svars-id'}
            </button>
            {retryFailed && (
              <p role="status">
                Bekräftelse saknas fortfarande. Samma svars-id kan bara registreras en gång.
              </p>
            )}
          </>
        )}
        <div className="actions">
          {onInsights && (
            <button className="btn primary" onClick={onInsights}>
              <BarChart3 size={18} aria-hidden />
              Se Insikter
            </button>
          )}
          <button className={onInsights ? 'btn' : 'btn primary'} disabled={sending} onClick={onReset}>
            <RotateCcw size={16} aria-hidden />
            Till starten
          </button>
        </div>
      </div>
      {children}
      <section className="panel">
        <h2>Dina toppval</h2>
        {selected.map((topic) => (
          <div className="summary-topic" key={topic.id}>
            <TopicArt id={topic.id} />
            <h3>{topic.title}</h3>
            <button className="text-button" onClick={() => onArticles(topic.id)}>
              Artiklar om ämnet <ArrowRight size={16} aria-hidden />
            </button>
          </div>
        ))}
      </section>
      <section className="panel stack">
        <h2>Dina kliniska vinklar och relaterad forskning</h2>
        <ScenarioReadings role={submission.role} answers={submission.scenarios} onArticles={onArticles} />
      </section>
    </section>
  );
}
