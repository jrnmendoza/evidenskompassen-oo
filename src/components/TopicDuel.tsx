import { useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { questionsFor } from '../data/scenarios';
import { DEFAULT_TOPICS } from '../data/topics';
import { playTap, playTurn } from '../lib/sound';
import { shuffled } from '../lib/shuffle';
import { useStep } from '../lib/useStep';
import { MAX_TOKENS, toggleVote } from '../lib/voting';
import { VoteOptions } from './Ballot';
import { FinalBallot } from './FinalBallot';
import type { RoundProps } from './PlayView';
import { PlaySummary } from './PlaySummary';
import { RoundBar, useRound } from './Round';
import { TopicArt } from './TopicGraphic';
import '../styles/duel.css';

export default function TopicDuel(props: RoundProps) {
  const [deck] = useState(() => shuffled(DEFAULT_TOPICS));
  const [step, setStep] = useState(0);
  const title = useStep(step);
  const round = useRound(props);
  const { picks, setPicks } = round;
  const total = Math.ceil(deck.length / 3);
  const cards = deck.slice(step * 3, step * 3 + 3);
  const bar = <RoundBar {...props} label="Snabbduellen" disabled={round.saving} />;
  if (round.receipt) return <PlaySummary {...props} receipt={round.receipt} />;
  if (step === total)
    return <FinalBallot {...props} bar={bar} round={round} onReturn={() => setStep(total - 1)} />;
  const chosen = deck.filter((t) => picks[t.id]);
  const picked = cards.some((t) => picks[t.id]);
  const remaining = questionsFor(picks).filter((q) => !round.answers[q.id]).length;
  const finish = !chosen.length
    ? 'Visa alla ämnen'
    : !remaining
      ? 'Granska svar'
      : remaining === 1
        ? 'Till 1 fråga'
        : 'Till ' + remaining + ' frågor';
  return (
    <section className="duel-stage">
      <div className="duel-table">
        {bar}
        <h1 ref={title} tabIndex={-1}>
          <span className="eyebrow">
            Grupp {step + 1} av {total}
          </span>
          Vad vill du diskutera?
        </h1>
        <p className="duel-intro">Välj 1–3 ämnen totalt. Du kan hoppa över en grupp.</p>
        <div className="duel-progress" aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={i <= step ? 'filled' : ''} />
          ))}
        </div>
        <div className="duel-grid" key={step}>
          {cards.map((t) => (
            <div
              className="duel-option"
              key={t.id}
              role="group"
              aria-labelledby={'card-' + t.id}
              data-selected={!!picks[t.id]}
            >
              <TopicArt id={t.id} />
              <strong id={'card-' + t.id}>{t.title}</strong>
              <VoteOptions topic={t} picks={picks} setPicks={setPicks} />
            </div>
          ))}
        </div>
        <div className="duel-tools row">
          <button className="text-button" disabled={!step} onClick={() => setStep(step - 1)}>
            <ArrowLeft size={17} aria-hidden />
            Tillbaka
          </button>
          <span role="status">
            {chosen.length} / {MAX_TOKENS} valda
          </span>
          <button
            className="btn"
            onClick={() => {
              playTurn();
              setStep(step + 1);
            }}
          >
            {step === total - 1
              ? finish
              : picked || chosen.length === MAX_TOKENS
                ? 'Nästa grupp'
                : 'Hoppa över'}
            <ArrowRight size={18} aria-hidden />
          </button>
        </div>
        {chosen.length > 0 && (
          <div className="picked-topics">
            <p>{chosen.length === MAX_TOKENS ? 'Tre valda. Ta bort ett ämne för att byta.' : 'Dina val'}</p>
            {chosen.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  playTap();
                  setPicks(toggleVote(picks, t.id, picks[t.id]));
                }}
              >
                <span className="sr">Ta bort </span>
                {t.title} · {picks[t.id] === 'my_role' ? 'Min roll' : 'Hela teamet'}{' '}
                <X size={15} aria-hidden />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
