import type { TopicCard } from '../types';
import { DEFAULT_TOPICS } from './topics';

// Tile positions in duels.webp are stable even if the ballot is reordered.
const tiles: Record<string, number> = {
  'fasting-thirst-prep': 0,
  'positioning-safety': 1,
  'amputation-gabapentin': 2,
  'perioperative-hypothermia': 3,
  'catheter-bladder-safety': 4,
  'safe-surgery-handover': 5,
  'pediatric-ortho': 6,
  'infection-implants': 7,
  'workflow-roles': 8,
  'psych-safety': 9,
  'green-or-materials': 10,
  'ergonomics-radiation': 11,
  'supervision-rotation': 12,
  'recovery-oncall': 13,
  'geriatric-delirium': 14,
};
export function duelCopy(topic: TopicCard) {
  return { tile: tiles[topic.id] ?? 15, title: topic.title, question: topic.subtitle };
}
export const DUEL_CARDS = Object.fromEntries(DEFAULT_TOPICS.map((t) => [t.id, duelCopy(t)]));
