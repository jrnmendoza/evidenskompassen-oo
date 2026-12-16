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
  bar,
  onArticles,
}: Pick<RoundProps, 'role' | 'onArticles'> & {
  round: ReturnType<typeof useRound>;
  children: ReactNode;
  bar: ReactNode;
}) {
  const [question, setQuestion] = useState(-1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const { picks, setPicks, saving, save } = round;
  const title = useStep(question);
  const [order] = useState(() => new Map(SCENARIOS.map((q) => [q.id, shuffled(q.options)])));
  const questions = questionsFor(picks);
  return (
    <section className="narrow stack enter duel-ballot">
      {bar}
      {question < 0 ? (
        <>
          <h1 tabIndex={-1} ref={title}>
            Din röst inför nästa termin
          </h1>
          <p>
            Alla yrkesgrupper röstar på samma 15 ämnen. Dina val i spelet ger inga röster. Du får en
            följdfråga per valt ämne. Dialogval och kliniska svar hjälper oss välja artikel inom varje ämne.
          </p>
          <details className="round-history">
            <summary>Se dina vägval i spelet</summary>
            {children}
          </details>
          <Ballot
            picks={picks}
            setPicks={setPicks}
            busy={saving}
            onContinue={() => {
              setAnswers(
                Object.fromEntries(questions.filter((q) => answers[q.id]).map((q) => [q.id, answers[q.id]])),
              );
              setQuestion(0);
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
          onSelect={(id) => {
            playChoose();
            setAnswers({ ...answers, [questions[question].id]: id });
            setQuestion(question + 1);
          }}
          onBack={() => setQuestion(question - 1)}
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
