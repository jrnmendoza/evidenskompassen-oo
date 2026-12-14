import type { CandidateId } from './candidates';

export interface ScenarioOption {
  id: string;
  label: string;
  detail: string;
  candidateId: CandidateId;
  evidenceNote: string;
}

export interface ScenarioDilemma {
  id: string;
  topicId: string;
  title: string;
  situation: string;
  question: string;
  options: ScenarioOption[];
}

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
        candidateId: 'cand-38888365',
        evidenceNote:
          'Fyra yrkesgrupper beskriver ansvar vid positionering. Hur ser fördelningen ut hos oss?',
      },
      {
        id: 'pos-nerve-skin',
        label: 'Tryck mot huden',
        detail: 'Hur kan vi förebygga tryckskador på hälar och från utrustning?',
        candidateId: 'cand-33314605',
        evidenceNote:
          'Studien jämför förband på hälarna. I samma ämne finns också en översikt om tryck från utrustning.',
      },
      {
        id: 'pos-ergo-materials',
        label: 'Ergonomi vid förflyttning',
        detail: 'Hur påverkar val av hjälpmedel personalens belastning?',
        candidateId: 'cand-32501251',
        evidenceNote: 'Studenter simulerade sidoförflyttningar. Forskarna mätte belastning under arbetet.',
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
        candidateId: 'cand-41257406',
        evidenceNote: 'Pilotstudien undersökte törst hos vuxna med låg risk vid planerad kirurgi.',
      },
      {
        id: 'prep-ward-handover',
        label: 'Rapport mellan enheter',
        detail: 'Vilka uppgifter riskerar att falla bort vid överlämning?',
        candidateId: 'cand-22773891',
        evidenceNote:
          'Intervjuerna belyser vad som kan brista i rapporten från vårdavdelningen till operation.',
      },
      {
        id: 'prep-pain-amputation',
        label: 'Smärta efter amputation',
        detail: 'Vilket stöd finns för förebyggande insatser före ingreppet?',
        candidateId: 'cand-41089633',
        evidenceNote:
          'Översikten gäller långvarig fantomsmärta. Resultaten är osäkra för flera förebyggande insatser.',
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
        candidateId: 'cand-41731413',
        evidenceNote:
          'Översikten gäller föräldranärvaro och skattad oro vid sövning. Hur kan vi också fånga barnets egen upplevelse?',
      },
      {
        id: 'ped-airway-safety',
        label: 'Barnets luftväg',
        detail: 'Vilka risker skiljer sig mellan åldersgrupper vid sövning?',
        candidateId: 'cand-27101501',
        evidenceNote:
          'Studien jämför åldersgrupper och omfattar andningsproblem både under och efter anestesi.',
      },
      {
        id: 'ped-workflow-team',
        label: 'Samarbete på sal',
        detail: 'Hur fördelas uppgifterna mellan salsteamet och ute-teamet?',
        candidateId: 'cand-31097486',
        evidenceNote:
          'Den svenska studien visar hur teamet arbetar på sal. Fördelningen mellan sal och ute-team behöver diskuteras lokalt.',
      },
    ],
  },
];
