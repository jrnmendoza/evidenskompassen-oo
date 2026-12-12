import { completeVotes } from '../lib/voting';
import type { GameSubmission, RoleId } from '../types';

// Isolated preview, with the same three-vote budget as a real round.
const examples: [RoleId, string, string, string][] = [
  ['op_ssk', 'positioning-safety', 'infection-implants', 'safe-surgery-handover'],
  ['op_ssk', 'positioning-safety', 'infection-implants', 'workflow-roles'],
  ['op_ssk', 'infection-implants', 'psych-safety', 'workflow-roles'],
  ['an_ssk', 'fasting-thirst-prep', 'safe-surgery-handover', 'positioning-safety'],
  ['an_ssk', 'fasting-thirst-prep', 'pediatric-ortho', 'workflow-roles'],
  ['an_ssk', 'perioperative-hypothermia', 'psych-safety', 'safe-surgery-handover'],
  ['usk', 'ergonomics-radiation', 'positioning-safety', 'workflow-roles'],
  ['usk', 'green-or-materials', 'positioning-safety', 'recovery-oncall'],
  ['usk', 'ergonomics-radiation', 'supervision-rotation', 'workflow-roles'],
];

export const SAMPLE_SUBMISSIONS: GameSubmission[] = examples.map(([role, first, second, third], i) => ({
  id: 'sample-' + i,
  role,
  source: 'sample',
  createdAt: '2026-12-02T09:00:00Z',
  votes: completeVotes({ [first]: 'my_role', [second]: 'whole_team', [third]: 'whole_team' }),
  scenarios: {
    'scen-positioning': ['pos-roles', 'pos-nerve-skin', 'pos-ergo-materials'][i % 3],
    'scen-fasting-prep': i < 4 ? 'prep-fasting-thirst' : 'prep-ward-handover',
    'scen-pediatric-team': i % 2 ? 'ped-workflow-team' : 'ped-calm-hypothermia',
  },
}));
