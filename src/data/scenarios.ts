import type { ScenarioDilemma } from '../types';

export const SCENARIOS: ScenarioDilemma[] = [
  {
    id: 'scen-positioning',
    topicId: 'positioning-safety',
    title: 'Scenario 1 · Positionering & tryckskador',
    situation:
      'Både sträckbord, litotomiläge och långa ryggoperationer innebär risk för tryck- och nervskador — på vuxna, barn (hälar) och från utrustning som saturationsklämmor eller knickad KAD.',
    question: 'Vilken forskningsvinkel skulle hjälpa din yrkesroll mest i vardagen?',
    options: [
      {
        id: 'pos-roles',
        label: 'Tydlig ansvarsfördelning och gemensam checklista efter läggning',
        detail:
          'Hur Op-ssk, An-ssk och USK delar ansvar för positionering, KAD-kontroll och utrustningstryck.',
        focusTag: 'Team & ansvar',
      },
      {
        id: 'pos-nerve-skin',
        label: 'Evidens mot tryckskador (hälar, litotomi & saturationsklämma)',
        detail:
          'Klinisk forskning om tryckavlastning för både vuxna och lätta/pediatriska patienter på op-bord.',
        focusTag: 'Tryckskadeprevention',
      },
      {
        id: 'pos-ergo-materials',
        label: 'Förflyttningsergonomi, draglakan och akut vändning vid larm',
        detail:
          'Säkra materialval, minskad belastning för personal och tydlig rutin vid akut vändning.',
        focusTag: 'Ergonomi & beredskap',
      },
    ],
  },
  {
    id: 'scen-fasting-prep',
    topicId: 'fasting-thirst-prep',
    title: 'Scenario 2 · Fasta, muntorrhet & överlämning',
    situation:
      'Patientenkäter (PPM) visar fortsatt muntorrhet och försämrad märkning av infarter. Samtidigt skiljer sig fastarutiner ibland mellan vårdavdelning och OP och patienter anländer oförberedda.',
    question: 'Vilken evidensfråga vill du helst att Journal Club tar upp?',
    options: [
      {
        id: 'prep-fasting-thirst',
        label: 'Modern preoperativ fasta och lindring av törst/muntorrhet',
        detail:
          'Aktuell evidens (t.ex. klara drycker fram till op / Sip Til Send) och omvårdnad mot muntorrhet.',
        focusTag: 'Patientupplevelse',
      },
      {
        id: 'prep-ward-handover',
        label: 'Strukturerad överlämning mellan vårdavdelning, OP och postop',
        detail:
          'Gemensamma preoperativa rutiner, tydlig infartsmärkning och säker narkosrapportering.',
        focusTag: 'Patientsäkerhet',
      },
      {
        id: 'prep-pain-amputation',
        label: 'Preoperativ förberedelse inför högriskingrepp (t.ex. gabapentin vid amputation)',
        detail:
          'Hur rätt preoperativ smärtstrategi och planering förbättrar patientens återhämtning efteråt.',
        focusTag: 'Smärta & evidens',
      },
    ],
  },
  {
    id: 'scen-pediatric-team',
    topicId: 'pediatric-ortho',
    title: 'Scenario 3 · Barnortopedi, hypotermi & 1+1+1 på sal',
    situation:
      'Ett barn kommer för ortopedisk operation med förälder. Ni arbetar 1+1+1 på sal (1 Op-ssk, 1 An-ssk och 1 USK på sal, med delat ute-team för två salar utanför) och behöver säkra både lugn miljö, värmebevarande omvårdnad (hypotermi) och smidiga byten/avlösningar.',
    question: 'Vilken fördjupning vore mest värdefull för dig inför kommande termin?',
    options: [
      {
        id: 'ped-calm-hypothermia',
        label: 'Lugn barnmiljö, föräldranärvaro och förebygga hypotermi',
        detail:
          'Preoperativ förberedelse av barn, förvärmda bord, värmemössor och trygg induktion.',
        focusTag: 'Barn & omvårdnad',
      },
      {
        id: 'ped-airway-safety',
        label: 'Pediatrisk luftväg, extubation och latexfria säkerhetsrutiner',
        detail:
          'Evidens kring luftvägskomplikationer, läkemedelssäkerhet och standardiserade barnrutiner.',
        focusTag: 'Klinisk säkerhet',
      },
      {
        id: 'ped-workflow-team',
        label: 'Rolltrygghet och samarbete i 1+1+1 (salsteam & ute-team)',
        detail:
          'Hur 1 Op-ssk, 1 An-ssk och 1 USK på sal samarbetar med ute-teamet vid krävande ingrepp och lunchavlösning.',
        focusTag: 'Arbetsmönster',
      },
    ],
  },
];
