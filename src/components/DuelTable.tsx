import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, BookOpen, Check, RotateCcw, X } from 'lucide-react';
import type { TopicCard } from '../types';
import { useStep } from '../lib/useStep';
import { duelCopy } from '../data/duelCards';
import { TopicArt } from './TopicGraphic';
import { prefersReducedMotion } from '../lib/sound';

interface DuelTableProps {
  deck: TopicCard[];
  winners: TopicCard[];
  chosen?: TopicCard;
  onUndo: () => void;
  onChoose: (topic: TopicCard) => void;
  onChange: (round: number, topic: TopicCard) => void;
  children: ReactNode;
}

export function DuelTable({ deck, winners, chosen, onUndo, onChoose, onChange, children }: DuelTableProps) {
  const round = winners.length;
  const total = Math.ceil(deck.length / 2);
  const title = useStep(round);
  const dialog = useRef<HTMLDialogElement>(null);
  const [review, setReview] = useState<number>();
  // The unpaired fifteenth topic meets the current winner from round one.
  const pairAt = (index: number) => [deck[index * 2], deck[index * 2 + 1] ?? winners[0]];
  const pair = pairAt(round);

  const track = useRef<HTMLDivElement>(null);
  const match = useRef<HTMLDivElement>(null);

  // The chosen illustration travels to its numbered place in the row.
  useLayoutEffect(() => {
    if (!chosen || prefersReducedMotion()) return;
    const token = track.current?.querySelector<HTMLElement>('.current .topic-art');
    const art = match.current?.querySelector<HTMLElement>('[aria-pressed=true] .topic-art');
    if (!token || !art || !token.animate) return;
    const from = art.getBoundingClientRect();
    const to = token.getBoundingClientRect();
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    const flight = token.animate(
      [
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(1.65)', opacity: 0.65 },
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
      ],
      { duration: 310, easing: 'cubic-bezier(.27,.57,.29,1)' },
    );
    return () => flight.cancel();
  }, [chosen]);

  function showDetails(trigger: HTMLButtonElement, index?: number) {
    trigger.focus({ preventScroll: true });
    setReview(index);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }

  return (
    <section
      className="duel duel-stage"
      onKeyDown={(e) => {
        if (
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          e.shiftKey ||
          e.repeat ||
          dialog.current?.open ||
          (e.target instanceof Element && e.target.closest('dialog'))
        )
          return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          onChoose(pair[e.key === 'ArrowLeft' ? 0 : 1]);
        }
      }}
    >
      <div className="duel-table">
        {children}
        <h1 ref={title} tabIndex={-1}>
          <span className="eyebrow">
            Duell {round + 1} av {total}
          </span>
          Vilket ämne vill du lyfta?
        </h1>
        <div
          ref={track}
          className="duel-track"
          role="group"
          aria-label="Tidigare dueller. Välj ett kort för att ändra ditt val."
        >
          {Array.from({ length: total }, (_, i) => {
            const previous = winners[i];
            if (!previous)
              return (
                <span key={i} aria-hidden className={round === i ? 'current' : ''}>
                  {round === i && chosen ? <TopicArt id={chosen.id} /> : i + 1}
                </span>
              );
            const label = 'Duell ' + (i + 1) + ' · ' + duelCopy(previous).title + '. Ändra val';
            return (
              <button
                key={i}
                title={label}
                aria-label={label}
                aria-haspopup="dialog"
                disabled={!!chosen}
                onClick={(event) => showDetails(event.currentTarget, i)}
              >
                <TopicArt id={previous.id} />
              </button>
            );
          })}
        </div>
        {round === total - 1 && deck.length % 2 === 1 && (
          <p className="last-pair">Sista ämnet möter ditt val från första duellen.</p>
        )}
        <div key={round} ref={match} className="match">
          {pair.map((topic, i) => {
            const { title, question } = duelCopy(topic);
            const picked = chosen?.id === topic.id;
            return (
              <button
                key={topic.id}
                className="duel-option"
                disabled={!!chosen}
                aria-pressed={picked}
                aria-keyshortcuts={i ? 'ArrowRight' : 'ArrowLeft'}
                onClick={() => onChoose(topic)}
              >
                <TopicArt id={topic.id} />
                <span className="duel-copy">
                  <strong>{title}</strong>
                  <span className="explain">{question}</span>
                  <span className="pick">
                    {picked ? (
                      <>
                        <Check size={18} aria-hidden />
                        Valt
                      </>
                    ) : (
                      <>
                        Välj {i ? 'B' : 'A'} <ArrowRight size={17} aria-hidden />
                      </>
                    )}
                  </span>
                </span>
              </button>
            );
          })}
          <span className="or" aria-hidden>
            eller
          </span>
        </div>
        <div className="row duel-tools">
          <button className="text-button" disabled={!round || !!chosen} onClick={onUndo}>
            <RotateCcw size={17} aria-hidden /> Ångra förra valet
          </button>
          <button
            className="text-button"
            aria-haspopup="dialog"
            disabled={!!chosen}
            onClick={(e) => showDetails(e.currentTarget)}
          >
            <BookOpen size={17} aria-hidden /> Om ämnena
          </button>
        </div>
        <p className="duel-hint">
          {round === 0
            ? 'Duellerna är en uppvärmning. Alla 15 ämnen finns kvar när du röstar.'
            : 'Tryck på en liten bild för att ändra ett tidigare val.'}
          <span>
            Du kan också välja med <kbd>←</kbd> och <kbd>→</kbd>.
          </span>
        </p>
        <span className="sr" role="status">
          {chosen ? 'Valt · ' + duelCopy(chosen).title : ''}
        </span>
        <dialog ref={dialog} className="duel-details" aria-labelledby="duel-details-title">
          <div className="row">
            <h2 id="duel-details-title">
              {review === undefined ? 'Om ämnena' : 'Duell ' + (review + 1) + ' av ' + total}
            </h2>
            <button aria-label="Stäng" onClick={() => dialog.current?.close()}>
              <X size={21} aria-hidden />
            </button>
          </div>
          {pairAt(review ?? round).map((topic, i) => {
            const active = review !== undefined && winners[review] === topic;
            return (
              <div key={topic.id} className="match-info">
                <div>
                  <TopicArt id={topic.id} />
                  <h3>
                    {'AB'[i]} · {topic.title}
                  </h3>
                </div>
                <p>{topic.subtitle}</p>
                {review === undefined ? (
                  <p>{topic.whyNow}</p>
                ) : active ? (
                  <span className="current-pick">
                    <Check size={17} aria-hidden />
                    Ditt val
                  </span>
                ) : (
                  <button
                    className="btn primary"
                    onClick={() => {
                      dialog.current?.close();
                      onChange(review, topic);
                    }}
                  >
                    Byt till {'AB'[i]} <ArrowRight size={16} aria-hidden />
                  </button>
                )}
              </div>
            );
          })}
          <button className="btn" onClick={() => dialog.current?.close()}>
            Tillbaka till duellen
          </button>
        </dialog>
      </div>
    </section>
  );
}
