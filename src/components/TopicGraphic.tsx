import { DUEL_CARDS } from '../data/duelCards';
import '../styles/topic-art.css';

export function TopicArt({ id }: { id: string }) {
  const tile = DUEL_CARDS[id]?.tile ?? 15;
  return (
    <span className="topic-art" data-topic={id} aria-hidden>
      <span
        style={{ backgroundPosition: ((tile % 4) * 100) / 3 + '% ' + (Math.floor(tile / 4) * 100) / 3 + '%' }}
      />
    </span>
  );
}
