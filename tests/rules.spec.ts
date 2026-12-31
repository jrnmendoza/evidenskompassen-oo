import { shuffled } from '../src/lib/shuffle';
import { DUEL_CARDS } from '../src/data/duelCards';
import { test, expect } from '@playwright/test';
import { WORKDAY_SCENES, buildWorkdayConsequences } from '../src/data/dialogueCampaign';
import { CANDIDATE_ARTICLES, getCandidate, LEADS } from '../src/data/candidates';
import { LEGACY_SCENARIOS as SCENARIOS } from '../src/data/scenarios';
import { DEFAULT_TOPICS, ORIGIN_LABELS, originLabel } from '../src/data/topics';
import { SAMPLE_REPORT } from '../src/data/sampleResponses';
import {
  planMeetings,
  visibleTopics,
  computeTopicAggregates,
  recommendNextTopics,
} from '../src/lib/analytics';
import { startDay, applyChoice } from '../src/lib/workday';
import { toggleVote, completeVotes } from '../src/lib/voting';
import { PAST_ARTICLES } from '../src/data/articles';
import type { GameSubmission, RoleId, TopicOrigin } from '../src/types';

test('all shared endings preserve their own matching research and scope notes without inferring answers', () => {
  const topics = new Set(DEFAULT_TOPICS.map((t) => t.id));
  const studies = new Set(CANDIDATE_ARTICLES.map((c) => c.id));
  expect(topics.size).toBe(15);
  expect(studies.size).toBe(103);
  expect(new Set(CANDIDATE_ARTICLES.map((c) => c.pmid)).size).toBe(103);
  for (const article of CANDIDATE_ARTICLES) {
    expect(article.id).toBe('cand-' + article.pmid);
    expect(article.pubmedUrl).toBe('https://pubmed.ncbi.nlm.nih.gov/' + article.pmid + '/');
    expect(topics.has(article.topicId) || article.topicId === 'safeguarding').toBe(true);
  }
  expect(WORKDAY_SCENES.map((s) => s.time)).toEqual(['07:40', '10:15', '12:15', '15:35']);
  const visited = new Set<string>();
  let previous = startDay('usk');
  for (const scene of WORKDAY_SCENES) {
    const choices = scene.getTurn1Choices(previous).filter((c) => !c.exclusiveRole);
    expect(choices).toHaveLength(3);
    let next = previous;
    for (const first of choices) {
      const afterFirst = applyChoice(previous, scene, first);
      const endings = first.followUpChoices();
      expect(endings).toHaveLength(2);
      for (const second of endings) {
        visited.add(second.id);
        for (const id of [...first.topicIds, ...second.topicIds]) expect(topics.has(id)).toBe(true);
        if (scene.id === 'scene-dusk')
          expect(JSON.stringify([first, second])).not.toMatch(/Journal Club|\bJC\b/i);
        next = applyChoice(afterFirst, scene, second);
        const summary = buildWorkdayConsequences(next);
        expect(summary).toHaveLength(scene.stepNumber);
        expect(summary.slice(0, -1)).toEqual(buildWorkdayConsequences(previous));
        expect(summary.at(-1)?.choice).toEqual(second);
        expect(second.evidenceNote.trim()).not.toBe('');
        for (const id of [second.candidateId, ...(second.companionId ? [second.companionId] : [])]) {
          expect(studies.has(id), second.id).toBe(true);
          const article = getCandidate(id);
          expect(second.topicIds, second.id).toContain(article.topicId);
          expect(article.focus).toBeTruthy();
          expect(article.swedishSummary.trim()).not.toBe('');
          expect(article.discussionPrompt.trim()).not.toBe('');
        }
        expect(second.companionId).not.toBe(second.candidateId);
        expect(second).not.toHaveProperty('scenarioVote');
        expect(next).not.toHaveProperty('scenarioSignal');
      }
    }
    previous = next;
  }
  expect(visited.size).toBe(24);
});

test('each possible four-scene route keeps the articles from the chosen branches, in order', () => {
  let routes = [{ day: startDay('an_ssk'), selected: [] as string[] }];
  for (const scene of WORKDAY_SCENES) {
    routes = routes.flatMap(({ day, selected }) =>
      scene.getTurn1Choices(day).flatMap((first) => {
        const afterFirst = applyChoice(day, scene, first);
        return first.followUpChoices().map((second) => ({
          day: applyChoice(afterFirst, scene, second),
          selected: [...selected, second.candidateId],
        }));
      }),
    );
  }
  expect(routes).toHaveLength(2304);
  for (const { day, selected } of routes) {
    expect(buildWorkdayConsequences(day).map(({ choice }) => choice.candidateId)).toEqual(selected);
  }
});

test('each of the nine legacy clinical answers keeps its ballot ID and its own verified article', () => {
  const papers: Record<string, string> = {
    'pos-roles': '38888365',
    'pos-nerve-skin': '33314605',
    'pos-ergo-materials': '32501251',
    'prep-fasting-thirst': '41257406',
    'prep-ward-handover': '22773891',
    'prep-pain-amputation': '41089633',
    'ped-calm-hypothermia': '41612559',
    'ped-airway-safety': '27101501',
    'ped-workflow-team': '35876723',
  };
  expect(SCENARIOS.map((s) => s.id)).toEqual([
    'scen-positioning',
    'scen-fasting-prep',
    'scen-pediatric-team',
  ]);
  expect(SCENARIOS.flatMap((s) => s.options.map((o) => o.id))).toEqual(Object.keys(papers));
  for (const scenario of SCENARIOS) {
    expect(scenario.options).toHaveLength(3);
    for (const answer of scenario.options) {
      const article = getCandidate(answer.candidateId);
      expect(article.pmid).toBe(papers[answer.id]);
      expect(article.pubmedUrl).toBe('https://pubmed.ncbi.nlm.nih.gov/' + papers[answer.id] + '/');
      expect(article.swedishSummary.trim()).not.toBe('');
      expect(article.discussionPrompt.trim()).not.toBe('');
      expect(answer.evidenceNote.trim()).not.toBe('');
      const examples = Object.values(answer.examples);
      expect(new Set(examples).size).toBe(3);
      expect(examples.every((v) => v.trim().length > 0)).toBe(true);
      if (answer.companionId) {
        expect(answer.companionId).not.toBe(answer.candidateId);
        expect(getCandidate(answer.companionId).focus).toBeTruthy();
      }
    }
  }
});

test('cards toggle at the cap, unchosen topics serialize to skip', () => {
  const ids = DEFAULT_TOPICS.map((t) => t.id);
  const picks = ids.reduce((selection, id) => toggleVote(selection, id), {});
  expect(Object.keys(picks)).toEqual(ids.slice(0, 3));
  expect(completeVotes(picks)[ids[1]]).toBe('selected');
  expect(Object.values(completeVotes(picks)).filter((v) => v === 'skip')).toHaveLength(12);
  expect(Object.keys(toggleVote(picks, ids[1]))).toEqual([ids[0], ids[2]]);
});

test('role averages, missing groups, close results and real votes versus skips', () => {
  const topic = DEFAULT_TOPICS[0];
  const group = (role: RoleId, votes: number, total: number) =>
    Array.from({ length: total }, (_, n): GameSubmission => ({
      role,
      id: role + n,
      createdAt: '2026-12-01T10:00:00Z',
      scenarios: {},
      votes: { [topic.id]: n < votes ? (['whole_team', 'my_role', 'selected'] as const)[n % 3] : 'skip' },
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

// Reviewed in docs/amnesbakgrund.md. Change a source there and here, never only on the card.
const documentedOrigins: Record<string, TopicOrigin> = {
  'fasting-thirst-prep': 'omvardnadsrad',
  'positioning-safety': 'both_forums',
  'amputation-gabapentin': 'omvardnadsrad',
  'perioperative-hypothermia': 'omvardnadsrad',
  'catheter-bladder-safety': 'omvardnadsrad',
  'safe-surgery-handover': 'omvardnadsrad',
  'pediatric-ortho': 'both_forums',
  'infection-implants': 'omvardnadsrad',
  'workflow-roles': 'apt_unit',
  'psych-safety': 'both_forums',
  'green-or-materials': 'past_jc',
  'ergonomics-radiation': 'past_jc',
  'supervision-rotation': 'apt_unit',
  'recovery-oncall': 'apt_unit',
  'geriatric-delirium': 'past_jc',
};

test('all 15 topics keep their id and documented source', () => {
  expect(Object.fromEntries(DEFAULT_TOPICS.map((t) => [t.id, t.origin]))).toEqual(documentedOrigins);
  expect(DEFAULT_TOPICS).toHaveLength(15);
  expect(ORIGIN_LABELS).toMatchObject({
    omvardnadsrad: 'Tema från Omvårdnadsrådet',
    both_forums: 'Tema från Omvårdnadsrådet & APT',
    apt_unit: 'Tema från APT & professionsmöten',
    past_jc: 'Tema från tidigare Journal Club',
  });
  // Only documented dates: a period for the meeting notes, day and month for Journal Club.
  const shown = Object.fromEntries(DEFAULT_TOPICS.map((t) => [t.id, originLabel(t)]));
  expect(shown).toMatchObject({
    'green-or-materials': 'Tema från tidigare Journal Club, 22 sep',
    'ergonomics-radiation': 'Tema från tidigare Journal Club, 19 maj',
    'geriatric-delirium': 'Tema från tidigare Journal Club, 29 apr och 16 sep',
  });
  for (const t of DEFAULT_TOPICS.filter((t) => t.origin !== 'past_jc'))
    expect(shown[t.id]).toBe(ORIGIN_LABELS[t.origin] + ' 2025–2026');
  // A topic credited to an earlier Journal Club must point to the article that was discussed.
  for (const t of DEFAULT_TOPICS.filter((t) => t.origin === 'past_jc'))
    expect(PAST_ARTICLES.some((a) => t.relatedArticleIds.includes(a.id) && a.topicIds.includes(t.id))).toBe(
      true,
    );
});

test('every background is comparable in length and form, neutral and free from local findings', () => {
  const words = DEFAULT_TOPICS.map((t) => t.whyNow.split(/\s+/).length);
  expect(Math.min(...words)).toBeGreaterThanOrEqual(15);
  expect(Math.max(...words)).toBeLessThanOrEqual(30);
  expect(Math.max(...words) / Math.min(...words)).toBeLessThan(1.4);
  const loaded =
    /allvarlig|akut|viktigt ämne|växande|visar tydligt|måste|\bborde\b|\bbör\b|\bfara|kris|hos oss|på vår enhet|\bvi\b|SBAR|PPM|avvikelse|enkät|\d|procent|!/i;
  const roles = /sjuksköterska|undersköterska|-ssk|\bUSK\b/i;
  for (const t of DEFAULT_TOPICS) {
    expect(t.whyNow, t.id).toMatch(/^[^.?]+\. [^.?]+\?$/);
    expect(t.whyNow, t.id).not.toMatch(loaded);
    expect(t.whyNow, t.id).not.toMatch(roles);
    expect(t.whyNow.toLowerCase(), t.id).not.toContain(t.title.toLowerCase());
  }
  expect(new Set(DEFAULT_TOPICS.map((t) => t.whyNow)).size).toBe(15);
});

test('all questions have a designated matching lead and related literature stays discoverable', () => {
  for (const { id } of DEFAULT_TOPICS) {
    expect(CANDIDATE_ARTICLES.find((p) => p.topicId === id)?.pmid).toBe(LEADS[id]);
  }
  expect(LEADS['geriatric-delirium']).toBe('40824357');
  expect(LEADS['pediatric-ortho']).toBe('40319229');
  expect(LEADS['workflow-roles']).toBe('34275484');
  expect(LEADS['supervision-rotation']).toBe('38187220');
  expect(LEADS['catheter-bladder-safety']).toBe('36224550');
  expect(CANDIDATE_ARTICLES.find((p) => p.pmid === '40410101')?.topicId).toBe('fasting-thirst-prep');
});
test('unrounded tiebreak, protected cells and all ties at the second meeting', () => {
  const [a, b, c, ...rest] = visibleTopics(DEFAULT_TOPICS, SAMPLE_REPORT);
  const one = { ...a, totalVotes: 20 };
  const two = { ...b, totalVotes: 15, balancedScore: 40.1 };
  const three = { ...c, totalVotes: 15, balancedScore: 40.2 };
  expect(planMeetings([one, two, three]).shortlist).toEqual([one, three]);
  expect(planMeetings([one, two, { ...three, balancedScore: 40.1 }]).runoff.length).toBe(2);
  expect(planMeetings([one, two, { ...three, balancedScore: null }]).shortlist.length).toBe(3);
  expect(planMeetings([two, { ...two }, { ...two }]).runoff.length).toBe(3);
  expect(rest.some((row) => row.balancedScore === null)).toBe(true);
  expect(visibleTopics(DEFAULT_TOPICS, { ...SAMPLE_REPORT, counts: null })).toHaveLength(0);
});

test('each profession gets its own action for all 36 shared choices, with the same decisions and evidence', () => {
  const versions = (['op_ssk', 'an_ssk', 'usk'] as const).map((role) =>
    WORKDAY_SCENES.flatMap((scene) =>
      scene
        .getTurn1Choices(startDay(role))
        .filter((c) => !c.exclusiveRole)
        .flatMap((first) => {
          const follow = first.followUpChoices();
          expect(follow[0].firstArticleId).toBe(follow[1].firstArticleId);
          expect(first.topicIds).toContain(getCandidate(follow[0].firstArticleId).topicId);
          return [first, ...follow].map(({ id, label, action, deltas, ...rest }) => ({
            id,
            label,
            action,
            deltas,
            readings: 'candidateId' in rest ? [rest.candidateId, rest.companionId, rest.firstArticleId] : [],
          }));
        }),
    ),
  );
  expect(versions[0]).toHaveLength(36);
  expect(new Set(versions[0].map((v) => v.id)).size).toBe(36);
  for (let i = 0; i < 36; i++) {
    const actions = versions.map((list) => list[i].action);
    expect(new Set(actions).size, versions[0][i].id).toBe(3);
    expect(actions.every((v) => v.trim().length > 0)).toBe(true);
    const common = versions.map((list) => ({ ...list[i], action: undefined }));
    expect(common[1]).toEqual(common[0]);
    expect(common[2]).toEqual(common[0]);
  }
});

test('both decisions keep their specific readings when the topic changes', () => {
  const routes = WORKDAY_SCENES.flatMap((s) =>
    s
      .getTurn1Choices(startDay('usk'))
      .filter((c) => !c.exclusiveRole)
      .map((first) => {
        const [a, b] = first.followUpChoices();
        return [a.firstArticleId, a.candidateId, b.candidateId].map((id) => getCandidate(id).pmid);
      }),
  );
  expect(routes).toEqual([
    ['32501251', '39164036', '39164036'],
    ['31097486', '25867040', '21633269'],
    ['34106289', '40159991', '34106289'],
    ['35876723', '34299991', '35075716'],
    ['35876723', '35876723', '35876723'],
    ['34299991', '40767307', '37058987'],
    ['35777184', '40503604', '37452720'],
    ['28437261', '38187220', '34275484'],
    ['40503604', '39189845', '35777184'],
    ['33648740', '41089633', '41089633'],
    ['33648740', '35896350', '41089633'],
    ['38581363', '41089633', '41089633'],
  ]);
});

test('role-specific decisions are disjoint and keep the right primary paper and opening reading', () => {
  const expected = {
    op_ssk: [
      ['38600519', '24908834'],
      ['38922824', '34275484'],
    ],
    an_ssk: [
      ['25867040', '40190900'],
      ['28437261', '35045998'],
    ],
    usk: [
      ['37303377', '19719811'],
      ['21098628', '25435809'],
    ],
  };
  const ids = new Set<string>();
  const papers = new Set<string>();
  for (const role of ['op_ssk', 'an_ssk', 'usk'] as const) {
    for (const [index, scene] of WORKDAY_SCENES.entries()) {
      const day = startDay(role);
      const choices = scene.getTurn1Choices(day);
      const exclusive = choices.filter((c) => c.exclusiveRole);
      if (index === 1 || index === 3) {
        expect(exclusive).toHaveLength(0);
        continue;
      }
      expect(exclusive).toHaveLength(1);
      const [opening] = exclusive;
      expect(choices[3]).toBe(opening);
      expect(opening.exclusiveRole).toBe(role);
      ids.add(opening.id);
      const endings = opening.followUpChoices();
      const pmids = expected[role][index / 2];
      expect(endings.map((c) => getCandidate(c.candidateId).pmid)).toEqual(pmids);
      for (const end of endings) {
        ids.add(end.id);
        const study = getCandidate(end.candidateId);
        papers.add(study.pmid);
        expect(study.primaryRoles).toContain(role);
        expect(end.topicIds).toContain(study.topicId);
        expect(DEFAULT_TOPICS.some((t) => t.id === study.topicId)).toBe(true);
        expect(getCandidate(end.firstArticleId).pmid).toBe(pmids[0]);
        expect(opening.topicIds).toContain(getCandidate(end.firstArticleId).topicId);
        expect(
          [end.evidenceNote, end.action, end.tradeoffNote, study.focus, study.swedishSummary].every((t) =>
            t?.trim(),
          ),
        ).toBe(true);
        const result = applyChoice(applyChoice(day, scene, opening), scene, end);
        expect(buildWorkdayConsequences(result)[0].choice).toEqual(end);
      }
    }
  }
  expect(ids.size).toBe(18);
  expect(papers.size).toBe(12);
});

test('each profession-specific option can appear in any position without changing the source order', () => {
  for (const role of ['op_ssk', 'an_ssk', 'usk'] as const) {
    for (const scene of [WORKDAY_SCENES[0], WORKDAY_SCENES[2]]) {
      const options = scene.getTurn1Choices(startDay(role));
      const original = [...options];
      for (let position = 0; position < options.length; position++) {
        const draws = [position / options.length];
        const order = shuffled(options, () => draws.shift() ?? 0.99);
        expect(order[position].exclusiveRole).toBe(role);
        expect(options).toEqual(original);
      }
    }
  }
});
