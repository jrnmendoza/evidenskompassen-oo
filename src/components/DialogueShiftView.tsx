import { useState } from 'react';
import { DEFAULT_TOPICS } from '../data/topics';
import { WORKDAY_SCENES, summarizeWorkdayStyle } from '../data/dialogueCampaign';
import { playTurn } from '../lib/sound';
import { startDay } from '../lib/workday';
import { useStep } from '../lib/useStep';
import { Ballot } from './Ballot';
import type { RoundProps } from './PlayView';
import { RoundBar, useRound } from './Round';
import { PlaySummary } from './PlaySummary';
import { Chronicle } from './Workday';
import { VisualNovel } from './VisualNovel';
import '../styles/dialogue.css';

export default function DialogueShiftView(props: RoundProps) {
  const { role, onExit, onArticles } = props;
  const [day, setDay] = useState(() => startDay(role));
  const [index, setIndex] = useState(0);
  const { picks, setPicks, saving, receipt, save } = useRound(props);
  const title = useStep(index);
  const scene = WORKDAY_SCENES[index];

  if (receipt)
    return (
      <PlaySummary {...props} receipt={receipt}>
        <Chronicle day={day} />
      </PlaySummary>
    );

  if (scene)
    return (
      <VisualNovel
        key={scene.id}
        scene={scene}
        day={day}
        onExit={onExit}
        onArticles={onArticles}
        onFinish={(result) => {
          playTurn();
          setDay(result);
          setIndex(index + 1);
        }}
      />
    );

  const recap = summarizeWorkdayStyle(day.balance);
  const traces = day.topicTraces;
  const encountered = DEFAULT_TOPICS.filter((t) => traces[t.id]).sort(
    (a, b) => traces[b.id].score - traces[a.id].score,
  );
  return (
    <section className="narrow stack enter">
      <RoundBar role={role} onExit={onExit} label="Dagens vägval" disabled={saving} />
      <h1 tabIndex={-1} ref={title}>
        {recap.title}
      </h1>
      <p>{recap.summary}</p>
      <Chronicle day={day} />
      <Ballot
        topics={encountered}
        traces={traces}
        others={DEFAULT_TOPICS.filter((t) => !traces[t.id])}
        role={role}
        picks={picks}
        setPicks={setPicks}
        busy={saving}
        onContinue={() => save(day.scenarioSignal)}
      />
    </section>
  );
}
