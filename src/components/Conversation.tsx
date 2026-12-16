import { useState } from 'react';
import { SCENARIOS } from '../data/scenarios';
import { getCandidate } from '../data/candidates';
import { shuffled } from '../lib/shuffle';
import { ArticleLinks } from './ArticleLinks';
import type { RoundProps } from './PlayView';

export function Conversation({
  scene,
  selected,
  choose,
  onArticles,
}: Pick<RoundProps, 'onArticles'> & {
  scene: number;
  selected?: string;
  choose: (id?: string) => void;
}) {
  const [topics] = useState(() =>
    shuffled(SCENARIOS.filter((q) => q.scene === scene)).map((q) => ({ ...q, options: shuffled(q.options) })),
  );
  const [id, setId] = useState(() => topics.find((q) => q.options.some((o) => o.id === selected))?.id);
  const topic = topics.find((q) => q.id === id);
  const option = topics.flatMap((t) => t.options).find((o) => o.id === selected);
  const study = option && getCandidate(option.candidateId);
  return (
    <details className="conversation">
      <summary>Prata vidare med kollegan · {study ? '1 svar valt' : 'frivilligt'}</summary>
      <p>Välj ett samtalsämne och en replik. Bara ditt senaste svar här räknas vid artikelvalet.</p>
      <div className="row">
        {topics.map((q) => (
          <button
            key={q.id}
            type="button"
            aria-pressed={q === topic}
            onClick={() => {
              setId(q.id);
            }}
          >
            {q.title}
          </button>
        ))}
      </div>
      {topic && (
        <>
          <p>
            <strong>Kollegan</strong> · {topic.prompt}
          </p>
          {topic.options.map((o) => (
            <button
              type="button"
              key={o.id}
              aria-pressed={o === option}
              onClick={() => choose(o === option ? undefined : o.id)}
            >
              {o.reply}
            </button>
          ))}
        </>
      )}
      {study && (
        <div aria-live="polite">
          <p>
            <strong>Ditt svar</strong> · {option?.reply}
          </p>
          <p>
            <strong>Kollegan</strong> · Jag hittade en studie om det. {study.swedishSummary}
          </p>
          <ArticleLinks study={study} onArticles={onArticles} />
          <button type="button" className="text-button" onClick={() => choose()}>
            Ta bort svaret
          </button>
        </div>
      )}
    </details>
  );
}
