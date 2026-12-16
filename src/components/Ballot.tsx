import { useRef, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { DEFAULT_TOPICS } from '../data/topics';
import { playTap } from '../lib/sound';
import { MAX_TOKENS, toggleVote, type Selection } from '../lib/voting';
import type { TopicCard } from '../types';
import { TopicArt } from './TopicGraphic';
import '../styles/round.css';

interface BallotProps {
  shortlist?: string[];
  remaining: number;
  picks: Selection;
  setPicks: (picks: Selection) => void;
  busy?: boolean;
  onContinue: () => void;
}

export function Ballot({ shortlist, remaining, picks, setPicks, busy, onContinue }: BallotProps) {
  const [all, setAll] = useState(!shortlist?.length);
  // Keep explicit votes visible even if the player edits their shortlist later.
  const visible = DEFAULT_TOPICS.filter((t) => all || shortlist?.includes(t.id) || picks[t.id]);
  const review = useRef<HTMLDialogElement>(null);
  const count = Object.keys(picks).length;
  const full = count === MAX_TOKENS;
  function row(topic: TopicCard) {
    const current = picks[topic.id];
    return (
      <div key={topic.id} className="vote-row" role="group" aria-labelledby={'topic-' + topic.id}>
        <div className="vote-topic">
          <TopicArt id={topic.id} />
          <div>
            <strong id={'topic-' + topic.id}>{topic.title}</strong>
            {!shortlist && <small>{topic.subtitle}</small>}
          </div>
        </div>
        <div className="vote-options">
          {(['my_role', 'whole_team'] as const).map((choice) => (
            <button
              key={choice}
              aria-pressed={current === choice}
              disabled={busy || (!current && full)}
              onClick={() => {
                playTap();
                setPicks(toggleVote(picks, topic.id, choice));
              }}
            >
              {current === choice && <Check size={16} aria-hidden />}
              {choice === 'my_role' ? 'Min roll' : 'Hela teamet'}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <section className="panel ballot" aria-labelledby="vote-heading">
      <h2 id="vote-heading">Vilka ämnen vill du diskutera?</h2>
      <p>
        Välj 1–3 ämnen för din roll eller hela teamet. Du får en fråga per ämne.
        {shortlist?.length ? ' Sparade kort ger inga röster förrän du väljer här.' : ''}
      </p>
      {shortlist &&
        (shortlist.length ? (
          <button className="text-button" onClick={() => setAll(!all)}>
            {all ? 'Visa sparade kort och valda ämnen' : 'Visa alla 15 ämnen'}
          </button>
        ) : (
          <p>Inga kort sparade. Här är alla 15 ämnen.</p>
        ))}
      {visible.map(row)}
      <dialog ref={review} aria-labelledby="review-heading" className="review">
        <h2 id="review-heading">Dina val</h2>
        <p>Ta bort ett val om du vill ge rösten till ett annat ämne.</p>
        {DEFAULT_TOPICS.filter((t) => picks[t.id]).map((topic) => (
          <button
            key={topic.id}
            onClick={() => {
              setPicks(toggleVote(picks, topic.id, picks[topic.id]));
              review.current?.close();
            }}
          >
            <span>
              <span className="sr">Ta bort </span>
              {topic.title}
              <small>{picks[topic.id] === 'my_role' ? 'Min roll' : 'Hela teamet'}</small>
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
