import type { PastArticle } from '../types';

export const PAST_ARTICLES: PastArticle[] = [
  {
    id: 'art-psych-safety',
    title:
      'Psychological Safety and Hierarchy in Operating Room Debriefing: Reflexive Thematic Analysis',
    authors: 'Skegg E, McElroy C, Mudgway M, Hamill J',
    journal: 'Journal of Surgical Research',
    year: 2024,
    discussedLabel: '17 nov',
    url: 'https://doi.org/10.1016/j.jss.2023.11.054',
    pillar: 'team_culture',
    topicIds: ['psych-safety'],
    swedishTakeaway:
      'Visar hur hierarki och tidspress påverkar om alla yrkesroller vågar lyfta avvikelser och reflektioner under debriefing efter operation.',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
  },
  {
    id: 'art-tdf-teamwork',
    title:
      'Barriers and enablers to effective interprofessional teamwork in the operating room: A qualitative study using the Theoretical Domains Framework',
    authors: 'Etherington C, Kitto S, Burns JK, et al.',
    journal: 'PLOS ONE',
    year: 2021,
    discussedLabel: '24 mars',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8061974/',
    pillar: 'team_culture',
    topicIds: ['workflow-roles', 'psych-safety'],
    swedishTakeaway:
      'Kartlägger konkreta hinder och möjliggörare för interprofessionellt samarbete på sal — särskilt rolltydlighet, gemensam planering och kommunikation.',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
  },
  {
    id: 'art-dementia-krupic',
    title:
      'Experience of anaesthesia nurses of perioperative communication in hip fracture patients with dementia',
    authors: 'Krupic F, Eisler T, Sköldenberg O, Fatahi N',
    journal: 'Scandinavian Journal of Caring Sciences',
    year: 2016,
    discussedLabel: '16 sep',
    url: 'https://doi.org/10.1111/scs.12226',
    pillar: 'vulnerable_patients',
    topicIds: ['geriatric-delirium'],
    swedishTakeaway:
      'Beskriver hur anestesisjuksköterskor skapar lugn, närvaro och begriplig kommunikation för höftfrakturpatienter med demens i en stressad operationsmiljö.',
    primaryRoles: ['an_ssk', 'usk'],
  },
  {
    id: 'art-postop-delirium',
    title:
      'Predictors and Sequelae of Postoperative Delirium in Geriatric Hip Fracture Patients',
    authors: 'Haynes MS, Alder KD, Toiner S, et al.',
    journal: 'Geriatric Orthopaedic Surgery & Rehabilitation',
    year: 2018,
    discussedLabel: '29 apr',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6299329/',
    pillar: 'vulnerable_patients',
    topicIds: ['geriatric-delirium'],
    swedishTakeaway:
      'Identifierar riskfaktorer och konsekvenser av postoperativt delirium hos äldre med höftfraktur samt hur tidiga perioperativa insatser spelar roll.',
    primaryRoles: ['an_ssk', 'usk'],
  },
  {
    id: 'art-swedish-or-an',
    title:
      'A Phenomenographic Study of Swedish Nurse Anesthetists’ and OR Nurses’ Work Experiences',
    authors: 'Svensk perioperativ studie',
    journal: 'AORN Journal',
    year: 2019,
    discussedLabel: 'Tidigare JC',
    url: 'https://doi.org/10.1002/aorn.12582',
    pillar: 'team_culture',
    topicIds: ['workflow-roles', 'supervision-rotation'],
    swedishTakeaway:
      'Svensk studie om hur operations- och anestesisjuksköterskor upplever sin arbetsmiljö, sitt yrkesansvar och beroendet av ett samspelt salsteam.',
    primaryRoles: ['op_ssk', 'an_ssk'],
  },
  {
    id: 'art-late-life-trauma',
    title:
      'Recovering from physical trauma in late life, a struggle to recapture autonomy: A grounded theory study',
    authors: 'Journal of Advanced Nursing',
    journal: 'Journal of Advanced Nursing',
    year: 2024,
    discussedLabel: 'Tidigare JC',
    url: 'https://doi.org/10.1111/jan.16035',
    pillar: 'vulnerable_patients',
    topicIds: ['geriatric-delirium'],
    swedishTakeaway:
      'Lyfter den äldre traumapatientens eget perspektiv på sårbarhet, smärta och kampen för att återta självständighet efter fysiskt trauma.',
    primaryRoles: ['an_ssk', 'usk', 'op_ssk'],
  },
  {
    id: 'art-or-ergonomics',
    title:
      'Interdisciplinary Operating Room Ergonomics Needs and Priorities: A Survey of Operating Room Staff',
    authors: 'Mah A, Alam F, Larouche J, et al.',
    journal: 'Annals of Surgery',
    year: 2026,
    discussedLabel: '19 maj',
    url: 'https://doi.org/10.1097/SLA.0000000000006582',
    pillar: 'ergonomics_recovery',
    topicIds: ['ergonomics-radiation'],
    swedishTakeaway:
      'Sammanställer ergonomiska risker och prioriterade åtgärder tvärprofessionellt på operationssal — från tung utrustning och strålskydd till statisk belastning.',
    primaryRoles: ['op_ssk', 'usk', 'an_ssk'],
  },
  {
    id: 'art-green-ortho',
    title:
      'Green Surgery and Sustainability in Orthopaedic Operating Rooms: A Comprehensive Review of Environmental Initiatives',
    authors: 'Mohamed A, Fuad U, Elsayed A, Elasad A',
    journal: 'Cureus',
    year: 2025,
    discussedLabel: '22 sep',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12488290/',
    pillar: 'green_or',
    topicIds: ['green-or-materials'],
    swedishTakeaway:
      'Går igenom evidensbaserade miljöinsatser inom ortopedisk kirurgi: källsortering, flergångs- kontra engångsmaterial, kundanpassade set och anestesigaser.',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
  },
];
