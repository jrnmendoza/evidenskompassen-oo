import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { questionsFor } from '../data/scenarios';
import { DEFAULT_TOPICS } from '../data/topics';
import { animate } from '../lib/motion';
import { playTap, playTurn } from '../lib/sound';
import { shuffled } from '../lib/shuffle';
import { useStep } from '../lib/useStep';
import { MAX_TOKENS, toggleVote, type Selection } from '../lib/voting';
import { TopicButton } from './Ballot';
import { FinalBallot } from './FinalBallot';
import type { RoundProps } from './PlayView';
import { PlaySummary } from './PlaySummary';
import { RoundBar, useRound } from './Round';
import { TopicArt } from './TopicGraphic';
import '../styles/duel.css';

// Three fixed places show what is chosen and how much room is left. Nothing below them moves.
function Hand({ picks, setPicks }: { picks: Selection; setPicks: (picks: Selection) => void }) {
  const tray = useRef<HTMLDivElement>(null);
  const held = useRef(Object.keys(picks));
  const ids = Object.keys(picks);
  const key = ids.join();
  useLayoutEffect(() => {
    const added = ids.find((id) => !held.current.includes(id));
    held.current = ids;
    if (!added) return;
    // Move the new card from its place on the table.
    const card = document.querySelector('.duel-option [data-topic="' + added + '"]');
    const slot = tray.current?.querySelector<HTMLElement>('[data-slot="' + added + '"]');
    if (!card || !slot) return;
    const from = card.getBoundingClientRect();
    const to = slot.getBoundingClientRect();
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    animate(
      slot,
      [
        {
          transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})`,
          opacity: 0.5,
        },
        { transform: 'none', opacity: 1 },
      ],
      360,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <div className="picked-topics" ref={tray} role="group" aria-label="Dina val">
      {Array.from({ length: MAX_TOKENS }, (_, i) => {
        const topic = DEFAULT_TOPICS.find((t) => t.id === ids[i]);
        return topic ? (
          <button
            key={topic.id}
            data-slot={topic.id}
            onClick={() => {
              playTap();
              setPicks(toggleVote(picks, topic.id));
            }}
          >
            <TopicArt id={topic.id} />
            <span>
              <span className="sr">Ta bort </span>
              {topic.title}
            </span>
            <X size={15} aria-hidden />
          </button>
        ) : (
          <span className="empty-slot" key={'empty' + i} aria-hidden>
            {i + 1}
          </span>
        );
      })}
    </div>
  );
}

export default function TopicDuel(props: RoundProps) {
  const [deck] = useState(() => shuffled(DEFAULT_TOPICS));
  const [step, setStep] = useState(0);
  const [backwards, setBackwards] = useState(false);
  const title = useStep(step);
  const round = useRound(props);
  const { picks, setPicks } = round;
  const total = Math.ceil(deck.length / 3);
  const cards = deck.slice(step * 3, step * 3 + 3);
  const bar = <RoundBar {...props} label="Snabbduellen" disabled={round.saving} />;
  function turn(to: number) {
    playTurn();
    setBackwards(to < step);
    setStep(to);
  }
  if (round.receipt) return <PlaySummary {...props} receipt={round.receipt} />;
  if (step === total)
    return <FinalBallot {...props} bar={bar} round={round} onReturn={() => turn(total - 1)} />;
  const count = Object.keys(picks).length;
  const full = count === MAX_TOKENS;
  const picked = cards.some((t) => picks[t.id]);
  const remaining = questionsFor(picks).filter((q) => !round.answers[q.id]).length;
  const finish = !count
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
        <header>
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
        </header>
        <div className="duel-grid" key={step} data-backwards={backwards}>
          {cards.map((t) => (
            <TopicButton key={t.id} topic={t} picks={picks} setPicks={setPicks} duel />
          ))}
        </div>
        <div className="duel-tools">
          <p role="status">
            <strong>
              {count} / {MAX_TOKENS} valda
            </strong>{' '}
            {full && 'Ta bort ett ämne för att byta.'}
          </p>
          <Hand picks={picks} setPicks={setPicks} />
          <button className="text-button" disabled={!step} onClick={() => turn(step - 1)}>
            <ArrowLeft size={17} aria-hidden />
            Tillbaka
          </button>
          <button className="btn" onClick={() => turn(step + 1)}>
            {step === total - 1 ? finish : picked || full ? 'Nästa grupp' : 'Hoppa över'}
            <ArrowRight size={18} aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}
