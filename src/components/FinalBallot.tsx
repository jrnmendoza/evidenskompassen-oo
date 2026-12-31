import { useState, type ReactNode } from 'react';
import { shuffled } from '../lib/shuffle';
import { SCENARIOS, questionsFor } from '../data/scenarios';
import { playChoose } from '../lib/sound';
import { useStep } from '../lib/useStep';
import { Ballot } from './Ballot';
import { ScenarioRound } from './ScenarioRound';
import type { useRound } from './Round';
import type { RoundProps } from './PlayView';

export function FinalBallot({
  role,
  round,
  children,
  onReturn,
  returnLabel = 'Tillbaka till korten',
  bar,
  onArticles,
}: Pick<RoundProps, 'role' | 'onArticles'> & {
  round: ReturnType<typeof useRound>;
  children?: ReactNode;
  onReturn?: () => void;
  returnLabel?: string;
  bar: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const { setAnswers } = round;
  const { picks, setPicks, saving, save } = round;
  const [order] = useState(() => new Map(SCENARIOS.map((q) => [q.id, shuffled(q.options)])));
  const questions = questionsFor(picks);
  const answers = Object.fromEntries(
    questions.filter((q) => round.answers[q.id]).map((q) => [q.id, round.answers[q.id]]),
  );
  function nextQuestion(current: Record<string, string>) {
    const index = questions.findIndex((q) => !current[q.id]);
    return index < 0 ? questions.length : index;
  }
  // The full list is for edits or an empty round.
  const [question, setQuestion] = useState(() => (onReturn && questions.length ? nextQuestion(answers) : -1));
  const title = useStep(question);
  return (
    <section className="vote-stage">
      <div className="narrow stack" data-step={question < 0 ? 'ballot' : 'angles'}>
        {bar}
        {question < 0 ? (
          <>
            <h1 tabIndex={-1} ref={title}>
              Din röst inför nästa termin
            </h1>
            {children && (
              <details className="round-history">
                <summary>Se dina vägval i spelet</summary>
                {children}
              </details>
            )}
            {onReturn && (
              <button className="text-button" onClick={onReturn}>
                {returnLabel}
              </button>
            )}
            <Ballot
              remaining={questions.filter((q) => !answers[q.id]).length}
              picks={picks}
              setPicks={setPicks}
              busy={saving}
              onContinue={() => setQuestion(nextQuestion(answers))}
            />
          </>
        ) : (
          <ScenarioRound
            key={question}
            role={role}
            onArticles={onArticles}
            fromDialogue={!!children}
            index={question}
            options={order.get(questions[question]?.id) ?? []}
            answers={answers}
            picks={picks}
            busy={saving}
            onEditTopics={() => setQuestion(-1)}
            onEdit={(i) => {
              setEditing(true);
              setQuestion(i);
            }}
            onSelect={(id) => {
              playChoose();
              const updated = { ...answers, [questions[question].id]: id };
              setAnswers(updated);
              setQuestion(nextQuestion(updated));
              setEditing(false);
            }}
            onBack={() => {
              setQuestion(editing ? questions.length : question - 1);
              setEditing(false);
            }}
            onSubmit={() => {
              if (questions.every((q) => answers[q.id])) {
                void save(Object.fromEntries(questions.map((q) => [q.id, answers[q.id]])));
              }
            }}
          />
        )}
      </div>
    </section>
  );
}
