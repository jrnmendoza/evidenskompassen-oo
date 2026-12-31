import type { TopicCard, TopicOrigin } from '../types';
import { PAST_ARTICLES } from './articles.ts';

/** Var temat väcktes. Den avgränsade frågan på kortet är redaktionell, därför "Tema från". */
export const ORIGIN_LABELS: Record<TopicOrigin, string> = {
  omvardnadsrad: 'Tema från Omvårdnadsrådet',
  both_forums: 'Tema från Omvårdnadsrådet & APT',
  apt_unit: 'Tema från APT & professionsmöten',
  past_jc: 'Tema från tidigare Journal Club',
  frontier: 'Forskningsförslag',
};

/** Anteckningarna från Omvårdnadsrådet, APT och professionsmöten är från den här perioden. */
const NOTES_PERIOD = '2025–2026';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

/**
 * Källan med det datum som är dokumenterat. För mötena finns bara perioden. För Journal Club finns
 * dag och månad i artikelarkivet, men inget år. Saknas datum visas bara källan.
 */
export function originLabel({ origin, relatedArticleIds }: TopicCard) {
  const label = ORIGIN_LABELS[origin];
  if (origin === 'frontier') return label;
  if (origin !== 'past_jc') return label + ' ' + NOTES_PERIOD;
  const month = (date: string) => MONTHS.indexOf(date.split(' ')[1].slice(0, 3));
  const dates = PAST_ARTICLES.filter((a) => relatedArticleIds.includes(a.id) && /^\d/.test(a.discussedLabel))
    .map((a) => a.discussedLabel)
    .sort((a, b) => month(a) - month(b) || parseInt(a) - parseInt(b));
  return dates.length ? label + ', ' + dates.join(' och ') : label;
}

/**
 * 15 anonymiserade, kliniskt förankrade ämneskort framtagna ur:
 * - Omvårdnadsrådet enhetsnivå OO (SBAR, PPM/patientenkät, avvikelser, Magnetmodellen)
 * - APT & professionsmöten (arbetsmönster, ergonomi, grön operation, återhämtning)
 * - Operation Ortopedis 8 tidigare Journal Club-artiklar
 *
 * Inga medarbetarnamn, inga interna intranätlänkar och inga råa protokoll förekommer här.
 *
 * whyNow är bakgrunden på ämneskorten: en igenkännbar situation och en öppen fråga, 15–30 ord.
 * Den ska vara lika lång och lika neutral för alla ämnen och får inte återge lokala mätningar,
 * avvikelser eller mötesanteckningar. Spårbarheten finns i docs/amnesbakgrund.md.
 */
export const DEFAULT_TOPICS: TopicCard[] = [
  {
    id: 'fasting-thirst-prep',
    title: 'Fasta och törst',
    subtitle: 'Hur påverkar vätskefastans längd den törst som vuxna beskriver inför planerad kirurgi?',
    whyNow:
      'När operationstiden flyttas kan patienten behöva vänta längre utan dryck, och beskeden behöver uppdateras. Hur påverkar rutiner och information hur törstig patienten blir?',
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
    title: 'Tryckskador på hälar',
    subtitle: 'Vad är känt om att förebygga tryckskador på hälar i samband med operation och under vårdtiden?',
    whyNow:
      'Under läggning och operation ansvarar flera yrkesgrupper för olika delar av patientens position. Hur kan huden över hälarna skyddas och följas upp genom hela vårdkedjan?',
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
    title: 'Smärta vid amputation',
    subtitle:
      'Vad vet vi om gabapentin och långvarig fantomsmärta hos vuxna, och när inleddes behandlingen i studierna?',
    whyNow:
      'Efter ingreppet kan patienten känna smärta från den kroppsdel som tagits bort. Vad är känt om förebyggande behandling med gabapentin, och vilken betydelse har starttiden?',
    pillar: 'vulnerable_patients',
    origin: 'omvardnadsrad',
    relatedArticleIds: [],
    keywords: ['gabapentin', 'garbapentin', 'amputation', 'amputationer', 'fantomsmärta', 'smärtlindring'],
  },
  {
    id: 'perioperative-hypothermia',
    title: 'Förvärmning',
    subtitle: 'Hur påverkar förvärmning kroppstemperaturen under och efter operationen?',
    whyNow:
      'Kroppstemperaturen kan sjunka i samband med anestesi och operation. Hur påverkas temperaturen och patientens komfort om uppvärmningen börjar före ingreppet?',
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
    title: 'Blåskontroll vid höftfraktur',
    subtitle: 'Hur kan vi upptäcka blåsöverfyllnad i tid under vårdkedjan för höftfraktur?',
    whyNow:
      'Patienten flyttas mellan flera enheter, och blåsan behöver kontrolleras på vägen. Hur kan teamet se när nästa kontroll ska göras och vem som ansvarar?',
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
    title: 'Rapport till postop',
    subtitle: 'Blir informationen från sal till postop mer fullständig med ett strukturerat rapportstöd?',
    whyNow:
      'När patienten lämnar sal tar nya kollegor över ansvaret och många uppgifter. Hur påverkar ett gemensamt rapportstöd rapportens innehåll och tiden den tar?',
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
    title: 'Barns oro vid sövning',
    subtitle: 'Hur påverkar avledning och föräldranärvaro barnets oro vid sövning?',
    whyNow:
      'Barn reagerar olika inför narkos, och förberedelserna kan variera. Hur påverkas barnet av avledning, lek eller att en förälder är med?',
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
    title: 'Dörröppningar och infektion',
    subtitle: 'Hur starkt är sambandet mellan dörröppningar och infektion efter operation?',
    whyNow:
      'Dörrar öppnas av olika skäl under ett ingrepp, till exempel för att hämta material. Hur starkt är sambandet med infektion när även operationstiden vägs in?',
    pillar: 'clinical_safety',
    origin: 'omvardnadsrad',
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
    title: 'Lunchavlösning på sal',
    subtitle:
      'Hur kan en strukturerad rapport minska risken att information faller bort vid avlösning på sal?',
    whyNow:
      'Under en pågående operation kan en kollega behöva ta över på kort tid. Vilka uppgifter behöver föras vidare, och hur märks det om något saknas?',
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
    title: 'Att våga säga till',
    subtitle: 'Vad gör det lättare att säga ifrån när tempot är högt på sal?',
    whyNow:
      'En kollega kan upptäcka en risk men ha svårt att avbryta när tempot är högt. Vad underlättar eller hindrar att frågan lyfts i teamet?',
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
    title: 'Material och avfall',
    subtitle: 'Vad händer med avfall och kostnad när vi minskar innehållet i ett operationsset?',
    whyNow:
      'Ett mindre operationsset kan minska mängden oanvänt material men också kräva fler kompletteringar. Hur påverkas ingreppets totala avfall och kostnad?',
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
    title: 'Ergonomi vid instrumentbordet',
    subtitle: 'Hur påverkar instrumentbordets utformning och uppdukning arbetet på sal?',
    whyNow:
      'Instrument plockas fram, räcks och flyttas många gånger under ett ingrepp. Hur påverkar bordets utformning och uppdukning kroppens belastning och arbetet på sal?',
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
    title: 'Handledning på sal',
    subtitle:
      'Vilket stöd har studerats för nya sjuksköterskor på operation och vad kan fler yrkesgrupper ha nytta av?',
    whyNow:
      'Nya kollegor kommer till sal med olika erfarenhet och behov av stöd. Vilka sätt att introducera och handleda har prövats, och hur har de fungerat?',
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
    title: 'Återhämtning mellan pass',
    subtitle: 'Hur påverkar färre korta viloperioder sömn, sömnighet och arbetsrelaterad trötthet?',
    whyNow:
      'Ett kvällspass följt av ett dagpass ger kortare tid för sömn och vila. Hur påverkas sömn, trötthet och kontinuitet i arbetet när sådana kombinationer blir färre?',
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
    title: 'Delirium vid höftfraktur',
    subtitle: 'Hur träffsäkra är bedömningsinstrument för att upptäcka delirium hos äldre med höftfraktur?',
    whyNow:
      'Hos äldre kan nytillkommen förvirring vara svår att skilja från tidigare minnessvårigheter. Hur träffsäkra är olika bedömningsinstrument, och vilken information behöver teamet?',
    pillar: 'vulnerable_patients',
    origin: 'past_jc',
    relatedArticleIds: ['art-dementia-krupic', 'art-postop-delirium', 'art-late-life-trauma'],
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
