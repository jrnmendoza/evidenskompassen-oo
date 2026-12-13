import type { ScenarioDilemma } from '../types';

export const SCENARIOS: ScenarioDilemma[] = [
  {
    id: 'scen-positioning',
    topicId: 'positioning-safety',
    title: 'Scenario 1 · Positionering & tryckskador',
    situation: 'En patient ska ligga länge på operationsbordet. Teamet planerar läggning och förflyttning.',
    question: 'Vilken fråga vill du helst fördjupa dig i?',
    options: [
      {
        id: 'pos-roles',
        label: 'Ansvar efter läggning',
        detail: 'Hur fördelas kontrollerna mellan yrkesrollerna?',
        focusTag: 'Ansvar efter läggning',
      },
      {
        id: 'pos-nerve-skin',
        label: 'Tryck mot huden',
        detail: 'Hur kan vi förebygga tryckskador på hälar och från utrustning?',
        focusTag: 'Tryck mot huden',
      },
      {
        id: 'pos-ergo-materials',
        label: 'Ergonomi vid förflyttning',
        detail: 'Hur påverkar val av hjälpmedel personalens belastning?',
        focusTag: 'Ergonomi vid förflyttning',
      },
    ],
  },
  {
    id: 'scen-fasting-prep',
    topicId: 'fasting-thirst-prep',
    title: 'Scenario 2 · Inför operation',
    situation: 'Starttiden ändras för en patient som väntar på avdelningen. Teamet ser över förberedelserna.',
    question: 'Vilken fråga vill du helst fördjupa dig i?',
    options: [
      {
        id: 'prep-fasting-thirst',
        label: 'Törst under fastan',
        detail: 'Hur upplever patienten väntan och vad kan påverka törsten?',
        focusTag: 'Törst under fastan',
      },
      {
        id: 'prep-ward-handover',
        label: 'Rapport mellan enheter',
        detail: 'Vilka uppgifter riskerar att falla bort vid överlämning?',
        focusTag: 'Rapport mellan enheter',
      },
      {
        id: 'prep-pain-amputation',
        label: 'Smärta efter amputation',
        detail: 'Vilket stöd finns för förebyggande insatser före ingreppet?',
        focusTag: 'Smärta efter amputation',
      },
    ],
  },
  {
    id: 'scen-pediatric-team',
    topicId: 'pediatric-ortho',
    title: 'Scenario 3 · Barnortopedi på sal',
    situation:
      'Ett barn kommer med en förälder. På salen arbetar en Op-ssk, en An-ssk och en USK med ett delat ute-team.',
    question: 'Vilken fråga vill du helst fördjupa dig i?',
    options: [
      {
        id: 'ped-calm-hypothermia',
        label: 'Barnets trygghet',
        detail: 'Hur upplever barn föräldrars närvaro vid sövning?',
        focusTag: 'Barnets trygghet',
      },
      {
        id: 'ped-airway-safety',
        label: 'Barnets luftväg',
        detail: 'Vilka risker skiljer sig mellan åldersgrupper vid sövning?',
        focusTag: 'Barnets luftväg',
      },
      {
        id: 'ped-workflow-team',
        label: 'Samarbete på sal',
        detail: 'Hur fördelas uppgifterna mellan salsteamet och ute-teamet?',
        focusTag: 'Samarbete på sal',
      },
    ],
  },
];
