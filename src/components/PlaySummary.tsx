import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, BarChart3, CircleCheck, CloudOff, RotateCcw } from 'lucide-react';
import { ROLE_MAP } from '../data/roles';
import { DEFAULT_TOPICS } from '../data/topics';
import type { Receipt } from '../lib/useResponses';
import { fireCompletionConfetti } from '../lib/sound';
import { useStep } from '../lib/useStep';
import type { RoundProps } from './PlayView';
import { ScenarioReadings } from './ScenarioRound';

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
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (canvas.current && synced) void fireCompletionConfetti(canvas.current);
    });
    return () => cancelAnimationFrame(frame);
  }, [synced, stored]);
  const selected = DEFAULT_TOPICS.filter((t) => ['my_role', 'whole_team'].includes(submission.votes[t.id]));
  return (
    <section className="narrow stack enter">
      <canvas className="celebration" aria-hidden ref={canvas} />
      <div className="thanks">
        {synced ? <CircleCheck size={36} aria-hidden /> : <CloudOff size={36} aria-hidden />}
        <h1 ref={title} tabIndex={-1}>
          {synced ? 'Tack för din röst!' : stored ? 'Sparat på den här enheten' : 'Svaret kunde inte sparas'}
        </h1>
        <p role="status">
          {synced
            ? 'Svaret är mottaget. Det hjälper oss att planera två träffar på 90 minuter. Små grupper döljs i den offentliga vyn.'
            : 'Överföringen kunde inte bekräftas. Räknaren i Insikter bygger enbart på mottagna svar.'}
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
          <button className="btn primary" onClick={onInsights}>
            <BarChart3 size={18} aria-hidden />
            Se Insikter
          </button>
          <button className="btn" disabled={sending} onClick={onReset}>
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
            <span className="small">
              {submission.votes[topic.id] === 'my_role'
                ? 'Min roll · ' + ROLE_MAP[submission.role].shortLabel
                : 'Hela teamet'}
            </span>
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
