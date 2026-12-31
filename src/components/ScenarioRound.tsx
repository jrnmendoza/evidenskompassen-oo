import { useState } from 'react';
import { ArrowLeft, BookOpen, Check } from 'lucide-react';
import { TopicArt } from './TopicGraphic';
import { SCENARIOS, questionsFor } from '../data/scenarios';
import { getCandidate } from '../data/candidates';
import { ArticleLinks, RelatedReading } from './ArticleLinks';
import type { RoundProps } from './PlayView';
import { useStep } from '../lib/useStep';
import type { Selection } from '../lib/voting';

interface ReadingProps extends Pick<RoundProps, 'onArticles' | 'role'> {
  answers: Record<string, string>;
}

export function ScenarioReadings({ answers, onArticles, role }: ReadingProps) {
  return (
    <ol className="scenario-readings">
      {SCENARIOS.map((s) => {
        const option = s.options.find((o) => o.id === answers[s.id]);
        if (!option) return null;
        return (
          <li key={s.id}>
            <h3>{s.title}</h3>
            <strong>{option.label}</strong>
            <p>{option.examples[role]}</p>
            <p>{option.evidenceNote}</p>
            <ArticleLinks study={getCandidate(option.candidateId)} onArticles={onArticles} />
            {option.companionId && (
              <RelatedReading study={getCandidate(option.companionId)} onArticles={onArticles} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

interface ScenarioProps extends ReadingProps {
  index: number;
  options: (typeof SCENARIOS)[number]['options'];
  picks: Selection;
  busy: boolean;
  onSelect: (id: string) => void;
  onBack: () => void;
  onSubmit: () => void;
  onEdit: (index: number) => void;
  onEditTopics: () => void;
  fromDialogue: boolean;
}

export function ScenarioRound({
  role,
  index,
  options,
  answers,
  picks,
  busy,
  onSelect,
  onBack,
  onSubmit,
  onEdit,
  onEditTopics,
  onArticles,
  fromDialogue,
}: ScenarioProps) {
  const [showExamples, setShowExamples] = useState(false);
  const title = useStep(index);
  const questions = questionsFor(picks);
  const scenario = questions[index];
  return (
    <div className="panel stack enter scenario">
      {scenario ? (
        <>
          <div className="angle-heading">
            <TopicArt id={scenario.topicId} />
            <div>
              <div className="eyebrow">
                Klinisk vinkel · {index + 1} av {questions.length}
              </div>
              <h1 ref={title} tabIndex={-1}>
                <span className="sr">Fråga {index + 1}. </span>
                {scenario.title}
              </h1>
            </div>
          </div>

          <h2>{scenario.question}</h2>
          <button
            type="button"
            className="text-button"
            aria-expanded={showExamples}
            onClick={() => setShowExamples(!showExamples)}
          >
            {showExamples ? 'Dölj exempel' : 'Visa exempel för alla alternativ'}
          </button>
          {options.map((opt, i) => {
            const selected = answers[scenario.id] === opt.id;
            const study = getCandidate(opt.candidateId);
            return (
              <div className="scenario-option" key={opt.id}>
                <button className="scenario-choice" aria-pressed={selected} onClick={() => onSelect(opt.id)}>
                  <span className="letter" aria-hidden>
                    {selected ? <Check size={16} /> : 'ABC'[i]}
                  </span>
                  <span>
                    <strong>{opt.label}</strong>
                    <span>{opt.detail}</span>
                    {showExamples && (
                      <span className="role-example">
                        <b>Exempel</b> {opt.examples[role]}
                      </span>
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  className="scenario-paper text-button"
                  aria-label={'Artikel om ' + opt.label.toLocaleLowerCase('sv') + ' i artikelbanken'}
                  onClick={() => onArticles(study.topicId, study.pmid)}
                >
                  <BookOpen size={18} aria-hidden />
                  Artikel
                </button>
              </div>
            );
          })}
        </>
      ) : (
        <>
          <h1 ref={title} tabIndex={-1}>
            Dina val
          </h1>
          <ul className="vote-review">
            {questions.map((q, i) => {
              const option = q.options.find((o) => o.id === answers[q.id]);
              return (
                <li key={q.id} className="vote-topic">
                  <TopicArt id={q.topicId} />
                  <div>
                    <strong>{q.title}</strong>
                    <small>{option?.label}</small>
                  </div>
                  <button
                    className="text-button"
                    disabled={busy}
                    onClick={() => onEdit(i)}
                    aria-label={'Ändra ' + q.title}
                  >
                    Ändra
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="text-button" disabled={busy} onClick={onEditTopics}>
            Ändra ämnesval
          </button>
          <details>
            <summary>Visa forskning</summary>
            <ScenarioReadings role={role} answers={answers} onArticles={onArticles} />
          </details>
          <p className="small">
            Du har inte skickat något ännu. Roll, röster och följdsvar sparas i Supabase med slumpat id och
            tidpunkt{fromDialogue && ', liksom artikelnummer från dina val i spelet'}. Vid anslutningsfel kan svaret sparas på enheten.
          </p>
        </>
      )}
      <div className="row">
        <button className="text-button" disabled={busy} onClick={onBack}>
          <ArrowLeft size={17} aria-hidden />
          Tillbaka
        </button>
        {!scenario && (
          <button className="btn primary" disabled={busy} onClick={onSubmit}>
            {busy && <span className="spinner" aria-hidden />}
            {busy ? 'Sparar…' : 'Spara mitt svar'}
          </button>
        )}
      </div>
    </div>
  );
}
