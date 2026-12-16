import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus } from 'lucide-react';
import { DEFAULT_TOPICS } from '../data/topics';
import { playChoose, playTurn } from '../lib/sound';
import { shuffled } from '../lib/shuffle';
import { useStep } from '../lib/useStep';
import { FinalBallot } from './FinalBallot';
import type { RoundProps } from './PlayView';
import { PlaySummary } from './PlaySummary';
import { RoundBar, useRound } from './Round';
import { TopicArt } from './TopicGraphic';
import '../styles/duel.css';

export default function TopicDuel(props: RoundProps) {
  const [deck] = useState(() => shuffled(DEFAULT_TOPICS));
  const [saved, setSaved] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const title = useStep(step);
  const round = useRound(props);
  const total = Math.ceil(deck.length / 3);
  const cards = deck.slice(step * 3, step * 3 + 3);
  const bar = <RoundBar {...props} label="Snabbduellen" disabled={round.saving} />;
  if (round.receipt) return <PlaySummary {...props} receipt={round.receipt} />;
  if (step === total)
    return (
      <FinalBallot {...props} bar={bar} round={round} shortlist={saved} onReturn={() => setStep(total - 1)} />
    );
  function toggle(id: string) {
    playChoose();
    setSaved((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  }
  const picked = cards.some((t) => saved.includes(t.id));
  return (
    <section className="duel-stage">
      <div className="duel-table">
        {bar}
        <h1 ref={title} tabIndex={-1}>
          <span className="eyebrow">
            Grupp {step + 1} av {total}
          </span>
          Vad väcker ditt intresse?
        </h1>
        <p className="duel-intro">
          Spara valfria kort eller hoppa över gruppen. Du röstar efter sista gruppen.
        </p>
        <div className="duel-progress" aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={i <= step ? 'filled' : ''} />
          ))}
        </div>
        <div className="duel-grid" key={step}>
          {cards.map((t) => {
            const selected = saved.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                className="duel-option"
                aria-pressed={selected}
                onClick={() => toggle(t.id)}
              >
                <TopicArt id={t.id} />
                <strong>{t.title}</strong>
                <span className="pick">
                  {selected ? <Check aria-hidden size={18} /> : <Plus aria-hidden size={18} />}
                  {selected ? 'Sparat' : 'Spara'}
                </span>
              </button>
            );
          })}
        </div>
        <div className="duel-tools row">
          <button className="text-button" disabled={!step} onClick={() => setStep(step - 1)}>
            <ArrowLeft size={17} aria-hidden />
            Tillbaka
          </button>
          <span role="status">
            {saved.length} {saved.length === 1 ? 'sparat' : 'sparade'}
          </span>
          <button
            className="btn"
            onClick={() => {
              playTurn();
              setStep(step + 1);
            }}
          >
            {step === total - 1 ? 'Till röstning' : picked ? 'Nästa grupp' : 'Hoppa över'}
            <ArrowRight size={18} aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}
