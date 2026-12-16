import { getCandidate, LEADS } from '../data/candidates';
import { SCENARIOS } from '../data/scenarios';
import type { Report } from './sync';

export type ReadingData = Pick<Report, 'angles' | 'dialogue' | 'total'>;

const number = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 2 });
export const points = (value: number) => number.format(value);

// Rank only the three papers attached to this topic's clinical question.
// The report has already applied the visibility rules for this audience.
export function rankReadings(topic: string, data: ReadingData) {
  const question = SCENARIOS.find((q) => q.topicId === topic);
  if (!question) return [];
  const answers = data.angles[question.id];
  const clinicalTotal = question.options.reduce((n, o) => n + (answers?.[o.id] ?? 0), 0);

  // A single round can link several papers. Never sum their denominators.
  // Older reports may have a smaller denominator for role-specific branches.
  const rounds = Math.min(
    data.total,
    Math.max(
      0,
      ...question.options.map((o) => {
        const counts = data.dialogue?.[o.id];
        return counts?.chosen ? counts.total : 0;
      }),
    ),
  );
  const dialogueLimit = data.total ? (5 * rounds) / data.total : 0;
  const weights = { dialogue: dialogueLimit, angles: 85 - dialogueLimit, editorial: 15 };

  return question.options
    .map((option) => {
      const study = getCandidate(option.candidateId);
      const chosen = answers?.[option.id] ?? 0;
      const majority = chosen * 2 > clinicalTotal;
      const angles = clinicalTotal ? (weights.angles * chosen) / clinicalTotal : 0;
      const matches = data.dialogue?.[option.id]?.chosen ?? 0;
      const dialogue = data.total ? (5 * matches) / data.total : 0;
      const preferred = study.pmid === LEADS[topic];
      // Preserve the relative editorial criteria on a 15-point scale.
      const synthesis = /systematisk|metaanalys|randomiserad/i.test(study.studyType);
      const editorial =
        (preferred ? 7.5 : 0) + (synthesis ? 3.75 : 0) + (study.primaryRoles.length === 3 ? 3.75 : 0);
      return {
        study,
        label: option.label,
        weights,
        rounds,
        matches,
        chosen,
        clinicalTotal,
        majority,
        preferred,
        dialogue,
        angles,
        editorial,
        score: dialogue + angles + editorial,
      };
    })
    .sort((a, b) => {
      if (a.majority !== b.majority) return a.majority ? -1 : 1;
      const diff = b.score - a.score;
      if (Math.abs(diff) > 1e-9) return diff;
      return (
        Number(b.preferred) - Number(a.preferred) ||
        b.study.year - a.study.year ||
        a.study.pmid.localeCompare(b.study.pmid)
      );
    });
}
