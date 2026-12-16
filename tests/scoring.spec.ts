import { test, expect } from '@playwright/test';
import { rankReadings } from '../src/lib/readings';
import { SCENARIOS } from '../src/data/scenarios';

test('strict clinical majorities beat a higher score for every paper, even with full dialogue participation', () => {
  let overrides = 0;
  for (const q of SCENARIOS) {
    for (const favoured of q.options) {
      for (const challenger of q.options.filter((o) => o !== favoured)) {
        const mixed = rankReadings(q.topicId, {
          total: 100,
          angles: {
            [q.id]: {
              [favoured.id]: 51,
              [challenger.id]: 46,
              [q.options.find((o) => o !== favoured && o !== challenger)!.id]: 3,
            },
          },
          dialogue: { [challenger.id]: { chosen: 97, total: 100 } },
        });
        expect(mixed[0].study.pmid).toBe(favoured.id);
        expect(mixed[0].majority).toBe(true);
        if (mixed[0].score < mixed[1].score) overrides++;
      }
    }
  }
  expect(overrides).toBeGreaterThan(0);
});

test('all 90 direct 10/6/4 orderings favour the clinical leader without invoking a majority', () => {
  for (const q of SCENARIOS)
    for (const first of q.options)
      for (const second of q.options.filter((o) => o !== first)) {
        const third = q.options.find((o) => o !== first && o !== second)!;
        const [winner] = rankReadings(q.topicId, {
          total: 20,
          angles: { [q.id]: { [first.id]: 10, [second.id]: 6, [third.id]: 4 } },
        });
        expect(winner.study.pmid).toBe(first.id);
        expect(winner.majority).toBe(false);
        expect(winner.weights).toEqual({ angles: 85, dialogue: 0, editorial: 15 });
      }
});

test('dialogue points scale with the period and overlapping matches never count as extra participants', () => {
  const q = SCENARIOS.find((s) => s.topicId === 'workflow-roles')!;
  const [a, b, c] = q.options;
  for (const n of [1, 4, 10, 20]) {
    const ranked = rankReadings(q.topicId, {
      total: 20,
      angles: { [q.id]: { [a.id]: 6, [b.id]: 6, [c.id]: 8 } },
      dialogue: {
        [a.id]: { total: n, chosen: n },
        [b.id]: { total: n, chosen: 1 },
      },
    });
    expect(ranked[0].weights).toEqual({ angles: 85 - n / 4, dialogue: n / 4, editorial: 15 });
    expect(ranked.find((r) => r.study.pmid === b.id)?.dialogue).toBe(0.25);
    expect(ranked.reduce((n, r) => n + r.angles, 0)).toBeCloseTo(85 - n / 4);
  }
  const hidden = rankReadings(q.topicId, {
    total: 20,
    angles: {},
    dialogue: { [a.id]: { chosen: 0, total: 10 }, '41089633': { chosen: 10, total: 10 } },
  });
  expect(hidden[0].weights.dialogue).toBe(0);
  expect(hidden[0].clinicalTotal).toBe(0);
  expect(hidden[0].preferred).toBe(true);
});

test('exactly half can lose on points but one more answer guarantees the recommendation', () => {
  const choose = (n: number) =>
    rankReadings('positioning-safety', {
      total: 100,
      angles: { 'angle-positioning-safety': { '33314605': 97 - n, '21841719': n, '27091274': 3 } },
    });
  expect(choose(50)[0].study.pmid).toBe('33314605');
  const [winner, runnerUp] = choose(51);
  expect(winner.study.pmid).toBe('21841719');
  expect(winner.score).toBeLessThan(runnerUp.score);
});
