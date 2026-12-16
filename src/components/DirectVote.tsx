import { FinalBallot } from './FinalBallot';
import { PlaySummary } from './PlaySummary';
import type { RoundProps } from './PlayView';
import { RoundBar, useRound } from './Round';

export default function DirectVote(props: RoundProps) {
  const round = useRound(props);
  if (round.receipt) return <PlaySummary {...props} receipt={round.receipt} />;
  return (
    <FinalBallot
      {...props}
      round={round}
      bar={<RoundBar {...props} label="Rösta direkt" disabled={round.saving} />}
    />
  );
}
