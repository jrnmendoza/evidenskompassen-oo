import type { Report } from '../lib/sync';

// Synthetic group totals. These never enter the database, local storage or an export.
function topic(op: number, an: number, usk: number) {
  const group = (votes: number) => ({ total: 12, votes, mine: votes >= 6 ? 3 : null });
  return {
    total: 36,
    votes: op + an + usk,
    roles: { op_ssk: group(op), an_ssk: group(an), usk: group(usk) },
  };
}
export const SAMPLE_REPORT: Report = {
  start: '',
  end: '',
  total: 36,
  counts: { op_ssk: 12, an_ssk: 12, usk: 12 },
  hasLegacy: false,
  topics: {
    'positioning-safety': topic(8, 5, 7),
    'workflow-roles': topic(5, 6, 6),
    'safe-surgery-handover': topic(4, 9, 3),
    'infection-implants': topic(9, 3, 3),
    'psych-safety': topic(3, 3, 3),
    'green-or-materials': { total: 36, votes: 6, roles: null },
  },
  dialogue: {
    '39164036': { chosen: 22, total: 32 },
    '38922824': { chosen: 7, total: 10 },
    '34275484': { chosen: 6, total: 32 },
  },
  angles: {
    'scen-positioning': { 'pos-roles': 14, 'pos-nerve-skin': 12, 'pos-ergo-materials': 10 },
    'scen-fasting-prep': { 'prep-fasting-thirst': 9, 'prep-ward-handover': 18, 'prep-pain-amputation': 9 },
    'scen-pediatric-team': { 'ped-calm-hypothermia': 12, 'ped-airway-safety': 6, 'ped-workflow-team': 18 },
  },
};
