import type { TopicCard } from '../types';
import type { TopicAggregate } from './analytics';
export function exportSummaryCsv(aggregates: TopicAggregate[], period: string): void {
  const headers = [
    'Insamlingsperiod',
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
    'Spridning mellan roller (procentenheter)',
    'Tidigare JC-artikel',
    'Antal röster',
    'Gemensamt för alla tre',
    'Särskilt intresse',
    'Op-ssk svar',
    'An-ssk svar',
    'USK svar',
  ];

  const originLabels: Record<TopicCard['origin'], string> = {
    omvardnadsrad: 'Omvårdnadsråd / SBAR',
    both_forums: 'Omvårdnadsråd + APT',
    apt_unit: 'APT & Arbetsmiljö',
    past_jc: 'Tidigare i JC',
    frontier: 'Framtidsspår',
  };

  const rows = aggregates.map((agg) => [
    escapeCsv(period),
    escapeCsv(agg.topic.title),
    escapeCsv(originLabels[agg.topic.origin]),
    agg.totalResponses,
    agg.balancedRelevancePct,
    agg.byRole.op_ssk.relevancePct ?? '',
    agg.byRole.op_ssk.directRolePct ?? '',
    agg.byRole.an_ssk.relevancePct ?? '',
    agg.byRole.an_ssk.directRolePct ?? '',
    agg.byRole.usk.relevancePct ?? '',
    agg.byRole.usk.directRolePct ?? '',
    agg.spreadPct,
    agg.hasPastArticle ? 'Ja' : 'Nej',
    agg.totalVotes,
    agg.leadPct === null ? '' : agg.bridge ? 'Ja' : 'Nej',
    agg.focusRole ?? '',
    agg.byRole.op_ssk.total || '',
    agg.byRole.an_ssk.total || '',
    agg.byRole.usk.total || '',
  ]);

  // UTF-8 BOM so Swedish characters ÅÄÖ open cleanly in Excel
  const csv = '\uFEFF' + [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n');

  downloadBlob(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `oo-journal-club-relevans-${isoDate()}.csv`,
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
