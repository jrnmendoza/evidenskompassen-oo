import type { Report } from './sync';
import type { GameSubmission, RoleId, TopicCard } from '../types';

export interface RoleTopicStats {
  total: number;
  chosen: number;
  splitHidden?: boolean;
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
  balancedScore: number | null;
  balancedRelevancePct: number | null;
  minRoleRelevancePct: number | null;
  spreadPct: number | null;
  bridge: boolean;
  focusRole: RoleId | null;
  leadPct: number | null;
  hasPastArticle: boolean;
}

const ROLE_IDS: RoleId[] = ['op_ssk', 'an_ssk', 'usk'];

function emptyRoleStats(): RoleTopicStats {
  return {
    total: 0,
    chosen: 0,
    myRole: 0,
    wholeTeam: 0,
    skip: 0,
    relevancePct: null,
    directRolePct: null,
  };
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
        bucket.chosen++;
        if (choice === 'my_role') bucket.myRole++;
        else bucket.wholeTeam++;
      }
    }

    return summarize(topic, byRole, totalVotes, totalResponses);
  });
}

export function visibleTopics(topics: TopicCard[], report: Report): TopicAggregate[] {
  if (!report.counts || ROLE_IDS.some((id) => !(report.counts![id] >= MIN_GROUP_SIZE))) return [];
  return topics.flatMap((topic) => {
    const result = report.topics[topic.id];
    if (!result || result.votes < MIN_GROUP_SIZE || result.total - result.votes < MIN_GROUP_SIZE) return [];
    const byRole = { op_ssk: emptyRoleStats(), an_ssk: emptyRoleStats(), usk: emptyRoleStats() };
    const roles = result.roles;
    if (
      roles &&
      ROLE_IDS.every(
        (id) => roles[id]?.votes >= MIN_GROUP_SIZE && roles[id].total - roles[id].votes >= MIN_GROUP_SIZE,
      )
    ) {
      for (const id of ROLE_IDS) {
        const { total, votes, mine } = roles[id];
        const show = mine !== null && mine >= MIN_GROUP_SIZE && votes - mine >= MIN_GROUP_SIZE;
        byRole[id] = {
          ...emptyRoleStats(),
          total,
          chosen: votes,
          skip: total - votes,
          myRole: show ? mine : 0,
          wholeTeam: show ? votes - mine : 0,
          splitHidden: !show,
        };
      }
    }
    return [summarize(topic, byRole, result.votes, result.total)];
  });
}

function summarize(
  topic: TopicCard,
  byRole: TopicAggregate['byRole'],
  totalVotes: number,
  totalResponses: number,
): TopicAggregate {
  // Only explicit answers enter a denominator. Round after ranking and comparison.
  const scores = ROLE_IDS.flatMap((id) => {
    const b = byRole[id];
    if (b.total === 0) return [];
    const score = (b.chosen * 100) / b.total;
    b.relevancePct = Math.round(score);
    b.directRolePct = b.splitHidden ? null : Math.round((b.myRole * 100) / b.total);
    return [{ id, score }];
  }).sort((a, b) => b.score - a.score);
  const complete = ROLE_IDS.every((id) => byRole[id].total >= MIN_GROUP_SIZE);
  const min = scores.length === ROLE_IDS.length ? scores[2].score : null;
  const lead = complete ? scores[0].score - scores[1].score : null;
  const balancedScore = scores.length ? scores.reduce((sum, s) => sum + s.score, 0) / scores.length : null;
  return {
    topic,
    byRole,
    totalVotes,
    totalResponses,
    balancedScore,
    balancedRelevancePct: balancedScore === null ? null : Math.round(balancedScore),
    minRoleRelevancePct: min === null ? null : Math.round(min),
    spreadPct: min === null ? null : Math.round(scores[0].score - min),
    bridge: complete && ROLE_IDS.every((id) => byRole[id].chosen * 3 >= byRole[id].total),
    focusRole: lead !== null && lead >= ROLE_LEAD ? scores[0].id : null,
    leadPct: lead === null ? null : Math.round(lead),
    hasPastArticle: topic.relatedArticleIds.length > 0,
  };
}

export function byVotes(a: TopicAggregate, b: TopicAggregate) {
  return b.totalVotes - a.totalVotes;
}

// If a tied block contains a suppressed breakdown, never favour the visible role scores.
export function planMeetings(aggregates: TopicAggregate[]) {
  const ranked = aggregates.filter((a) => a.totalVotes > 0);
  const masked = new Set(ranked.filter((r) => r.balancedScore === null).map((r) => r.totalVotes));
  function compare(a: TopicAggregate, b: TopicAggregate) {
    if (a.totalVotes !== b.totalVotes) return byVotes(a, b);
    if (masked.has(a.totalVotes)) return 0;
    const diff = b.balancedScore! - a.balancedScore!;
    return Math.abs(diff) < 1e-10 ? 0 : diff;
  }
  ranked.sort(compare);
  const cutoff = ranked[1];
  if (!cutoff) return { shortlist: ranked, runoff: [] };
  const shortlist = ranked.filter((row) => compare(row, cutoff) <= 0);
  return {
    shortlist,
    runoff: shortlist.length > 2 ? shortlist.filter((row) => compare(row, cutoff) === 0) : [],
  };
}
export function recommendNextTopics(rows: TopicAggregate[]) {
  return planMeetings(rows).shortlist;
}
