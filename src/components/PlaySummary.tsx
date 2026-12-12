import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowRight, BarChart3, CircleCheck, CloudOff, RotateCcw } from 'lucide-react';
import { ROLE_MAP } from '../data/roles';
import { DEFAULT_TOPICS } from '../data/topics';
import { computeTopicAggregates } from '../lib/analytics';
import type { Receipt } from '../lib/useResponses';
import { fireCompletionConfetti } from '../lib/sound';
import { useStep } from '../lib/useStep';
import type { RoundProps } from './PlayView';
import { RoleBars } from './RoleBars';

export function PlaySummary({
  receipt,
  children,
  responses,
  onReset,
  onInsights,
  onArticles,
}: RoundProps & {
  receipt: Receipt;
  children?: ReactNode;
}) {
  const title = useStep();
  const { submission, synced, stored } = receipt;
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (canvas.current && (synced || stored)) void fireCompletionConfetti(canvas.current);
    });
    return () => cancelAnimationFrame(frame);
  }, [synced, stored]);
  const selected = DEFAULT_TOPICS.filter((t) => ['my_role', 'whole_team'].includes(submission.votes[t.id]));
  const rows = computeTopicAggregates(selected, responses);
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
            ? 'Ditt anonyma svar finns nu i Insikter. Det hjälper oss att planera terminens två träffar på 90 minuter var.'
            : 'Det gick inte att bekräfta att svaret nådde den gemensamma översikten.'}
        </p>
        <div className="actions">
          <button className="btn primary" onClick={onInsights}>
            <BarChart3 size={18} aria-hidden />
            Se Insikter
          </button>
          <button className="btn" onClick={onReset}>
            <RotateCcw size={16} aria-hidden />
            Ny runda
          </button>
        </div>
      </div>
      {children}
      <section className="panel">
        <h2>Dina toppval</h2>
        <p>Så många i varje yrkesgrupp valde samma ämne. Ditt svar ingår om det har sparats.</p>
        {rows.map((row) => (
          <div className="summary-topic" key={row.topic.id}>
            <span className="small">
              {submission.votes[row.topic.id] === 'my_role'
                ? 'Min roll · ' + ROLE_MAP[submission.role].shortLabel
                : 'Hela teamet'}
            </span>
            <h3>{row.topic.title}</h3>
            <RoleBars row={row} />
            <button className="text-button" onClick={() => onArticles(row.topic.id)}>
              Artiklar om ämnet <ArrowRight size={16} aria-hidden />
            </button>
          </div>
        ))}
      </section>
    </section>
  );
}
