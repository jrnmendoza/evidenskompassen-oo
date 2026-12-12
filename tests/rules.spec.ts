import { DUEL_CARDS } from '../src/data/duelCards';
import { test, expect } from '@playwright/test';
import { WORKDAY_SCENES, buildWorkdayConsequences } from '../src/data/dialogueCampaign';
import { CANDIDATE_ARTICLES } from '../src/data/candidates';
import { DEFAULT_TOPICS } from '../src/data/topics';
import { SCENARIOS } from '../src/data/scenarios';
import { computeTopicAggregates, recommendNextTopics } from '../src/lib/analytics';
import { startDay, applyChoice } from '../src/lib/workday';
import { toggleVote, completeVotes } from '../src/lib/voting';
import type { GameSubmission, RoleId } from '../src/types';

test('each of the 24 branches carries its own outcome, reference or reflection, and valid scenario mapping', () => {
  const topics = new Set(DEFAULT_TOPICS.map((t) => t.id));
  const studies = new Set(CANDIDATE_ARTICLES.map((c) => c.id));
  expect(topics.size).toBe(15);
  expect(studies.size).toBe(36);
  expect(new Set(CANDIDATE_ARTICLES.map((c) => c.pmid)).size).toBe(36);
  for (const article of CANDIDATE_ARTICLES) {
    expect(article.pubmedUrl).toBe('https://pubmed.ncbi.nlm.nih.gov/' + article.pmid + '/');
    expect(topics.has(article.topicId)).toBe(true);
  }
  expect(WORKDAY_SCENES.map((s) => s.time)).toEqual(['07:40', '10:15', '12:15', '15:35']);
  const visited = new Set<string>();
  const reflections: string[] = [];
  let previous = startDay('usk');
  for (const scene of WORKDAY_SCENES) {
    const choices = scene.getTurn1Choices(previous);
    let next = previous;
    for (const first of choices) {
      const afterFirst = applyChoice(previous, scene, first);
      for (const second of first.followUpChoices()) {
        visited.add(second.id);
        for (const id of [...first.topicIds, ...second.topicIds]) expect(topics.has(id)).toBe(true);
        if (scene.id === 'scene-dusk')
          expect(JSON.stringify([first, second])).not.toMatch(/Journal Club|\bJC\b/i);
        next = applyChoice(afterFirst, scene, second);
        const summary = buildWorkdayConsequences(next);
        expect(summary).toHaveLength(scene.stepNumber);
        expect(summary.slice(0, -1)).toEqual(buildWorkdayConsequences(previous));
        expect(summary.at(-1)?.candidateId).toBe(second.candidateId);
        expect(summary.at(-1)?.text).toContain(second.tradeoffNote);
        if (second.candidateId) expect(studies.has(second.candidateId)).toBe(true);
        else {
          reflections.push(second.id);
          expect(second.evidenceNote).toBeTruthy();
        }
        const vote = second.scenarioVote!;
        expect(SCENARIOS.find((s) => s.id === vote.scenarioId)?.options.map((o) => o.id)).toContain(
          vote.optionId,
        );
        expect(next.scenarioSignal[vote.scenarioId]).toBe(vote.optionId);
      }
    }
    previous = next;
  }
  expect(visited.size).toBe(24);
  expect(reflections).toEqual(['s3-t2-structured-pair', 's4-t2-pilot-follow']);
});

test('one topic can change scope at the cap, unchosen topics serialize to skip', () => {
  const ids = DEFAULT_TOPICS.map((t) => t.id);
  const picks = ids.reduce((selection, id) => toggleVote(selection, id, 'my_role'), {});
  expect(Object.keys(picks)).toEqual(ids.slice(0, 3));
  const updated = toggleVote(picks, ids[1], 'whole_team');
  expect(completeVotes(updated)[ids[1]]).toBe('whole_team');
  expect(Object.values(completeVotes(updated)).filter((v) => v === 'skip')).toHaveLength(12);
  expect(Object.keys(toggleVote(updated, ids[1], 'whole_team'))).toHaveLength(2);
});

test('role averages, missing groups, close results and real votes versus skips', () => {
  const topic = DEFAULT_TOPICS[0];
  const group = (role: RoleId, votes: number, total: number) =>
    Array.from({ length: total }, (_, n): GameSubmission => ({
      role,
      id: role + n,
      createdAt: '2026-12-01T10:00:00Z',
      scenarios: {},
      votes: { [topic.id]: n < votes ? 'whole_team' : 'skip' },
    }));
  const analyze = (...groups: GameSubmission[][]) => computeTopicAggregates([topic], groups.flat())[0];
  const two = [group('op_ssk', 4, 4), group('usk', 2, 4)];
  expect(analyze(...two)).toMatchObject({ bridge: false, focusRole: null, spreadPct: null });
  expect(analyze(...two, group('an_ssk', 1, 1))).toMatchObject({ bridge: false, focusRole: null });
  expect(analyze(...two, group('an_ssk', 3, 9))).toMatchObject({
    bridge: true,
    balancedRelevancePct: 61,
    totalVotes: 9,
    totalResponses: 17,
    focusRole: 'op_ssk',
    leadPct: 50,
  });
  expect(analyze(...two, group('an_ssk', 4, 4)).focusRole).toBeNull();
  expect(analyze(...two, group('an_ssk', 0, 3)).bridge).toBe(false);
  expect(recommendNextTopics([analyze(group('usk', 0, 12))])).toEqual([]);
  expect(analyze().balancedRelevancePct).toBeNull();
});

test('each duel topic has a unique illustration and prompt', () => {
  const cards = DEFAULT_TOPICS.map((t) => DUEL_CARDS[t.id]);
  expect(cards.map((c) => c.tile).sort((a, b) => a - b)).toEqual(Array.from({ length: 15 }, (_, i) => i));
  expect(new Set(cards.map((c) => c.title)).size).toBe(15);
  expect(cards.every((c) => c.question.endsWith('?'))).toBe(true);
});
