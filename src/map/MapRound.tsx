import { useState } from 'react';
import { FinalBallot } from '../components/FinalBallot';
import type { RoundProps } from '../components/PlayView';
import { PlaySummary } from '../components/PlaySummary';
import { RoundBar, useRound } from '../components/Round';
import { playTap, playTurn } from '../lib/sound';
import { MAX_TOKENS, toggleVote } from '../lib/voting';
import TopicMap from './TopicMap';

/** Rösta i Ämneskartan. Rösten har samma innehåll och sparas på samma sätt som i de andra lägena. */
export default function MapRound(props: RoundProps) {
  const round = useRound(props);
  const { picks, setPicks, answers, setAnswers } = round;
  const [voting, setVoting] = useState(false);
  if (round.receipt) return <PlaySummary {...props} receipt={round.receipt} />;
  if (voting)
    return (
      <FinalBallot
        {...props}
        bar={<RoundBar {...props} label="Ämneskartan" disabled={round.saving} />}
        round={round}
        returnLabel="Tillbaka till kartan"
        onReturn={() => {
          playTurn();
          setVoting(false);
        }}
      />
    );
  return (
    <TopicMap
      role={props.role}
      exitLabel={props.exitLabel}
      onDone={() => {
        playTurn();
        props.onExit();
      }}
      vote={{
        picks,
        answers,
        toggleTopic: (id) => {
          playTap();
          setPicks(toggleVote(picks, id));
        },
        toggleArticle: (question, topicId, id) => {
          playTap();
          const next = { ...answers };
          if (picks[topicId] && next[question] === id) delete next[question];
          else {
            // The article is an answer within its topic, so the topic gets the vote.
            if (!picks[topicId]) {
              if (Object.keys(picks).length >= MAX_TOKENS) return;
              setPicks(toggleVote(picks, topicId));
            }
            next[question] = id;
          }
          setAnswers(next);
        },
        onContinue: () => {
          playTurn();
          setVoting(true);
        },
      }}
    />
  );
}
