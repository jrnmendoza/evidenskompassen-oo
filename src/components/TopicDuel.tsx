import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DEFAULT_TOPICS } from '../data/topics';
import { playChoose, playTap, prefersReducedMotion } from '../lib/sound';
import type { TopicCard } from '../types';
import { FinalBallot } from './FinalBallot';
import type { RoundProps } from './PlayView';
import { PlaySummary } from './PlaySummary';
import { RoundBar, useRound } from './Round';
import { DuelTable } from './DuelTable';
import '../styles/duel.css';

function shuffledTopics() {
  const shuffled = [...DEFAULT_TOPICS];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function TopicDuel(props: RoundProps) {
  const [deck] = useState(shuffledTopics);
  const [winners, setWinners] = useState<typeof deck>([]);
  const [chosen, setChosen] = useState<TopicCard>();
  const ballot = useRound(props);
  const { saving, receipt } = ballot;
  const round = winners.length;
  const total = Math.ceil(deck.length / 2);
  const bar = <RoundBar role={props.role} onExit={props.onExit} label="Snabbduellen" disabled={saving} />;

  useEffect(() => {
    if (!chosen) return;
    const timer = window.setTimeout(
      () => {
        setWinners((previous) => [...previous, chosen]);
        setChosen(undefined);
      },
      prefersReducedMotion() ? 0 : 340,
    );
    return () => clearTimeout(timer);
  }, [chosen]);

  function revise(next: TopicCard[]) {
    setWinners(next);
  }

  function undo() {
    playTap();
    revise(winners.slice(0, -1));
  }

  if (receipt) return <PlaySummary {...props} receipt={receipt} />;
  if (round === total)
    return (
      <FinalBallot round={ballot} role={props.role} bar={bar}>
        <ol>
          {winners.map((t, i) => (
            <li key={i}>{t.title}</li>
          ))}
        </ol>
        <button className="text-button" onClick={undo}>
          <RotateCcw size={16} aria-hidden />
          Gör om sista duellen
        </button>
      </FinalBallot>
    );

  return (
    <DuelTable
      deck={deck}
      winners={winners}
      chosen={chosen}
      onUndo={undo}
      onChoose={(topic) => {
        if (chosen) return;
        playChoose();
        setChosen(topic);
      }}
      onChange={(index, topic) => {
        playChoose();
        revise(winners.map((original, i) => (i === index ? topic : original)));
      }}
    >
      {bar}
    </DuelTable>
  );
}
