import { useState } from 'react';
import { WORKDAY_SCENES, summarizeWorkdayStyle } from '../data/dialogueCampaign';
import { eligibleIds } from '../data/scenarios';
import { playTurn } from '../lib/sound';
import { startDay } from '../lib/workday';
import { FinalBallot } from './FinalBallot';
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
  // Opened descriptions stay open for the rest of the day.
  const [details, setDetails] = useState(false);
  // The final outcomes contain both decisions. Undo never adds a second signal.
  const papers = Object.values(day.sceneOutcomes).flatMap((choice) =>
    [choice.firstArticleId, choice.candidateId].map((id) => id.slice(5)),
  );
  const ballot = useRound(props, [...new Set(papers.filter((id) => eligibleIds.has(id)))].sort());
  const { saving, receipt } = ballot;
  const scene = WORKDAY_SCENES[index];

  if (receipt)
    return (
      <PlaySummary {...props} receipt={receipt}>
        <Chronicle day={day} onArticles={onArticles} />
      </PlaySummary>
    );

  if (scene)
    return (
      <VisualNovel
        key={scene.id}
        scene={scene}
        day={day}
        details={details}
        onDetails={setDetails}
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
  return (
    <FinalBallot
      onArticles={onArticles}
      round={ballot}
      role={role}
      bar={<RoundBar role={role} onExit={onExit} label="En dag på OO" disabled={saving} />}
    >
      <h2>{recap.title}</h2>
      <p>{recap.summary}</p>
      <Chronicle day={day} onArticles={onArticles} />
    </FinalBallot>
  );
}
