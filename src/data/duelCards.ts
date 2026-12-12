import type { TopicCard } from '../types';

// Zero-based tiles in duels.webp. Keep the voting records and long titles independent of the card copy.
export const DUEL_CARDS: Record<string, { tile: number; title: string; question: string }> = {
  'fasting-thirst-prep': {
    tile: 0,
    title: 'Fasta och törst',
    question: 'Hur kan vi lindra törst och samordna fastan med avdelningen?',
  },
  'positioning-safety': {
    tile: 1,
    title: 'Positionering och tryckskador',
    question: 'Hur skyddar vi hud och nerver när patienten ligger länge?',
  },
  'amputation-gabapentin': {
    tile: 2,
    title: 'Smärta vid amputation',
    question: 'Vad vet vi om gabapentin före operation och fantomsmärta?',
  },
  'perioperative-hypothermia': {
    tile: 3,
    title: 'Värme under operation',
    question: 'Hur håller vi patienten varm under långa ingrepp?',
  },
  'catheter-bladder-safety': {
    tile: 4,
    title: 'KAD och blåskontroll',
    question: 'Hur upptäcker vi en knickad slang eller en överfylld blåsa i tid?',
  },
  'safe-surgery-handover': {
    tile: 5,
    title: 'Säker överlämning',
    question: 'Vad behöver vi märka och rapportera inför postop?',
  },
  'pediatric-ortho': {
    tile: 6,
    title: 'Barn på operation',
    question: 'Hur skapar vi trygghet för barn och föräldrar inför sövning?',
  },
  'infection-implants': {
    tile: 7,
    title: 'Hygien och smittrisk',
    question: 'Hur arbetar vi med rena instrument och säker hantering av cytostatika?',
  },
  'workflow-roles': {
    tile: 8,
    title: '1+1+1 och ute-teamet',
    question: 'Vem gör vad på sal vid byten och lunchavlösning?',
  },
  'psych-safety': {
    tile: 9,
    title: 'Att våga säga till',
    question: 'Vad gör det lättare att lyfta risker när tempot är högt?',
  },
  'green-or-materials': {
    tile: 10,
    title: 'Material och miljö',
    question: 'När fungerar flergångsmaterial lika bra som engångsartiklar?',
  },
  'ergonomics-radiation': {
    tile: 11,
    title: 'Ergonomi och strålskydd',
    question: 'Hur minskar vi belastningen från tunga galler och röntgenförkläden?',
  },
  'supervision-rotation': {
    tile: 12,
    title: 'Handledning på sal',
    question: 'Hur ger vi nya kollegor en trygg start vid rotation?',
  },
  'recovery-oncall': {
    tile: 13,
    title: 'Återhämtning efter jour',
    question: 'Hur får vi tillräcklig dygnsvila när sista ingreppet drar ut på tiden?',
  },
  'geriatric-delirium': {
    tile: 14,
    title: 'Sköra äldre patienter',
    question: 'Hur möter vi oro och upptäcker delirium hos äldre med fraktur?',
  },
};

export function duelCopy(topic: TopicCard) {
  return DUEL_CARDS[topic.id] ?? { tile: 15, title: topic.title, question: topic.subtitle };
}
