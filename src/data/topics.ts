import type { TopicCard } from '../types';

/**
 * 15 anonymiserade, kliniskt förankrade ämneskort framtagna ur:
 * - Omvårdnadsrådet enhetsnivå OO (SBAR, PPM/patientenkät, avvikelser, Magnetmodellen)
 * - APT & professionsmöten (arbetsmönster, ergonomi, grön operation, återhämtning)
 * - Operation Ortopedis 8 tidigare Journal Club-artiklar
 *
 * Inga medarbetarnamn, inga interna intranätlänkar och inga råa protokoll förekommer här.
 */
export const DEFAULT_TOPICS: TopicCard[] = [
  {
    id: 'fasting-thirst-prep',
    title: 'Preoperativ fasta, muntorrhet och förberedelser (avdelning → OP)',
    subtitle:
      'Enhetliga fastarutiner, patienters muntorrhet (PPM) och tydligare preoperativ samverkan med vårdavdelning.',
    whyNow:
      'Återkommande i Omvårdnadsrådet: muntorrhet i patientenkät/PPM, skillnader i fastarutiner och oförberedda patienter.',
    pillar: 'clinical_safety',
    origin: 'omvardnadsrad',
    relatedArticleIds: [],
    keywords: [
      'fasta',
      'muntorrhet',
      'torrhet i munnen',
      'läpparna',
      'oförberedda',
      'preoperativa förberedelser',
      'patientenkät',
      'ppm',
    ],
  },
  {
    id: 'positioning-safety',
    title: 'Patientpositionering och tryckskadeprevention',
    subtitle:
      'Förebygga nerv- och tryckskador vid sträckbord, litotomiläge, hälar hos barn samt utrustning (t.ex. saturationsklämma).',
    whyNow:
      'Aktuellt i både Omvårdnadsrådet (tryck på hälar, litotomiläge, saturationsklämma) och APT (ansvar Op/An/USK, draglakan).',
    pillar: 'clinical_safety',
    origin: 'both_forums',
    relatedArticleIds: [],
    keywords: [
      'positionering',
      'tryckskada',
      'tryck på hälar',
      'hälarna',
      'litotomiläge',
      'benstöd',
      'saturationsklämma',
      'sträckbord',
      'ryggbord',
      'axelbord',
      'ryggvändning',
      'bukläge',
      'draglakan',
      'ioban',
    ],
  },
  {
    id: 'amputation-gabapentin',
    title: 'Preoperativ smärtlindring vid amputation (gabapentin & fantomsmärta)',
    subtitle:
      'Evidens för preoperativ gabapentin och multimodal smärtbehandling inför amputation för att minska långvarig smärta.',
    whyNow:
      'Färsk SBAR i Omvårdnadsrådet — ett utmärkt kliniskt underlag för evidensgranskning i Journal Club.',
    pillar: 'vulnerable_patients',
    origin: 'omvardnadsrad',
    relatedArticleIds: [],
    keywords: [
      'gabapentin',
      'garbapentin',
      'amputation',
      'amputationer',
      'fantomsmärta',
      'smärtlindring',
    ],
  },
  {
    id: 'perioperative-hypothermia',
    title: 'Perioperativ hypotermi och värmebevarande omvårdnad',
    subtitle:
      'Förvärmning av operationsbord, värmemössor och temperaturkontroll vid långa ingrepp, skolios och barnoperationer.',
    whyNow:
      'Drivet av Omvårdnadsrådet både lokalt och på verksamhetsnivå kring risk för nedkylning under operation.',
    pillar: 'clinical_safety',
    origin: 'omvardnadsrad',
    relatedArticleIds: [],
    keywords: [
      'hypotermi',
      'värmemössor',
      'värma upp',
      'operationsbordet',
      'temperatur',
      'nedkylning',
      'skolios',
    ],
  },
  {
    id: 'catheter-bladder-safety',
    title: 'KAD-säkerhet, överfylld blåsa och dokumentation',
    subtitle:
      'Förebygga blåsöverfyllnad och knickad kateter efter positionering genom fixering, kontroll och dokumentation av gel.',
    whyNow:
      'Flera SBAR och avvikelser i Omvårdnadsrådet kring knickad KAD, Flexitrac-rutin, Instillagel och överfylld blåsa.',
    pillar: 'clinical_safety',
    origin: 'omvardnadsrad',
    relatedArticleIds: [],
    keywords: [
      'kad',
      'knickad',
      'flexitrac',
      'uribag',
      'överfylld blåsa',
      'blåsa',
      'instillagel',
      'installagel',
      'kateter',
    ],
  },
  {
    id: 'safe-surgery-handover',
    title: 'Säker kirurgi, märkning av infarter och överlämning till postop',
    subtitle:
      'Löf:s checklista, märkning av infarter (PPM), strukturerad narkosöverlämning och rutiner mot kvarlämnat material.',
    whyNow:
      'Högprioriterat i Omvårdnadsrådet: genomlysning av Löf:s checklista, försämrad infartsmärkning i PPM och avvikelser.',
    pillar: 'clinical_safety',
    origin: 'omvardnadsrad',
    relatedArticleIds: [],
    keywords: [
      'löf',
      'checklista',
      'säker kirurgi',
      'märkning av infarter',
      'infarter',
      'pekka',
      'pecka',
      'head to to',
      'narkosjournal',
      'narkotika överlämning',
      'borttappad operationsduk',
      'standardiserad',
      'uppdukning',
      'bitblock',
    ],
  },
  {
    id: 'pediatric-ortho',
    title: 'Barnortopedi: Miljö, induktion, luftväg och latexfritt arbetssätt',
    subtitle:
      'Preoperativ information för barn och föräldrar, maskinduktion, extubation, ljudmiljö och latexfria rutiner.',
    whyNow:
      'Starkt aktuellt i både Omvårdnadsrådet (pediatrisk miljö, latexrutin, förberedelse) och APT (ökade elektiva barnflöden).',
    pillar: 'vulnerable_patients',
    origin: 'both_forums',
    relatedArticleIds: [],
    keywords: [
      'barn',
      'pediatrisk',
      'barnoperationer',
      'latexfria',
      'latex',
      'maskinduktion',
      'extuber',
      'förälder',
      'barnortopedi',
      'barngrupp',
      'elias ska sövas',
    ],
  },
  {
    id: 'infection-implants',
    title: 'Infektionsprevention, utrustningshygien och cytostatikasäkerhet',
    subtitle:
      'Huddesinfektion, implantathygien, rengöring av EKG-sladdar/utrustning samt rutiner vid cytostatikabehandlad patient.',
    whyNow:
      'Förenar Omvårdnadsrådets SBAR om smutsiga EKG-sladdar, hygienmätningar och cytostatika med implantat- och desinfektionsrutiner.',
    pillar: 'clinical_safety',
    origin: 'both_forums',
    relatedArticleIds: [],
    keywords: [
      'hygienmätningar',
      'hygien',
      'cytostatika',
      'ekg',
      'smutsiga',
      'infekterade',
      'implantat',
      'klorhexidin',
      'descutan',
      'steril',
      'blodtomhetsmanschett',
      'vac',
      'vacpumpar',
      'laryngoskop',
    ],
  },
  {
    id: 'workflow-roles',
    title: 'Arbetsmönster 1+1+1 på sal & ute-team — rolltydlighet och lunchavlösning',
    subtitle:
      '1+1+1 innebär 1 Op-ssk, 1 An-ssk och 1 USK på sal, stöttade av ett ute-team (1 kollega utanför per två salar och yrkesgrupp) för byten, hämtningar och lunchavlösning.',
    whyNow:
      'Återkommande kärnfråga på APT där Op-ssk, An-ssk och USK upplever arbetsflödet olika när bemanningen på sal inte längre är dubbel.',
    pillar: 'team_culture',
    origin: 'apt_unit',
    relatedArticleIds: ['art-tdf-teamwork', 'art-swedish-or-an'],
    keywords: [
      'arbetsmönster',
      'ute-team',
      'uteteam',
      '1+1+1',
      'lunch',
      'avlösning',
      'lunchlösning',
      'roller',
      'positioner',
      'bemanning',
      'driften',
      'pulsmöte',
    ],
  },
  {
    id: 'psych-safety',
    title: 'Psykologisk trygghet, avvikelsekultur och Magnetmodellen (SBAR)',
    subtitle:
      'Att våga tala upp under press, rapportera avvikelser (Gröna korset) och stärka delaktighet i omvårdnadsutveckling.',
    whyNow:
      'Kopplar JC-artikeln om debriefing till både APT (bemötande) och Omvårdnadsrådets arbete med SBAR, Magnet och fler yrkesroller.',
    pillar: 'team_culture',
    origin: 'both_forums',
    relatedArticleIds: ['art-psych-safety', 'art-tdf-teamwork'],
    keywords: [
      'psykologisk trygghet',
      'bemötande',
      'respekt',
      'medarbetaridén',
      'debriefing',
      'kommunikation',
      'sbar',
      'magnetmodellen',
      'magnetprojektet',
      'gröna korset',
      'avvikelser',
      'omvårdnadsråd',
    ],
  },
  {
    id: 'green-or-materials',
    title: 'Grön operation: Källsortering och engångs- vs. flergångsmaterial',
    subtitle:
      'Balansen mellan miljöpåverkan, hygien, ergonomi och funktion i materialval och kundanpassade set.',
    whyNow:
      'Följer upp JC-artikeln om grön ortopedi samt källsortering på sal och utvärdering av engångsbäddset.',
    pillar: 'green_or',
    origin: 'past_jc',
    relatedArticleIds: ['art-green-ortho'],
    keywords: [
      'källsortering',
      'sopsortering',
      'miljö',
      'hållbarhet',
      'engångs',
      'flergångs',
      'bäddset',
      'kundanpassade set',
      'grön',
    ],
  },
  {
    id: 'ergonomics-radiation',
    title: 'Ergonomi, tunga galler och strålskydd i ortopedisk OP',
    subtitle:
      'Fysisk belastning från tunga instrumentgaller, röntgenförkläden och långa ingrepp.',
    whyNow:
      'Kopplar maj månads ergonomistudie till vardagens konkreta belastningstoppar.',
    pillar: 'ergonomics_recovery',
    origin: 'past_jc',
    relatedArticleIds: ['art-or-ergonomics'],
    keywords: [
      'ergonomi',
      'röntgenförkläde',
      'röntgenmössa',
      'strålskydd',
      'tunga galler',
      'belastning',
      'hakar',
      'tungt',
    ],
  },
  {
    id: 'supervision-rotation',
    title: 'Handledning, introduktion och rotation mellan operationsgolv',
    subtitle:
      'Trygg inskolning av nya kollegor, klinisk handledning och kompetensutbyte.',
    whyNow:
      'Aktuellt med återupptagen rotation, studenthandledning och pågående forskning i verksamheten.',
    pillar: 'learning_growth',
    origin: 'apt_unit',
    relatedArticleIds: ['art-swedish-or-an'],
    keywords: [
      'handledning',
      'introduktion',
      'nyanställd',
      'rotation',
      'student',
      'vfu',
      'läkarkandidat',
      'kompetens',
      'utbildning',
      'doktorand',
    ],
  },
  {
    id: 'recovery-oncall',
    title: 'Dygnsvila, återhämtning och patientsäkerhet under jourtid',
    subtitle:
      'Trötthet, sena kvällsoperationer, nattarbete och friskfaktorer i skiftarbete.',
    whyNow:
      'Stort fokus på 11-timmars dygnsvila, sena jourfall och förebyggande av korttidsfrånvaro.',
    pillar: 'ergonomics_recovery',
    origin: 'apt_unit',
    relatedArticleIds: [],
    keywords: [
      'dygnsvila',
      'jourtid',
      'nattarbete',
      'kvällspass',
      'återhämtning',
      'friskfaktorer',
      'korttidsfrånvaro',
      'sjukfrånvaro',
      'schema',
      'övertid',
    ],
  },
  {
    id: 'geriatric-delirium',
    title: 'Äldre & sköra traumapatienter: Demens, delirium och våldsutsatthet',
    subtitle:
      'Perioperativ omvårdnad vid demens/delirium samt att uppmärksamma våld i nära relationer och barn som far illa.',
    whyNow:
      'Bygger vidare på våra 3 tidigare JC-artiklar om sköra traumapatienter och nya rutiner som Child Check.',
    pillar: 'vulnerable_patients',
    origin: 'past_jc',
    relatedArticleIds: [
      'art-dementia-krupic',
      'art-postop-delirium',
      'art-late-life-trauma',
    ],
    keywords: [
      'höftfraktur',
      'demens',
      'delirium',
      'äldre',
      'geriatrik',
      'skör',
      'trauma',
      'autonomi',
      'child check',
      'våld i nära relationer',
      'orosanmälan',
    ],
  },
];
