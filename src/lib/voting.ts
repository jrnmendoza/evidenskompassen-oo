import { DEFAULT_TOPICS } from '../data/topics';
import type { VoteChoice } from '../types';

export const MAX_TOKENS = 3;
export type Selection = Record<string, Exclude<VoteChoice, 'skip'>>;

export function toggleVote(current: Selection, topicId: string, choice: Selection[string]): Selection {
  const next = { ...current };
  if (next[topicId] === choice) delete next[topicId];
  else if (next[topicId] || Object.keys(next).length < MAX_TOKENS) next[topicId] = choice;
  return next;
}

export function completeVotes(picks: Selection): Record<string, VoteChoice> {
  return Object.fromEntries(DEFAULT_TOPICS.map(({ id }) => [id, picks[id] ?? 'skip']));
}
