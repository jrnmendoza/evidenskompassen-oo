import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DEFAULT_TOPICS } from '../data/topics';
import { SCENARIOS } from '../data/scenarios';
import { playChoose, playTap, prefersReducedMotion } from '../lib/sound';
import type { TopicCard } from '../types';
import { useStep } from '../lib/useStep';
import { Ballot } from './Ballot';
import type { RoundProps } from './PlayView';
import { PlaySummary } from './PlaySummary';
import { RoundBar, useRound } from './Round';
import { ScenarioRound } from './ScenarioRound';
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
  const [question, setQuestion] = useState(-1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const { picks, setPicks, saving, receipt, save } = useRound(props);
  const round = winners.length;
  const total = Math.ceil(deck.length / 2);
  const title = useStep(round + question);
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
    setPicks(Object.fromEntries(Object.entries(picks).filter(([id]) => next.some((t) => t.id === id))));
  }

  function undo() {
    playTap();
    revise(winners.slice(0, -1));
  }

  if (receipt) return <PlaySummary {...props} receipt={receipt} />;
  if (question >= 0)
    return (
      <section className="narrow">
        {bar}
        <ScenarioRound
          index={question}
          answers={answers}
          picks={picks}
          busy={saving}
          onSelect={(id) => {
            playChoose();
            setAnswers({ ...answers, [SCENARIOS[question].id]: id });
            setQuestion(question + 1);
          }}
          onBack={() => setQuestion(question - 1)}
          onSubmit={() => save(answers)}
        />
      </section>
    );

  if (round === total)
    return (
      <section className="narrow stack enter duel-ballot">
        {bar}
        <h1 tabIndex={-1} ref={title}>
          Dina val från duellerna
        </h1>
        <Ballot
          role={props.role}
          illustrated
          topics={[...new Set(winners)]}
          picks={picks}
          setPicks={setPicks}
          onContinue={() => setQuestion(0)}
        />
        <button className="text-button" onClick={undo}>
          <RotateCcw size={16} aria-hidden />
          Gör om sista duellen
        </button>
      </section>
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
