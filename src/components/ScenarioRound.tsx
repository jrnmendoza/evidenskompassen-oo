import { ArrowLeft, Check } from 'lucide-react';
import { TopicArt } from './TopicGraphic';
import { SCENARIOS } from '../data/scenarios';
import { DEFAULT_TOPICS } from '../data/topics';
import { useStep } from '../lib/useStep';
import type { Selection } from '../lib/voting';

interface ScenarioProps {
  index: number;
  answers: Record<string, string>;
  picks: Selection;
  busy: boolean;
  onSelect: (id: string) => void;
  onBack: () => void;
  onSubmit: () => void;
}

export function ScenarioRound({ index, answers, picks, busy, onSelect, onBack, onSubmit }: ScenarioProps) {
  const title = useStep(index);
  const scenario = SCENARIOS[index];
  return (
    <div key={index} className="panel stack enter scenario">
      {scenario ? (
        <>
          <div className="angle-heading">
            <TopicArt id={scenario.topicId} />
            <div>
              <div className="eyebrow">
                Klinisk vinkel · {index + 1} av {SCENARIOS.length}
              </div>
              <h1 ref={title} tabIndex={-1}>
                <span className="sr">Fråga {index + 1}. </span>
                {scenario.title.split(' · ')[1]}
              </h1>
            </div>
          </div>
          <p>{scenario.situation}</p>
          <h2>{scenario.question}</h2>
          {scenario.options.map((opt, i) => {
            const selected = answers[scenario.id] === opt.id;
            return (
              <button
                key={opt.id}
                className="scenario-choice"
                aria-pressed={selected}
                onClick={() => onSelect(opt.id)}
              >
                <span className="letter" aria-hidden>
                  {selected ? <Check size={16} /> : 'ABC'[i]}
                </span>
                <span>
                  <strong>{opt.label}</strong>
                  <span>{opt.detail}</span>
                </span>
              </button>
            );
          })}
        </>
      ) : (
        <>
          <h1 ref={title} tabIndex={-1}>
            Dina val
          </h1>
          <h2>Dina toppval</h2>
          {DEFAULT_TOPICS.filter((t) => picks[t.id]).map((t) => (
            <div className="vote-topic" key={t.id}>
              <TopicArt id={t.id} />
              <div>
                <strong>{t.title}</strong>
                <p>{picks[t.id] === 'my_role' ? 'Min roll' : 'Hela teamet'}</p>
              </div>
            </div>
          ))}
          <h2>Kliniska vinklar</h2>
          <ol>
            {SCENARIOS.map((s) => (
              <li key={s.id}>{s.options.find((o) => o.id === answers[s.id])?.label}</li>
            ))}
          </ol>
          <p>
            När du sparar skickas din roll, dina ämnesval och tre svar med ett slumpat id och en tidpunkt till
            Supabase. Spelvägen skickas inte. Administratören kan se röstetal även för små yrkesgrupper. Om
            överföringen inte bekräftas sparas svaret om möjligt på enheten.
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
            {busy ? 'Sparar…' : 'Spara mitt svar'}
          </button>
        )}
      </div>
    </div>
  );
}
