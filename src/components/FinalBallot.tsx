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
  shortlist,
  onReturn,
  bar,
  onArticles,
}: Pick<RoundProps, 'role' | 'onArticles'> & {
  round: ReturnType<typeof useRound>;
  children?: ReactNode;
  shortlist?: string[];
  onReturn?: () => void;
  bar: ReactNode;
}) {
  const [question, setQuestion] = useState(-1);
  const [editing, setEditing] = useState(false);
  const { answers, setAnswers } = round;
  const { picks, setPicks, saving, save } = round;
  const title = useStep(question);
  const [order] = useState(() => new Map(SCENARIOS.map((q) => [q.id, shuffled(q.options)])));
  const questions = questionsFor(picks);
  function nextQuestion(current: Record<string, string>) {
    const index = questions.findIndex((q) => !current[q.id]);
    return index < 0 ? questions.length : index;
  }
  return (
    <section className="narrow stack enter duel-ballot">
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
              Tillbaka till korten
            </button>
          )}
          <Ballot
            shortlist={shortlist}
            remaining={questions.filter((q) => !answers[q.id]).length}
            picks={picks}
            setPicks={setPicks}
            busy={saving}
            onContinue={() => {
              setAnswers(
                Object.fromEntries(questions.filter((q) => answers[q.id]).map((q) => [q.id, answers[q.id]])),
              );
              setQuestion(nextQuestion(answers));
            }}
          />
        </>
      ) : (
        <ScenarioRound
          key={question}
          role={role}
          onArticles={onArticles}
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
    </section>
  );
}
