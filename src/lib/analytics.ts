import type { GameSubmission, RoleId, ScenarioDilemma, TopicCard } from '../types';

export interface RoleTopicStats {
  total: number;
  myRole: number;
  wholeTeam: number;
  skip: number;
  /** 0-100: share of respondents in this role marking topic relevant (my_role or whole_team) */
  relevancePct: number | null;
  /** 0-100: share specifically marking "Viktigt för min roll" */
  directRolePct: number | null;
}

// Descriptive planning heuristics, not tests of statistical significance.
export const MIN_GROUP_SIZE = 3;
export const ROLE_LEAD = 25;

export interface TopicAggregate {
  topic: TopicCard;
  byRole: Record<RoleId, RoleTopicStats>;
  totalResponses: number;
  totalVotes: number;
  balancedRelevancePct: number | null;
  minRoleRelevancePct: number | null;
  spreadPct: number | null;
  bridge: boolean;
  focusRole: RoleId | null;
  leadPct: number | null;
  hasPastArticle: boolean;
}

export interface ScenarioAggregate {
  scenario: ScenarioDilemma;
  totalResponses: number;
  options: Array<{
    id: string;
    label: string;
    detail: string;
    focusTag: string;
    totalCount: number;
    byRole: Record<RoleId, number>;
    pctByRole: Record<RoleId, number | null>;
  }>;
}

const ROLE_IDS: RoleId[] = ['op_ssk', 'an_ssk', 'usk'];

function emptyRoleStats(): RoleTopicStats {
  return {
    total: 0,
    myRole: 0,
    wholeTeam: 0,
    skip: 0,
    relevancePct: null,
    directRolePct: null,
  };
}

export function countByRole(submissions: GameSubmission[]): Record<RoleId, number> {
  const counts: Record<RoleId, number> = { op_ssk: 0, an_ssk: 0, usk: 0 };
  for (const s of submissions) {
    if (s.role in counts) {
      counts[s.role] += 1;
    }
  }
  return counts;
}

export function computeTopicAggregates(topics: TopicCard[], submissions: GameSubmission[]): TopicAggregate[] {
  return topics.map((topic) => {
    const byRole: Record<RoleId, RoleTopicStats> = {
      op_ssk: emptyRoleStats(),
      an_ssk: emptyRoleStats(),
      usk: emptyRoleStats(),
    };

    let totalResponses = 0;
    let totalVotes = 0;
    for (const sub of submissions) {
      const choice = sub.votes[topic.id];
      const bucket = byRole[sub.role];
      if (!bucket || !['my_role', 'whole_team', 'skip'].includes(choice)) continue;
      bucket.total++;
      totalResponses++;
      if (choice === 'skip') bucket.skip++;
      else {
        totalVotes++;
        if (choice === 'my_role') bucket.myRole++;
        else bucket.wholeTeam++;
      }
    }

    // Only explicit answers enter a denominator. Round after ranking and comparison.
    const scores = ROLE_IDS.flatMap((id) => {
      const b = byRole[id];
      if (b.total === 0) return [];
      const score = ((b.myRole + b.wholeTeam) * 100) / b.total;
      b.relevancePct = Math.round(score);
      b.directRolePct = Math.round((b.myRole * 100) / b.total);
      return [{ id, score }];
    }).sort((a, b) => b.score - a.score);
    const complete = ROLE_IDS.every((id) => byRole[id].total >= MIN_GROUP_SIZE);
    const min = scores.length === ROLE_IDS.length ? scores[2].score : null;
    const lead = complete ? scores[0].score - scores[1].score : null;
    return {
      topic,
      byRole,
      totalVotes,
      totalResponses,
      balancedRelevancePct: scores.length
        ? Math.round(scores.reduce((sum, s) => sum + s.score, 0) / scores.length)
        : null,
      minRoleRelevancePct: min === null ? null : Math.round(min),
      spreadPct: min === null ? null : Math.round(scores[0].score - min),
      bridge:
        complete &&
        ROLE_IDS.every((id) => (byRole[id].myRole + byRole[id].wholeTeam) * 3 >= byRole[id].total),
      focusRole: lead !== null && lead >= ROLE_LEAD ? scores[0].id : null,
      leadPct: lead === null ? null : Math.round(lead),
      hasPastArticle: topic.relatedArticleIds.length > 0,
    };
  });
}

export function computeScenarioAggregates(
  scenarios: ScenarioDilemma[],
  submissions: GameSubmission[],
): ScenarioAggregate[] {
  return scenarios.map((scenario) => {
    const roleTotals: Record<RoleId, number> = { op_ssk: 0, an_ssk: 0, usk: 0 };
    const countsByOption: Record<string, Record<RoleId, number>> = {};

    for (const opt of scenario.options) {
      countsByOption[opt.id] = { op_ssk: 0, an_ssk: 0, usk: 0 };
    }

    let totalResponses = 0;
    for (const sub of submissions) {
      const picked = sub.scenarios[scenario.id];
      if (picked && Object.hasOwn(countsByOption, picked)) {
        countsByOption[picked][sub.role] += 1;
        roleTotals[sub.role] += 1;
        totalResponses += 1;
      }
    }

    return {
      scenario,
      totalResponses,
      options: scenario.options.map((opt) => {
        const byRole = countsByOption[opt.id];
        const totalCount = byRole.op_ssk + byRole.an_ssk + byRole.usk;
        const pctByRole: Record<RoleId, number | null> = {
          op_ssk: roleTotals.op_ssk > 0 ? Math.round((byRole.op_ssk / roleTotals.op_ssk) * 100) : null,
          an_ssk: roleTotals.an_ssk > 0 ? Math.round((byRole.an_ssk / roleTotals.an_ssk) * 100) : null,
          usk: roleTotals.usk > 0 ? Math.round((byRole.usk / roleTotals.usk) * 100) : null,
        };
        return {
          ...opt,
          totalCount,
          byRole,
          pctByRole,
        };
      }),
    };
  });
}

export function byVotes(a: TopicAggregate, b: TopicAggregate) {
  return b.totalVotes - a.totalVotes || (b.balancedRelevancePct ?? -1) - (a.balancedRelevancePct ?? -1);
}

export function recommendNextTopics(aggregates: TopicAggregate[]) {
  return aggregates
    .filter((a) => a.totalVotes > 0)
    .sort(byVotes)
    .slice(0, 3);
}
