import type {
  GameSubmission,
  RoleId,
  ScenarioDilemma,
  TopicCard,
  VoteChoice,
} from '../types';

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

export type TopicCategory = 'bridge' | 'role_focus' | 'gap_priority' | 'balanced';

export interface TopicAggregate {
  topic: TopicCard;
  byRole: Record<RoleId, RoleTopicStats>;
  totalVotes: number;
  /** Equal-weighted average relevance across roles that have >=1 vote */
  balancedRelevancePct: number;
  /** Lowest relevance among roles that have >=1 vote — measures true cross-role consensus */
  minRoleRelevancePct: number;
  /** Highest relevance among roles */
  maxRoleRelevancePct: number;
  /** Role with strongest signal on this topic */
  topRole: RoleId | null;
  /** Difference between highest and lowest role */
  spreadPct: number;
  category: TopicCategory;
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

export function computeTopicAggregates(
  topics: TopicCard[],
  submissions: GameSubmission[],
): TopicAggregate[] {
  return topics.map((topic) => {
    const byRole: Record<RoleId, RoleTopicStats> = {
      op_ssk: emptyRoleStats(),
      an_ssk: emptyRoleStats(),
      usk: emptyRoleStats(),
    };

    let totalVotes = 0;

    for (const sub of submissions) {
      const choice: VoteChoice | undefined = sub.votes[topic.id];
      if (!choice) continue;
      const bucket = byRole[sub.role];
      if (!bucket) continue;
      bucket.total += 1;
      totalVotes += 1;
      if (choice === 'my_role') bucket.myRole += 1;
      else if (choice === 'whole_team') bucket.wholeTeam += 1;
      else bucket.skip += 1;
    }

    const activeScores: Array<{ role: RoleId; score: number }> = [];

    for (const roleId of ROLE_IDS) {
      const b = byRole[roleId];
      if (b.total > 0) {
        b.relevancePct = Math.round(((b.myRole + b.wholeTeam) / b.total) * 100);
        b.directRolePct = Math.round((b.myRole / b.total) * 100);
        activeScores.push({ role: roleId, score: b.relevancePct });
      }
    }

    const balancedRelevancePct =
      activeScores.length > 0
        ? Math.round(
            activeScores.reduce((sum, item) => sum + item.score, 0) /
              activeScores.length,
          )
        : 0;

    const minRoleRelevancePct =
      activeScores.length > 0
        ? Math.min(...activeScores.map((a) => a.score))
        : 0;

    const maxRoleRelevancePct =
      activeScores.length > 0
        ? Math.max(...activeScores.map((a) => a.score))
        : 0;

    const spreadPct = maxRoleRelevancePct - minRoleRelevancePct;

    let topRole: RoleId | null = null;
    if (activeScores.length > 0) {
      activeScores.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return (
          (byRole[b.role].directRolePct ?? 0) -
          (byRole[a.role].directRolePct ?? 0)
        );
      });
      topRole = activeScores[0].role;
    }

    const hasPastArticle = topic.relatedArticleIds.length > 0;

    let category: TopicCategory = 'balanced';
    if (activeScores.length >= 2 && minRoleRelevancePct >= 70 && balancedRelevancePct >= 80) {
      category = hasPastArticle ? 'bridge' : 'gap_priority';
    } else if (!hasPastArticle && balancedRelevancePct >= 65) {
      category = 'gap_priority';
    } else if (spreadPct >= 30 && maxRoleRelevancePct >= 67) {
      category = 'role_focus';
    }

    return {
      topic,
      byRole,
      totalVotes,
      balancedRelevancePct,
      minRoleRelevancePct,
      maxRoleRelevancePct,
      topRole,
      spreadPct,
      category,
      hasPastArticle,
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
      if (picked && countsByOption[picked]) {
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
          op_ssk:
            roleTotals.op_ssk > 0
              ? Math.round((byRole.op_ssk / roleTotals.op_ssk) * 100)
              : null,
          an_ssk:
            roleTotals.an_ssk > 0
              ? Math.round((byRole.an_ssk / roleTotals.an_ssk) * 100)
              : null,
          usk:
            roleTotals.usk > 0
              ? Math.round((byRole.usk / roleTotals.usk) * 100)
              : null,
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

export function recommendNextTopics(aggregates: TopicAggregate[]): TopicAggregate[] {
  return [...aggregates]
    .sort((a, b) => {
      // Prioritize high cross-role consensus + bonus for uncovered topics
      const scoreA =
        a.balancedRelevancePct * 0.65 +
        a.minRoleRelevancePct * 0.35 +
        (a.hasPastArticle ? 0 : 12);
      const scoreB =
        b.balancedRelevancePct * 0.65 +
        b.minRoleRelevancePct * 0.35 +
        (b.hasPastArticle ? 0 : 12);
      return scoreB - scoreA;
    })
    .slice(0, 3);
}
