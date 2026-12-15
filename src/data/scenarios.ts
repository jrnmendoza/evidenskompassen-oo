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
