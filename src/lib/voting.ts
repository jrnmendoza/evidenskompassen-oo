import { DEFAULT_TOPICS } from '../data/topics';
import type { VoteChoice } from '../types';

export const MAX_TOKENS = 3;
export type Selection = Record<string, 'selected'>;

export function toggleVote(current: Selection, topicId: string): Selection {
  const next = { ...current };
  if (next[topicId]) delete next[topicId];
  else if (Object.keys(next).length < MAX_TOKENS) next[topicId] = 'selected';
  return next;
}

export function completeVotes(picks: Selection): Record<string, VoteChoice> {
  return Object.fromEntries(DEFAULT_TOPICS.map(({ id }) => [id, picks[id] ?? 'skip']));
}
