import { useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, X } from 'lucide-react';
import { ROLE_MAP } from '../data/roles';
import { playTap } from '../lib/sound';
import { MAX_TOKENS, toggleVote, type Selection } from '../lib/voting';
import type { RoleId, TopicCard } from '../types';
import { TopicArt } from './TopicGraphic';
import '../styles/round.css';

interface BallotProps {
  topics: TopicCard[];
  illustrated?: boolean;
  others?: TopicCard[];
  traces?: Record<string, { scenes: string[] }>;
  role: RoleId;
  picks: Selection;
  setPicks: (picks: Selection) => void;
  busy?: boolean;
  onContinue: () => void;
}

export function Ballot({
  topics,
  illustrated,
  others,
  traces,
  role,
  picks,
  setPicks,
  busy,
  onContinue,
}: BallotProps) {
  const review = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const count = Object.keys(picks).length;
  const full = count === MAX_TOKENS;
  const selectedOthers = others?.filter((t) => picks[t.id]) ?? [];
  function row(topic: TopicCard) {
    const current = picks[topic.id];
    const times = traces?.[topic.id]?.scenes;
    return (
      <div key={topic.id} className="vote-row" role="group" aria-labelledby={'topic-' + topic.id}>
        <div className="vote-topic">
          {illustrated && <TopicArt id={topic.id} />}
          <div>
            <strong id={'topic-' + topic.id}>{topic.title}</strong>
            {times && <small>Under passet · {times.join(' och ')}</small>}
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
      <h2 id="vote-heading">Vilka är dina 3 viktigaste ämnen?</h2>
      <p>
        Välj 1–3 ämnen för din roll ({ROLE_MAP[role].shortLabel}) eller hela teamet. Tryck igen för att ångra.
      </p>
      {topics.map(row)}
      {others && others.length > 0 && (
        <>
          <button className="text-button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
            <ChevronDown size={18} aria-hidden />
            {expanded ? 'Dölj' : 'Visa'} övriga ämnen ({others.length})
          </button>
          {(expanded ? others : selectedOthers).map(row)}
        </>
      )}
      <dialog ref={review} aria-labelledby="review-heading" className="review">
        <h2 id="review-heading">Dina val</h2>
        <p>Ta bort ett val om du vill ge rösten till ett annat ämne.</p>
        {[...topics, ...(others ?? [])]
          .filter((t) => picks[t.id])
          .map((topic) => (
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
          {busy ? 'Sparar…' : traces ? 'Spara mitt svar' : 'Till 3 frågor'}
          <ArrowRight size={18} aria-hidden />
        </button>
      </div>
    </section>
  );
}
