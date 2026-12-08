import type { PillarId, RoleMeta } from '../types';

export const ROLES: RoleMeta[] = [
  {
    id: 'op_ssk',
    label: 'Operationssjuksköterska',
    shortLabel: 'Op-ssk',
    summary: 'Sterilitet, instrumentering, implantat, uppdukning och kirurgiskt flöde.',
    color: '#0F6B6E',
    tint: '#E5F3F3',
    border: '#B9DFDF',
  },
  {
    id: 'an_ssk',
    label: 'Anestesisjuksköterska',
    shortLabel: 'An-ssk',
    summary: 'Anestesi, luftväg, hemodynamik, smärta och perioperativ patienttrygghet.',
    color: '#1F5693',
    tint: '#E7F0FA',
    border: '#BDD4EE',
  },
  {
    id: 'usk',
    label: 'Undersköterska',
    shortLabel: 'USK',
    summary: 'Positionering, patientomvårdnad, salstöd, logistik och teamflöde.',
    color: '#A85D16',
    tint: '#FBF0E4',
    border: '#EAD0B3',
  },
];

export const ROLE_MAP: Record<RoleMeta['id'], RoleMeta> = {
  op_ssk: ROLES[0],
  an_ssk: ROLES[1],
  usk: ROLES[2],
};

export const PILLAR_LABELS: Record<PillarId, string> = {
  team_culture: 'Team & kultur',
  vulnerable_patients: 'Sårbara patienter',
  ergonomics_recovery: 'Ergonomi & hållbarhet',
  green_or: 'Grön operation',
  clinical_safety: 'Klinisk säkerhet',
  learning_growth: 'Lärande & handledning',
};
