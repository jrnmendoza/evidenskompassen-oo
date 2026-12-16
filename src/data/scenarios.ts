import { DEFAULT_TOPICS } from './topics.ts';
import { getCandidate } from './candidates.ts';
import type { RoleId } from '../types';
import type { CandidateId } from './candidates';

export interface ScenarioOption {
  id: string;
  label: string;
  detail: string;
  examples: Record<RoleId, string>;
  candidateId: CandidateId;
  companionId?: CandidateId;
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

// Only the shared option ID is submitted. The role example illustrates the same question.
export const LEGACY_SCENARIOS: ScenarioDilemma[] = [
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
        detail: 'Hur fördelas kontrollerna efter positionering?',
        examples: {
          op_ssk: 'Hur följer vi upp stöd och tryckpunkter när patienten ligger på plats?',
          an_ssk: 'Vem kontrollerar att övervakning och slangar fungerar efter lägesändringen?',
          usk: 'Hur visar jag att ett stöd har flyttats och vem bekräftar att läget är kontrollerat?',
        },
        candidateId: 'cand-38888365',
        evidenceNote:
          'I Norge intervjuades operatörer, anestesiläkare och de båda sjuksköterskegrupperna. Undersköterskor deltog inte. Hur fördelar vi ansvaret hos oss?',
      },
      {
        id: 'pos-nerve-skin',
        label: 'Tryck mot huden',
        detail: 'Hur förebygger vi tryck från utrustning och mot hälar?',
        examples: {
          op_ssk: 'Hur upptäcker vi tryck mot hälarna när vi förbereder operationsläget?',
          an_ssk: 'Hur uppmärksammar vi tryck från övervakningsutrustning?',
          usk: 'Hur kan jag upptäcka och visa var stöden trycker mot huden?',
        },
        candidateId: 'cand-33314605',
        companionId: 'cand-39164036',
        evidenceNote:
          'Hälstudien jämför förband. Översikten gäller tryck från medicinteknisk utrustning hos vuxna.',
      },
      {
        id: 'pos-ergo-materials',
        label: 'Ergonomi vid förflyttning',
        detail: 'Hur påverkar hjälpmedel belastningen vid sidoförflyttning?',
        examples: {
          op_ssk: 'Hur påverkar glidhjälpmedel belastningen när vi flyttar patienten till operationsbordet?',
          an_ssk: 'Hur påverkar glidhjälpmedel arbetsställningen vid huvudändan?',
          usk: 'Vilka hjälpmedel minskar ansträngningen när vi gör en sidoförflyttning?',
        },
        candidateId: 'cand-32501251',
        evidenceNote:
          'Studenter simulerade sidoförflyttningar. Studien mätte fysisk belastning under arbetet, inte arbetsskador på sikt.',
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
        detail: 'Hur påverkar vätskefastans längd patientens törst?',
        examples: {
          op_ssk: 'När kan vi fråga om törst om operationsstarten flyttas?',
          an_ssk: 'Hur kan jag följa upp törst när fastetiden ändras?',
          usk: 'Hur förmedlar jag patientens egen beskrivning av törsten till kollegorna?',
        },
        candidateId: 'cand-41257406',
        companionId: 'cand-37556617',
        evidenceNote:
          'Pilotstudien gäller upplevd törst hos vuxna med låg risk vid planerad kirurgi. Den andra studien handlar om hur personal kan känna igen törst.',
      },
      {
        id: 'prep-ward-handover',
        label: 'Rapport mellan enheter',
        detail: 'Var kan det brista i rapporten från avdelning till operation?',
        examples: {
          op_ssk: 'Vilka förberedelser saknar vi besked om när patienten kommer till sal?',
          an_ssk: 'Hur upptäcker vi om uppgifter om fasta saknas i rapporten?',
          usk: 'Hur får vi veta vilka hjälpmedel som behövs redan vid ankomsten till sal?',
        },
        candidateId: 'cand-22773891',
        companionId: 'cand-29112028',
        evidenceNote:
          'Intervjuer belyser brister i överlämningen. Checklistestudien mäter användning. Vilka uppgifter som saknas oftast hos oss behöver följas upp lokalt.',
      },
      {
        id: 'prep-pain-amputation',
        label: 'Smärta efter amputation',
        detail: 'Vad vet vi om att förebygga långvarig fantomsmärta?',
        examples: {
          op_ssk: 'Hur får vi med patientens frågor om fantomsmärta vid genomgången före operation?',
          an_ssk:
            'Vilka studier om långvarig fantomsmärta gäller vuxna med behandlingsstart före operationen?',
          usk: 'Hur kan jag föra vidare patientens oro för fantomsmärta inför operationen?',
        },
        candidateId: 'cand-41089633',
        companionId: 'cand-17065896',
        evidenceNote:
          'Översikten gäller flera insatser. I den enskilda studien på vuxna började behandlingen efter amputationen. Underlaget för start före ingreppet är osäkert.',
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
        detail: 'Hur upplever barn sövningen tillsammans med en förälder?',
        examples: {
          op_ssk: 'Hur upplever barnet förälderns stöd medan vi förbereder salen?',
          an_ssk: 'Hur beskriver barnet förälderns närvaro vid sövningen?',
          usk: 'Hur vill barnet och föräldern få stöd när de kommer in på sal?',
        },
        candidateId: 'cand-41612559',
        companionId: 'cand-41731413',
        evidenceNote:
          'Syntesen tar upp barnets, förälderns och personalens perspektiv. Den andra översikten gäller skattad oro när en förälder är med.',
      },
      {
        id: 'ped-airway-safety',
        label: 'Barnets luftväg',
        detail: 'Hur hänger ålder ihop med andningsproblem under och efter anestesi?',
        examples: {
          op_ssk: 'Vad behöver vi stämma av med anestesiteamet före start hos de yngsta barnen?',
          an_ssk: 'När i förloppet uppstår andningsproblemen i olika åldersgrupper?',
          usk: 'Vilken åldersanpassad utrustning behöver jag gå igenom med anestesiteamet?',
        },
        candidateId: 'cand-27101501',
        evidenceNote:
          'Studien jämförde barn upp till tre år med äldre barn i dagkirurgi. Ålder var en av flera faktorer. Resultaten gäller hela förloppet, inte enbart sövningen.',
      },
      {
        id: 'ped-workflow-team',
        label: 'Samarbete på sal',
        detail: 'Vad behöver teamet stämma av tillsammans före sövning?',
        examples: {
          op_ssk: 'Vad förbereder vi på sal och vad kan ute-teamet hämta?',
          an_ssk: 'Hur stämmer vi av vilket stöd som behövs vid sövningen och vem som kan hjälpa?',
          usk: 'Hur fördelar vi materialhämtning och stöd till familjen mellan mig och ute-teamet?',
        },
        candidateId: 'cand-35876723',
        companionId: 'cand-31097486',
        evidenceNote:
          'Barnstudien undersökte vad en genomgång fångar upp. Den svenska studien observerade två sjuksköterskegrupper och kirurger på sal. Hur vi delar uppgifterna med ute-teamet avgörs lokalt.',
      },
    ],
  },
];

// One source of truth for the clinical ballot, optional conversations and winner eligibility.
type Angle = [CandidateId, string, string, string];
function question(
  topicId: string,
  scene: number,
  prompt: string,
  contexts: [string, string, string],
  choices: [Angle, Angle, Angle],
): Omit<ScenarioDilemma, 'options'> & {
  scene: number;
  prompt: string;
  options: (ScenarioOption & { reply: string })[];
} {
  const topic = DEFAULT_TOPICS.find((t) => t.id === topicId)!;
  return {
    id: 'angle-' + topicId,
    topicId,
    scene,
    title: topic.title,
    situation: topic.subtitle,
    question: 'Vilken fråga vill du helst fördjupa dig i?',
    prompt,
    options: choices.map(([candidateId, label, detail, reply]) => {
      const study = getCandidate(candidateId);
      const example = (context: string) =>
        context + ' kan vi ta upp frågan om ' + label.toLocaleLowerCase('sv') + '.';
      return {
        id: study.pmid,
        label,
        detail,
        reply,
        candidateId,
        evidenceNote: study.swedishSummary,
        examples: { op_ssk: example(contexts[0]), an_ssk: example(contexts[1]), usk: example(contexts[2]) },
      };
    }),
  };
}

export const SCENARIOS = [
  question(
    'fasting-thirst-prep',
    1,
    'Astrid väntar längre än planerat. Vad vill du ta upp om törst?',
    ['Vid mottagandet', 'Inför anestesin', 'Under väntan'],
    [
      [
        'cand-41257406',
        'Olika fasterutiner',
        'Hur upplever patienterna törst med tre olika rutiner?',
        'Jag undrar om Astrid hade känt sig lika törstig med andra fasterutiner.',
      ],
      [
        'cand-36598762',
        'Ändrad rutin i vardagen',
        'Hur förändrades törsten när sjukhuset ändrade sina fastebesked?',
        'Jag vill veta hur det gick när ett helt sjukhus ändrade sina fastebesked.',
      ],
      [
        'cand-40688262',
        'Törst och hunger',
        'Hur påverkas obehaget av kortare vätskefasta?',
        'Jag skulle fråga om både hunger och törst när fastan drar ut på tiden.',
      ],
    ],
  ),
  question(
    'positioning-safety',
    1,
    'Astrid har legat länge. Vilken del av hälskyddet vill du följa upp?',
    ['När vi lägger patienten', 'När patienten är sövd', 'När vi flyttar patienten'],
    [
      [
        'cand-33314605',
        'Förband på sal',
        'Hur skiljer sig två förband åt under operation?',
        'Jag vill jämföra förbanden vi kan använda under ingreppet.',
      ],
      [
        'cand-21841719',
        'Avlastning vid höftfraktur',
        'Vad visar en jämförelse av hälavlastning och vanlig vård?',
        'Jag tänker på hur hälarna avlastas under vårdtiden efter en höftfraktur.',
      ],
      [
        'cand-27091274',
        'Tidigt skydd',
        'Vad händer om avlastningen börjar redan i ambulansen?',
        'Jag undrar om det spelar roll hur tidigt i vårdkedjan vi börjar.',
      ],
    ],
  ),
  question(
    'amputation-gabapentin',
    4,
    'En kollega undrar över fantomsmärta. Vilken fråga tar du med till mötet?',
    ['Vid planering av ingreppet', 'I smärtrapporten', 'I samtalet efter ingreppet'],
    [
      [
        'cand-41089633',
        'Förebyggande behandling',
        'Hur säkra är resultaten för gabapentin och andra behandlingar?',
        'Jag skulle vilja se vad vi vet om att förebygga långvarig fantomsmärta.',
      ],
      [
        'cand-17065896',
        'Start efter ingreppet',
        'Hur såg smärtan ut sex månader efter behandlingsstart hos vuxna?',
        'Jag undrar vad man såg när gabapentin sattes in först efter operationen.',
      ],
      [
        'cand-41041431',
        'Flera sätt att förebygga smärta',
        'Vilka metoder har jämförts vid amputation av ben?',
        'Jag vill jämföra flera metoder som prövats vid benamputation.',
      ],
    ],
  ),
  question(
    'perioperative-hypothermia',
    2,
    'Vi pratar om värme inför nästa protesoperation. Vad vill du jämföra?',
    ['Vid förberedelserna på sal', 'Vid temperaturmätning', 'Vid mottagandet'],
    [
      [
        'cand-38340096',
        'Samlad effekt',
        'Hur påverkas temperaturen av förvärmning i olika studier?',
        'Jag skulle börja med att titta på temperaturkurvor från olika typer av operationer.',
      ],
      [
        'cand-37878246',
        'Höftprotes',
        'Hur hänger förvärmning ihop med värmeförlust och återhämtning?',
        'Jag är nyfiken på hur återhämtningen såg ut efter höftprotesoperation.',
      ],
      [
        'cand-39352371',
        'Knäprotes',
        'Hur skiljer sig uppmätt temperatur från upplevd komfort?',
        'Jag undrar om de som fick knäprotes också kände sig varmare.',
      ],
    ],
  ),
  question(
    'catheter-bladder-safety',
    1,
    'Astrid har väntat på sin operation. Vad vill du veta om blåskontroller?',
    ['När vi planerar operationen', 'När vi tar över ansvaret', 'När vi tar emot patienten'],
    [
      [
        'cand-36224550',
        'Gemensam rutin',
        'Hur följdes blåsöverfyllnad upp efter införandet av ett protokoll?',
        'Jag vill veta hur teamet följde upp sin gemensamma rutin.',
      ],
      [
        'cand-38831267',
        'Efter kateterdragning',
        'Vilka faktorer samvarierar med urinretention vid höftfraktur?',
        'Jag tänker på vilka som får svårt att tömma blåsan när katetern tagits bort.',
      ],
      [
        'cand-40245700',
        'Ansvar mellan enheter',
        'Hur beskriver personalen arbetet med att upptäcka retention?',
        'Jag undrar vem som håller ihop kontrollerna när patienten byter enhet.',
      ],
    ],
  ),
  question(
    'safe-surgery-handover',
    3,
    'Snart ska patienten till postop. Vad vill du följa upp i rapporten?',
    ['När ingreppet avslutas', 'Vid överlämning till postop', 'Vid transporten'],
    [
      [
        'cand-38214596',
        'Rapportens innehåll',
        'Hur ofta kommer alla viktiga uppgifter med?',
        'Jag vill veta vilka uppgifter som brukar saknas när vi lämnat över.',
      ],
      [
        'cand-31955896',
        'Avbrott och tid',
        'Vad händer med störningar och tidsåtgång när en checklista införs?',
        'Jag tänker på avbrotten. Hur mycket tid tar rapporten med ett skriftligt stöd?',
      ],
      [
        'cand-23683085',
        'Samma struktur varje gång',
        'Hur följer teamet upp att checklistan används över tid?',
        'Jag undrar hur vi kan se om checklistan faktiskt används varje gång.',
      ],
    ],
  ),
  question(
    'pediatric-ortho',
    2,
    'Leo ska sövas. Vad vill du diskutera med teamet om barns oro?',
    ['När barnet ser salen', 'Vid sövningen', 'När vi möter familjen'],
    [
      [
        'cand-40319229',
        'Jämföra olika stöd',
        'Hur skiljer sig avledning och föräldranärvaro åt?',
        'Jag skulle vilja jämföra avledning med att ha en förälder i rummet.',
      ],
      [
        'cand-35075716',
        'Lek och spel',
        'Vad visar studier om spel som avledning inför operation?',
        'Jag undrar hur barn upplever att få spela ett spel före operationen.',
      ],
      [
        'cand-41731413',
        'Förälderns närvaro',
        'Hur påverkas barnets oro vid sövning om en förälder är med?',
        'Jag vill förstå när det gör skillnad att en förälder är med vid sövningen.',
      ],
    ],
  ),
  question(
    'infection-implants',
    2,
    'Vi har hämtat material flera gånger. Vad vill du veta om dörrtrafiken?',
    ['När vi behöver mer sterilt material', 'När utrustning behöver hämtas', 'När vi går in och ut ur salen'],
    [
      [
        'cand-40503604',
        'Infektion i flera studier',
        'Hur säkert är sambandet när forskarna väger samman patientdata?',
        'Jag vill veta hur starkt sambandet är när man tittar på flera sjukhus.',
      ],
      [
        'cand-42838340',
        'Ortopediska implantat',
        'Hur samvarierar partiklar, operationstid, dörröppningar och infektion?',
        'Jag undrar vilken roll operationstiden spelar vid implantatkirurgi.',
      ],
      [
        'cand-33788226',
        'Förändrat arbetssätt',
        'Hur följde ett team upp trafik och infektioner efter ett förbättringsarbete?',
        'Jag skulle vilja se hur andra team följt upp ändrade rutiner för dörrtrafik.',
      ],
    ],
  ),
  question(
    'workflow-roles',
    3,
    'Vi ska lösa av varandra. Vilken del av rapporten vill du prata mer om?',
    ['Vid instrumentbordet', 'Vid huvudändan', 'Vid byte av kollega'],
    [
      [
        'cand-34275484',
        'Informationsbortfall',
        'Vad missas vid personalbyte under pågående operation?',
        'Jag tänker på uppgifter som lätt faller bort när vi löser av varandra.',
      ],
      [
        'cand-38922824',
        'Överlämning vid instrumentbordet',
        'Vad händer när teamet använder rapportstödet SWITCH?',
        'Jag vill se hur SWITCH används när någon tar över instrumentbordet.',
      ],
      [
        'cand-28437261',
        'Övertagande av anestesi',
        'Hur påverkas kommunikationen av träning och en synlig checklista?',
        'Jag undrar hur andra tränar på att lämna över anestesiansvaret.',
      ],
    ],
  ),
  question(
    'psych-safety',
    3,
    'Någon tvekar att avbryta. Vad vill du förstå bättre?',
    ['Vid en osäker kontrollräkning', 'Vid oro för patienten', 'När en uppgift är oklar'],
    [
      [
        'cand-39189845',
        'Samtalsklimat på sal',
        'Hur kan teamet skapa utrymme för invändningar?',
        'Jag vill veta vad vi kan göra i stunden för att bjuda in invändningar.',
      ],
      [
        'cand-30686309',
        'Hierarki och auktoritet',
        'Vad påverkar möjligheten att ifrågasätta ett beslut?',
        'Jag tänker på hur det känns att ifrågasätta en mer erfaren kollega.',
      ],
      [
        'cand-42645699',
        'Arbetsbelastning',
        'Vilka hinder beskriver operationssjuksköterskor när de vill säga ifrån?',
        'Jag undrar hur tidspress påverkar möjligheten att säga ifrån.',
      ],
    ],
  ),
  question(
    'green-or-materials',
    2,
    'Efter Leos operation ligger material kvar. Vad vill du undersöka?',
    ['Vid uppdukning', 'Vid förberedelse av utrustning', 'När vi fyller på material'],
    [
      [
        'cand-29183168',
        'Mindre operationspaket',
        'Hur ändrades avfall och kostnad vid handkirurgi?',
        'Jag skulle jämföra avfallet före och efter en ändring av ett handkirurgiskt set.',
      ],
      [
        'cand-37058987',
        'Engångsmaterial på barnsjukhus',
        'Hur kan vi bedöma vilka produkter som används i ett set?',
        'Jag vill veta hur ett barnsjukhus kom fram till vad som behövde vara med.',
      ],
      [
        'cand-32473730',
        'Instrumentgaller',
        'Hur påverkar färre instrument kostnaderna vid barnkirurgi?',
        'Jag tänker på instrument som diskas efter varje ingrepp men sällan används.',
      ],
    ],
  ),
  question(
    'ergonomics-radiation',
    3,
    'Det har varit ett långt ingrepp. Vad vill du ta upp om instrumentbordet?',
    ['När jag räcker över instrument', 'När vi delar arbetsutrymmet', 'När vi placerar borden'],
    [
      [
        'cand-35777184',
        'Bord i flera nivåer',
        'Hur påverkar bordets utformning fysisk och mental belastning?',
        'Jag undrar om ett extra plan på bordet förändrar arbetsbelastningen.',
      ],
      [
        'cand-16754502',
        'Räckavstånd och sikt',
        'Vilka arbetsställningar uppstår när vi sträcker oss efter instrument?',
        'Jag tänker på alla gånger man behöver vrida sig för att nå eller se.',
      ],
      [
        'cand-35061169',
        'Instrumentens placering',
        'Hur går det att jämföra uppdukningar mellan salar?',
        'Jag skulle jämföra hur vi placerar samma instrument på olika salar.',
      ],
    ],
  ),
  question(
    'supervision-rotation',
    4,
    'En ny kollega vill prata efter passet. Vad vill du följa upp?',
    ['Under introduktionen på sal', 'När vi arbetar med en ny kollega', 'När jag visar en arbetsuppgift'],
    [
      [
        'cand-38187220',
        'Stöd under övergången',
        'Vilket stöd har prövats för nya kollegor i operationsmiljö?',
        'Jag vill se vilka stödformer som har prövats för nya kollegor.',
      ],
      [
        'cand-40013687',
        'Att lära i arbetet',
        'Hur beskriver nya operationssjuksköterskor sin kompetensutveckling?',
        'Jag skulle fråga de nya hur de lärde sig att prioritera på sal.',
      ],
      [
        'cand-42199110',
        'Uppföljning med handledare',
        'Hur organiserades avstämningar under introduktionen?',
        'Jag undrar vad handledarna tog upp på sina avstämningar.',
      ],
    ],
  ),
  question(
    'recovery-oncall',
    4,
    'Vi tittar på schemat för nästa vecka. Vad vill du diskutera om dygnsvilan?',
    ['Efter en sen operation', 'Efter ett kvällspass', 'Inför nästa morgonpass'],
    [
      [
        'cand-38581363',
        'Ändrat schema',
        'Vad händer med tröttheten när antalet korta viloperioder minskar?',
        'Jag vill se hur tröttheten förändrades när schemat lades om.',
      ],
      [
        'cand-35896350',
        'Personalens erfarenheter',
        'Vilka fördelar och nackdelar ser personalen med kort vila?',
        'Jag skulle fråga kollegorna hur de upplever sena kvällar följda av tidiga morgnar.',
      ],
      [
        'cand-38944887',
        'Sömn mellan två pass',
        'Hur skiljer sig sömnen hos samma person efter olika passkombinationer?',
        'Jag är nyfiken på hur sömnen varierar för samma person mellan olika pass.',
      ],
    ],
  ),
  question(
    'geriatric-delirium',
    1,
    'Vi behöver kunna upptäcka förvirring hos äldre med höftfraktur. Vilken fråga tar du vidare?',
    ['Vid korta patientmöten', 'Vid bedömning inför anestesi', 'När jag märker förändrat beteende'],
    [
      [
        'cand-40824357',
        'Jämföra instrument',
        'Hur säkert upptäcks delirium med olika bedömningsinstrument?',
        'Jag skulle jämföra hur olika instrument fungerar vid höftfraktur.',
      ],
      [
        'cand-41892502',
        '4AT vid höftfraktur',
        'Hur träffsäkert var 4AT i en grekisk höftfrakturgrupp?',
        'Jag vill se hur 4AT fungerade i en grupp med just höftfraktur.',
      ],
      [
        'cand-34663229',
        'Svenska 4AT',
        'Vad vet vi om den svenska versionen i en bredare patientgrupp?',
        'Jag undrar hur väl resultaten för svenska 4AT passar våra patienter.',
      ],
    ],
  ),
];

export const eligibleIds = new Set(SCENARIOS.flatMap((q) => q.options.map((o) => o.id)));
export const questionsFor = (picks: Record<string, string>) =>
  SCENARIOS.filter((q) => picks[q.topicId] === 'my_role' || picks[q.topicId] === 'whole_team');

export function reportedQuestions(angles: Record<string, Record<string, number>>) {
  return [...SCENARIOS, ...LEGACY_SCENARIOS].filter((q) => angles[q.id]);
}
