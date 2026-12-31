import { useRef, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { DEFAULT_TOPICS, originLabel } from '../data/topics';
import { playTap } from '../lib/sound';
import { MAX_TOKENS, toggleVote, type Selection } from '../lib/voting';
import type { TopicCard } from '../types';
import { TopicArt } from './TopicGraphic';
import '../styles/round.css';

interface BallotProps {
  remaining: number;
  picks: Selection;
  setPicks: (picks: Selection) => void;
  busy?: boolean;
  onContinue: () => void;
}

export function TopicButton({
  topic,
  picks,
  setPicks,
  busy,
  duel = false,
  background = duel,
}: Pick<BallotProps, 'picks' | 'setPicks' | 'busy'> & {
  topic: TopicCard;
  duel?: boolean;
  background?: boolean;
}) {
  const selected = !!picks[topic.id];
  return (
    <button
      type="button"
      className={duel ? 'duel-option' : 'vote-row'}
      aria-pressed={selected}
      disabled={busy || (!selected && Object.keys(picks).length >= MAX_TOKENS)}
      onClick={() => {
        playTap();
        setPicks(toggleVote(picks, topic.id));
      }}
    >
      <TopicArt id={topic.id} />
      <span className="card-text">
        <strong>{topic.title}</strong>
        {background && (
          <>
            {' '}
            <span className="topic-why">{topic.whyNow}</span>{' '}
            <span className="topic-from">{originLabel(topic)}</span>
          </>
        )}
      </span>
      <span className="vote-mark" aria-hidden>
        {selected && <Check size={18} strokeWidth={3} />}
      </span>
    </button>
  );
}

export function Ballot({ remaining, picks, setPicks, busy, onContinue }: BallotProps) {
  const review = useRef<HTMLDialogElement>(null);
  const count = Object.keys(picks).length;
  const [background, setBackground] = useState(false);
  return (
    <section className="panel ballot" aria-labelledby="vote-heading">
      <h2 id="vote-heading">Vilka ämnen vill du diskutera?</h2>
      <div className="row ballot-help">
        <p>Välj 1–3 ämnen. Tryck igen för att ta bort ett val.</p>
        <button
          type="button"
          className="text-button"
          aria-expanded={background}
          onClick={() => setBackground(!background)}
        >
          {background ? 'Dölj bakgrund' : 'Visa bakgrund till alla ämnen'}
        </button>
      </div>
      <div className="vote-grid" data-background={background}>
        {DEFAULT_TOPICS.map((topic) => (
          <TopicButton
            key={topic.id}
            topic={topic}
            picks={picks}
            setPicks={setPicks}
            busy={busy}
            background={background}
          />
        ))}
      </div>
      <dialog ref={review} aria-labelledby="review-heading" className="review">
        <h2 id="review-heading">Dina val</h2>
        <p>Ta bort ett val om du vill ge rösten till ett annat ämne.</p>
        {DEFAULT_TOPICS.filter((t) => picks[t.id]).map((topic) => (
          <button
            key={topic.id}
            onClick={() => {
              setPicks(toggleVote(picks, topic.id));
              review.current?.close();
            }}
          >
            <span>
              <span className="sr">Ta bort </span>
              {topic.title}
            </span>
            <X size={20} aria-hidden />
          </button>
        ))}
        <button className="btn primary" onClick={() => review.current?.close()}>
          Tillbaka till ämnena
        </button>
      </dialog>
      <div className="row vote-actions">
        <div role="status" aria-atomic="true">
          <button className="selection" disabled={!count || busy} onClick={() => review.current?.showModal()}>
            <strong>
              {count} / {MAX_TOKENS} valda
            </strong>
            <small>{count ? 'Visa mina val' : 'Välj minst ett ämne.'}</small>
          </button>
        </div>
        <button className="btn primary" onClick={onContinue} disabled={busy || !count}>
          {busy
            ? 'Sparar…'
            : !count
              ? 'Fortsätt'
              : remaining
                ? 'Till ' + remaining + (remaining === 1 ? ' fråga' : ' frågor')
                : 'Granska svar'}
          <ArrowRight size={18} aria-hidden />
        </button>
      </div>
    </section>
  );
}
