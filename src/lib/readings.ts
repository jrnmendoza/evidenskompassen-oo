import { getCandidatesForTopic, LEADS } from '../data/candidates';
import { SCENARIOS, eligibleIds } from '../data/scenarios';
import type { Report } from './sync';

export type ReadingData = Pick<Report, 'angles' | 'dialogue'>;

// Apply only AFTER topic selection. A missing source contributes no points.
// Server reports already enforce the visibility rules for their respective audience.
export function rankReadings(topic: string, data: ReadingData) {
  const studies = getCandidatesForTopic(topic).filter((study) => eligibleIds.has(study.pmid));
  const lead = LEADS[topic];
  const clinical = new Map<string, number>();
  for (const question of SCENARIOS) {
    const answers = data.angles[question.id];
    if (!answers) continue;
    const total = question.options.reduce((n, o) => n + (answers[o.id] ?? 0), 0);
    if (!total) continue;
    for (const opt of question.options) {
      clinical.set(opt.candidateId, (answers[opt.id] ?? 0) / total);
    }
  }
  // Only a visible, positive dialogue signal for this topic changes its weights.
  const hasDialogue = studies.some(({ pmid }) => (data.dialogue?.[pmid]?.chosen ?? 0) > 0);
  const weights = hasDialogue
    ? { dialogue: 20, angles: 60, editorial: 20 }
    : { dialogue: 0, angles: 75, editorial: 25 };
  return studies
    .map((study) => {
      const counts = data.dialogue?.[study.pmid];
      const dialogue = counts?.total ? (weights.dialogue * counts.chosen) / counts.total : 0;
      const angles = weights.angles * (clinical.get(study.id) ?? 0);
      const preferred = study.pmid === lead;
      // Transparent editorial heuristic, not a formal appraisal of evidence certainty.
      const synthesis = /systematisk|metaanalys|randomiserad/i.test(study.studyType);
      const base = (preferred ? 10 : 0) + (synthesis ? 5 : 0) + (study.primaryRoles.length === 3 ? 5 : 0);
      const editorial = (base * weights.editorial) / 20;
      return { study, weights, preferred, dialogue, angles, editorial, score: dialogue + angles + editorial };
    })
    .sort((a, b) => {
      const diff = b.score - a.score;
      if (Math.abs(diff) > 1e-9) return diff;
      return (
        Number(b.preferred) - Number(a.preferred) ||
        b.study.year - a.study.year ||
        a.study.pmid.localeCompare(b.study.pmid)
      );
    });
}
