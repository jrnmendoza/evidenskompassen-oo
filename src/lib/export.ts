import type { GameSubmission, TopicCard } from '../types';
import { computeTopicAggregates } from './analytics';

export function exportSummaryCsv(
  topics: TopicCard[],
  submissions: GameSubmission[],
): void {
  const aggregates = computeTopicAggregates(topics, submissions);
  const headers = [
    'Ämne',
    'Status',
    'Totalt antal svar',
    'Balanserad relevans (%)',
    'Op-ssk relevans (%)',
    'Op-ssk direkt min roll (%)',
    'An-ssk relevans (%)',
    'An-ssk direkt min roll (%)',
    'USK relevans (%)',
    'USK direkt min roll (%)',
    'Spridning mellan roller (%)',
    'Tidigare JC-artikel',
  ];

  const originLabels: Record<TopicCard['origin'], string> = {
    omvardnadsrad: 'Omvårdnadsråd / SBAR',
    both_forums: 'Omvårdnadsråd + APT',
    apt_unit: 'APT & Arbetsmiljö',
    past_jc: 'Tidigare i JC',
    frontier: 'Framtidsspår',
  };

  const rows = aggregates.map((agg) => [
    escapeCsv(agg.topic.title),
    escapeCsv(originLabels[agg.topic.origin]),
    agg.totalVotes,
    agg.balancedRelevancePct,
    agg.byRole.op_ssk.relevancePct ?? '',
    agg.byRole.op_ssk.directRolePct ?? '',
    agg.byRole.an_ssk.relevancePct ?? '',
    agg.byRole.an_ssk.directRolePct ?? '',
    agg.byRole.usk.relevancePct ?? '',
    agg.byRole.usk.directRolePct ?? '',
    agg.spreadPct,
    agg.hasPastArticle ? 'Ja' : 'Nej',
  ]);

  // UTF-8 BOM so Swedish characters ÅÄÖ open cleanly in Excel
  const csv =
    '\uFEFF' +
    [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n');

  downloadBlob(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `oo-journal-club-relevans-${isoDate()}.csv`,
  );
}

export function exportRawJson(submissions: GameSubmission[]): void {
  const clean = submissions.map(({ id, role, votes, scenarios, createdAt }) => ({
    id,
    role,
    votes,
    scenarios,
    createdAt,
  }));
  downloadBlob(
    new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' }),
    `oo-journal-club-svar-${isoDate()}.json`,
  );
}

function escapeCsv(value: string): string {
  if (value.includes(';') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function isoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
