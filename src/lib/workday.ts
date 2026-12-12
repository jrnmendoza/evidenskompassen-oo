import {
  INITIAL_WORKDAY_BALANCE,
  clampBalance,
  type DialogueState,
  type DialogueTurn1Choice,
  type DialogueTurn2Choice,
  type WorkdayBalance,
  type WorkdayScene,
} from '../data/dialogueCampaign';
import type { RoleId } from '../types';

export function startDay(role: RoleId): DialogueState {
  return {
    role,
    balance: INITIAL_WORKDAY_BALANCE,
    flags: {},
    topicTraces: {},
    scenarioSignal: {},
    sceneCandidates: {},
    sceneOutcomes: {},
  };
}

// Apply choices to a snapshot. Revisiting a turn must never accumulate deltas or citations.
export function applyChoice(
  previous: DialogueState,
  scene: WorkdayScene,
  choice: DialogueTurn1Choice | DialogueTurn2Choice,
) {
  const balance = { ...previous.balance };
  for (const key of Object.keys(balance) as (keyof WorkdayBalance)[]) {
    balance[key] = clampBalance(balance[key] + (choice.deltas[key] ?? 0));
  }
  const flags = { ...previous.flags };
  for (const flag of choice.setFlags ?? []) flags[flag] = true;
  const topicTraces = { ...previous.topicTraces };
  choice.topicIds.forEach((id, i) => {
    const trace = topicTraces[id];
    topicTraces[id] = {
      score: (trace?.score ?? 0) + (i === 0 ? 2 : 1),
      scenes: [...new Set([...(trace?.scenes ?? []), scene.time])],
    };
  });
  const next = { ...previous, balance, flags, topicTraces };
  if ('closingReply' in choice) {
    next.sceneCandidates = { ...previous.sceneCandidates, [scene.id]: choice.candidateId };
    next.sceneOutcomes = { ...previous.sceneOutcomes, [scene.id]: choice };
    const vote = choice.scenarioVote;
    if (vote) next.scenarioSignal = { ...previous.scenarioSignal, [vote.scenarioId]: vote.optionId };
  }
  return next;
}
