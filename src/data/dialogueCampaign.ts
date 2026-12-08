import type { RoleId, VoteChoice } from '../types';

/**
 * Fyra konkurrerande värden i operationsvardagen (inga "rätt/fel"-poäng —
 * varje val stärker vissa värden samtidigt som ett annat sätts under press).
 */
export interface WorkdayBalance {
  patientCare: number; // Patientnära trygghet & säkerhet
  flow: number; // Tid & operationsflöde
  teamWellbeing: number; // Team & arbetsmiljö
  sustainability: number; // Hållbarhet & utveckling
}

export type CharacterId =
  | 'astrid'
  | 'leo_parent'
  | 'colleague_team'
  | 'colleague_new'
  | 'surgeon';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  roleTitle: string;
  avatar: string;
  accentColor: string;
  bubbleBg: string;
}

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  astrid: {
    id: 'astrid',
    name: 'Astrid, 83 år',
    roleTitle: 'Patient · Höftfraktur',
    avatar: './characters/astrid.jpg',
    accentColor: '#A85D16',
    bubbleBg: '#FBF6EF',
  },
  leo_parent: {
    id: 'leo_parent',
    name: 'Leo, 7 år & pappa',
    roleTitle: 'Patient & anhörig · Barnortopedi',
    avatar: './characters/leo-parent.jpg',
    accentColor: '#0F6B6E',
    bubbleBg: '#F0F7F7',
  },
  colleague_team: {
    id: 'colleague_team',
    name: 'Kollega i salsteamet',
    roleTitle: 'Salsteam (1 Op-ssk · 1 An-ssk · 1 USK)',
    avatar: './characters/colleague-team.jpg',
    accentColor: '#0F6B6E',
    bubbleBg: '#F2F7F7',
  },
  colleague_new: {
    id: 'colleague_new',
    name: 'Sam',
    roleTitle: 'Ny kollega på introduktion',
    avatar: './characters/colleague-new.jpg',
    accentColor: '#1F5693',
    bubbleBg: '#F1F6FC',
  },
  surgeon: {
    id: 'surgeon',
    name: 'Ortopedjouren',
    roleTitle: 'Jourläkare · Ortopedi',
    avatar: './characters/surgeon.jpg',
    accentColor: '#12232B',
    bubbleBg: '#F2F4F6',
  },
};

export interface DialogueLine {
  speaker: CharacterId;
  text: string;
}

export interface DialogueTurn2Choice {
  id: string;
  label: string;
  spokenReply: string;
  topicIds: string[];
  scenarioVote?: { scenarioId: string; optionId: string };
  closingReply: DialogueLine;
  takeawayHeading: string;
  protectedNote: string;
  tradeoffNote: string;
  deltas: Partial<WorkdayBalance>;
  setFlags?: string[];
  candidateId?: string;
  evidenceNote?: string;
}

export interface DialogueTurn1Choice {
  id: string;
  label: string;
  spokenReply: string;
  topicIds: string[];
  deltas: Partial<WorkdayBalance>;
  setFlags?: string[];
  characterReactions: DialogueLine[];
  followUpChoices: () => DialogueTurn2Choice[];
}

export interface WorkdayScene {
  id: string;
  stepNumber: number;
  time: string;
  location: string;
  title: string;
  image: string;
  imageAlt: string;
  contextNote?: { title: string; text: string };
  getContext: (state: DialogueState) => string;
  getOpeningLines: (state: DialogueState) => DialogueLine[];
  getTurn1Choices: (state: DialogueState) => DialogueTurn1Choice[];
}

export interface TopicExtractionTrace {
  score: number;
  scenes: string[];
}

export interface DialogueState {
  role: RoleId;
  balance: WorkdayBalance;
  flags: Record<string, boolean>;
  touchedTopics: string[];
  topicTraces: Record<string, TopicExtractionTrace>;
  topicSignal: Record<string, VoteChoice>;
  scenarioSignal: Record<string, string>;
}

export const INITIAL_WORKDAY_BALANCE: WorkdayBalance = {
  patientCare: 60,
  flow: 60,
  teamWellbeing: 60,
  sustainability: 60,
};

export function clampBalance(v: number): number {
  return Math.max(15, Math.min(95, v));
}

export const WORKDAY_SCENES: WorkdayScene[] = [
  // =========================================================================
  // 1. 07:40 · SAL 3 — ASTRID (83 ÅR) VS. EFTERMIDDAGENS AKUTLISTA
  // =========================================================================
  {
    id: 'scene-morning',
    stepNumber: 1,
    time: '07:40',
    location: 'Sal 3 · Morgonstart',
    title: 'Astrid på sträckbordet — lugn här och nu eller marginal för resten av listan?',
    image: './scenes/act1-morning-or.jpg',
    imageAlt: 'Morgonljus i modern ortopedisk operationssal med sträckbord',
    getContext: () =>
      'Astrid (83 år, höftfraktur och lätt demens) rullas in på Sal 3. Hon har fastat sedan kl. 21 igår och är torr i munnen och spänd. Samtidigt ligger ytterligare två sköra höftfrakturer på dagens program — tappar ni 15–20 minuter redan på morgonen riskerar eftermiddagens sista patient att bli struken till imorgon.',
    getOpeningLines: () => [
      {
        speaker: 'astrid',
        text: 'Ursäkta… jag är så torr i munnen och lite rädd för det här smala bordet. Kan vi ta det lite lugnt?',
      },
      {
        speaker: 'colleague_team',
        text: 'Hörni, vi ligger redan tolv minuter efter och akutlistan är knökfull idag. Om vi drar ut på starten riskerar 88-åringen kl. 14 att få fasta ett helt dygn till. Hur väger vi det här?',
      },
    ],
    getTurn1Choices: () => [
      {
        id: 's1-t1-astrid-first',
        label: 'Ge Astrid extra tid för lugn kommunikation och gemensam genomgång vid sträckbordet',
        spokenReply:
          'Vi ger Astrid några lugna minuter nu så att hon känner sig trygg och vi hinner gå igenom läggning, KAD och klämmor ordentligt — vi får lösa schemat efteråt.',
        topicIds: ['positioning-safety', 'geriatric-delirium'],
        deltas: { patientCare: 10, teamWellbeing: 4, flow: -9 },
        setFlags: ['prioritized_astrid'],
        characterReactions: [
          {
            speaker: 'astrid',
            text: 'Tack snälla… då vågar jag slappna av lite.',
          },
          {
            speaker: 'colleague_team',
            text: 'Hon blev mycket lugnare — men nu har vi bara nio minuter kvar i marginal inför nästa byte, och draglakanet på bordet känns skört för sidoförflyttning. Vad gör vi?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's1-t2-swap-linen',
            label: 'Byt till flergångslakan och gör full tryck- och KAD-kontroll trots ny försening',
            spokenReply:
              'Vi chansar inte med ett draglakan som kan gå sönder eller skava — vi byter nu och kollar hälar, saturationsklämma och KAD ordentligt, så får driften veta direkt att vi blir sena.',
            topicIds: ['positioning-safety', 'catheter-bladder-safety', 'green-or-materials'],
            scenarioVote: { scenarioId: 'scen-positioning', optionId: 'pos-ergo-materials' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Okej, då har Astrid bästa möjliga skydd — jag ringer koordinatorn och varnar för eftermiddagens program.',
            },
            takeawayHeading: 'Hög säkerhet för Astrid, hårdare press på eftermiddagen',
            protectedNote:
              'Astrids lugn, tryckavlastning, säkrad KAD-slang och skonsam förflyttning prioriterades fullt ut.',
            tradeoffNote:
              'Förseningen krymper marginalerna för eftermiddagens sköra akutpatienter och lunchavlösningarna.',
            deltas: { patientCare: 8, sustainability: 6, flow: -8 },
            setFlags: ['strict_positioning', 'tight_schedule'],
            candidateId: 'cand-39164036',
            evidenceNote:
              'Tobiano et al. (2025) visar att utrustningsrelaterade tryckskador på sal (0,56–24,5 %) ofta uppstår när avlastning och kontroll kompromissas — samtidigt är försenad höftfrakturkirurgi en välkänd risk för nästkommande patienter.',
          },
          {
            id: 's1-t2-keep-moving',
            label: 'Behåll nuvarande bäddning, gör snabb riktad tryckkoll och kom igång direkt',
            spokenReply:
              'Nu när Astrid är lugn jobbar vi koncentrerat utan att bädda om: vi dubbelkollar bara KAD-slang och saturationsklämma och rullar igång så eftermiddagens patient inte stryks.',
            topicIds: ['positioning-safety', 'workflow-roles'],
            scenarioVote: { scenarioId: 'scen-positioning', optionId: 'pos-roles' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Rimlig kompromiss — vi tar de största riskpunkterna snabbt och försöker rädda eftermiddagens program.',
            },
            takeawayHeading: 'Balansgång mellan trygg start och dagens akutflöde',
            protectedNote:
              'Astrid fick ett lugnt mottagande samtidigt som ni undvek att eftermiddagens höftfraktur halkar till imorgon.',
            tradeoffNote:
              'Snabbare kontroll ger mindre utrymme att åtgärda skavande engångsmaterial och kräver hög vaksamhet under hela ingreppet.',
            deltas: { flow: 6, patientCare: 2, teamWellbeing: -2 },
            setFlags: ['balanced_morning'],
            candidateId: 'cand-38393704',
            evidenceNote:
              'Xu et al. (2024) och Peterson (2025) beskriver hur positionering, tid och materialval samverkar — en ständig avvägning mellan noggrannhet och salstid.',
          },
        ],
      },
      {
        id: 's1-t1-parallel-flow',
        label: 'Arbeta parallellt i högre tempo så dagens övriga akuta höftfrakturer inte stryks',
        spokenReply:
          'Vi behöver hålla flödet så att inte nästa äldre patient får vänta ett dygn till. En av oss pratar med Astrid medan övriga förbereder bord, övervakning och utrustning samtidigt.',
        topicIds: ['workflow-roles', 'geriatric-delirium'],
        deltas: { flow: 9, patientCare: -3, teamWellbeing: -4 },
        setFlags: ['protected_flow'],
        characterReactions: [
          {
            speaker: 'astrid',
            text: 'Oj, det händer så mycket runt omkring mig samtidigt… vem ska jag lyssna på?',
          },
          {
            speaker: 'colleague_team',
            text: 'Vi håller tiden bra, men Astrid blir märkbart spänd av ljudet och rörelsen — samtidigt ringer grannsalen om att de behöver narkosläkaren direkt när vi sövt här. Hur gör vi nu?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's1-t2-pause-kink',
            label: 'Pausa två minuter: tyst i salen, en röst till Astrid och gemensam koll av läge och slangar',
            spokenReply:
              'Vi tar två helt lugna minuter: bara en röst pratar med Astrid medan vi gemensamt dubbelkollar tryckpunkter och kateterslang — grannsalen får vänta en kort stund.',
            topicIds: ['catheter-bladder-safety', 'geriatric-delirium'],
            scenarioVote: { scenarioId: 'scen-positioning', optionId: 'pos-nerve-skin' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Hon lugnade ner sig direkt när rummet blev tyst och allt ligger fritt — nu ringer jag grannsalen att vi blir några minuter sena.',
            },
            takeawayHeading: 'Riktad lugnpaus mitt i ett pressat morgonschema',
            protectedNote:
              'Astrids lugn och en gemensam kontroll av positionering och kateterslang säkrades utan brådska.',
            tradeoffNote:
              'Förskjuter narkosläkarens nästa start och krymper tidsmarginalen på grannsalen.',
            deltas: { patientCare: 8, flow: -4, teamWellbeing: 2 },
            setFlags: ['strict_positioning'],
            candidateId: 'cand-37437464',
            evidenceNote:
              'Svenska Winberg et al. (2023, 17 ortopedavdelningar) och Krupic et al. (2016) visar hur både strukturerad blåsvård och lugnt bemötande påverkar sköra höftfrakturpatienter.',
          },
          {
            id: 's1-t2-delegate-finish',
            label: 'Sänk ljudnivån direkt men fortsätt parallellt: en lugnar Astrid medan övriga kollar slangar och läge',
            spokenReply:
              'Alla sänker rösten nu så bara en pratar med Astrid, samtidigt som vi fortsätter vår kontroll parallellt så att induktionen inte försenar grannsalen.',
            topicIds: ['workflow-roles', 'fasting-thirst-prep'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-ward-handover' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Smidig lösning — tempot hölls och vi kom igång i tid, även om det kändes intensivt i rummet.',
            },
            takeawayHeading: 'Hög kapacitet för hela golvet med delad uppmärksamhet på sal',
            protectedNote:
              'Dagens akutlista och grannsalens start hölls intakta samtidigt som ljudmiljön dämpades.',
            tradeoffNote:
              'Parallella kontroller ställer högre kognitiva krav på laget och ger mindre utrymme för en skör patient med demens att hinna landa.',
            deltas: { flow: 8, patientCare: -2, teamWellbeing: -4 },
            setFlags: ['fast_paced_morning'],
            candidateId: 'cand-36620282',
            evidenceNote:
              'Arad et al. (2022, 2 184 observationer) visar att tidsbrist och delad uppmärksamhet i startfasen ökar risken för missar i samordningen längre in i operationen.',
          },
        ],
      },
      {
        id: 's1-t1-ward-fasting',
        label: 'Ta direktkontakt med vårdavdelningen om nattfastan och oförberedd ankomst',
        spokenReply:
          'Det här händer flera gånger i veckan — patienter kommer hit helt uttorkade efter nattfasta och utan färdiga förberedelser. Jag tycker vi ringer avdelningen direkt medan vi gör klart här, så vi bryter mönstret.',
        topicIds: ['fasting-thirst-prep', 'safe-surgery-handover'],
        deltas: { sustainability: 9, patientCare: 4, flow: -6, teamWellbeing: -2 },
        setFlags: ['challenged_fasting'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            text: 'Förstår frustrationen, men just nu blir det lätt försvarsställning på telefon när båda avdelningarna är stressade. Och Astrid ligger ju redan här och fryser lite.',
          },
          {
            speaker: 'astrid',
            text: 'Pratar ni om mig? Gjorde jag något fel igår kväll?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's1-t2-sbar-later',
            label: 'Lägg samtalet åt sidan för Astrid nu — lyft fastarutinerna strukturerat via SBAR',
            spokenReply:
              'Inte alls Astrid, du har inte gjort något fel alls! Vi lägger fokus helt på dig nu, och så tar vi skillnaden i fastarutiner via Omvårdnadsrådet i stället för mitt i morgonstressen.',
            topicIds: ['fasting-thirst-prep', 'psych-safety'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-fasting-thirst' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Smartare väg — då slipper avdelningen känna sig påhoppad, och vi kan driva en riktig rutinändring.',
            },
            takeawayHeading: 'Systemfråga fångad utan att spilla stress på patienten',
            protectedNote:
              'Skillnaden mellan avdelningens och OP:s fastarutiner (och muntorrhet i PPM) adresseras systematiskt.',
            tradeoffNote:
              'En formell SBAR-process tar månader innan den märks i vardagen — nästa veckas patienter kan ändå komma lika torra i munnen.',
            deltas: { sustainability: 8, patientCare: 6, flow: -2 },
            setFlags: ['sbar_fasting'],
            candidateId: 'cand-38187936',
            evidenceNote:
              'Wiles & Macdonald (2024) och Rüggeberg et al. (2024) visar att långa vätskefastor nästan alltid beror på organisatoriska rutiner mellan avdelning och OP — inte på kliniska skäl.',
          },
          {
            id: 's1-t2-call-now',
            label: 'Ta det korta samtalet med avdelningen direkt så dagens nästa patienter slipper samma sak',
            spokenReply:
              'Jag tar ett lugnt, kort samtal med samordnaren på avdelningen direkt så att de två andra patienterna idag faktiskt får dricka klara drycker enligt rutin.',
            topicIds: ['fasting-thirst-prep', 'safe-surgery-handover'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-ward-handover' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Modigt — de lät lite stressade i luren, men eftermiddagens patienter slipper i alla fall fasta i onödan.',
            },
            takeawayHeading: 'Direkt effekt för dagens övriga patienter, men viss friktion',
            protectedNote:
              'Dagens övriga ortopedpatienter på vårdavdelningen får konkret nytta redan inom några timmar.',
            tradeoffNote:
              'Kostar tid mitt i morgonstarten och riskerar spänd ton mellan enheter när bägge sidor har hög arbetsbelastning.',
            deltas: { patientCare: 6, sustainability: 4, flow: -6, teamWellbeing: -3 },
            setFlags: ['sbar_fasting', 'tight_schedule'],
            candidateId: 'cand-37556617',
            evidenceNote:
              'Nascimento et al. (2023) visar att 62,6 % av operationspatienter upplever preoperativ törst — ett högst verkligt obehag som sällan löses utan aktiv samordning.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. 10:15 · SAL 2 — LEO (7 ÅR) & PAPPA VS. AVDELNINGENS BEMANNING (1+1+1)
  // =========================================================================
  {
    id: 'scene-pediatric',
    stepNumber: 2,
    time: '10:15',
    location: 'Sal 2 · Barnortopedi',
    title: 'Leo 7 år med 1+1+1 på sal — kalla in från ute-teamet eller lösa starten inne på sal?',
    image: './scenes/act2-pediatric-or.jpg',
    imageAlt: 'Varm och lugn pediatrisk förberedelse i nordisk operationssal',
    contextNote: {
      title: 'Vad betyder arbetsmönster 1+1+1 & ute-team?',
      text: '1+1+1 betyder 1 operationssjuksköterska, 1 anestesisjuksköterska och 1 undersköterska inne på varje sal (i stället för dubbelbemanning på sal). Utanför arbetar ett delat ute-team — 1 extra kollega per yrkesgrupp på två salar — som stöttar båda salarna vid starter, byten och lunchavlösningar.',
    },
    getContext: (state) => {
      const bridge = state.flags.tight_schedule
        ? 'Morgonens försening gör att schemat på golvet redan är tajt när nästa patient rullas fram.'
        : 'Trots att morgonens flöde rullade på är bemanningen utanför salarna tunn just nu.';
      return `${bridge} 7-årige Leo med underarmsfraktur kommer in med sin pappa. Salen är sval, vuxenbordet ger dålig tryckavlastning för barnhälar och ni bemannar salen enligt 1+1+1. Kallar ni in förstärkning från ute-teamet blir de två andra salarna utan sitt gemensamma stöd i 15–20 minuter.`;
    },
    getOpeningLines: () => [
      {
        speaker: 'leo_parent',
        text: 'Pappan: Han skakar lite, dels för att han fryser och dels för masken. Får jag vara kvar bredvid honom — och är ni tillräckligt många här inne?',
      },
      {
        speaker: 'colleague_team',
        text: 'Jag vet att en del vill ha extra personal inne vid barninduktion av vana, men ute-teamet har redan fullt upp med två stora salar som snart ska byta. Ska vi kalla in en kollega utifrån eller lösa starten med oss tre på sal?',
      },
    ],
    getTurn1Choices: () => [
      {
        id: 's2-t1-call-backup',
        label: 'Kalla in en kollega från ute-teamet för induktionen och pappan',
        spokenReply:
          'Barn kräver extra marginal vid maskinduktion, läkemedel och föräldranärvaro. Vi ber ute-teamet komma in en kvart — grannsalarna får vänta lite med sina byten.',
        topicIds: ['pediatric-ortho', 'workflow-roles'],
        deltas: { patientCare: 10, teamWellbeing: 4, flow: -9 },
        setFlags: ['called_pediatric_backup'],
        characterReactions: [
          {
            speaker: 'leo_parent',
            text: 'Pappan: Skönt att se att ni tar gott om tid och är flera hos honom.',
          },
          {
            speaker: 'colleague_team',
            text: 'Ute-teamet ställer upp, men nu blir Sal 1 stående i sitt byte i tio minuter. Nu märker jag också att salen är sval och att vi saknar rätt storlek på värmemössa — kör vi igång nu eller väntar på förvärmning?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's2-t2-prewarm-now',
            label: 'Lägg 5 minuter på aktiv förvärmning och extra hälavlastning innan masken',
            spokenReply:
              'När vi ändå har förstärkning inne värmer vi Leo ordentligt och avlastar hälarna på vuxenbordet först — kyla och tryck märks inte förrän efteråt.',
            topicIds: ['perioperative-hypothermia', 'positioning-safety'],
            scenarioVote: { scenarioId: 'scen-pediatric-team', optionId: 'ped-calm-hypothermia' },
            closingReply: {
              speaker: 'leo_parent',
              text: 'Leo: Åh, täcket är varmt! (Han slutar skaka och börjar prata om sitt fotbollslag.)',
            },
            takeawayHeading: 'Maximal barntrygghet till priset av längre bytestid på golvet',
            protectedNote:
              'Leo fick normotermi, avlastade barnhälar och full personaltäthet vid induktion.',
            tradeoffNote:
              'Grannsalarnas byten försenas och belastar uteteamet strax före lunchrusningen.',
            deltas: { patientCare: 8, flow: -6, teamWellbeing: -2 },
            setFlags: ['prewarmed_child', 'pediatric_safe'],
            candidateId: 'cand-38340096',
            evidenceNote:
              'Uçak et al. (2024, 27 RCT:er) och Nemeth et al. (2021) visar stark effekt av förvärmning mot hypotermi — ett verkligt vägval när korta barnfall trängs i vuxenscheman.',
          },
          {
            id: 's2-t2-start-release-float',
            label: 'Använd förstärkningen för en lugn, snabb induktion så ute-teamet kommer ut direkt',
            spokenReply:
              'Vi lägger värmetäcke direkt och fokuserar på en trygg, smidig induktion med lekfull avledning så att vår kollega kan gå tillbaka till grannsalen inom sju minuter.',
            topicIds: ['pediatric-ortho', 'workflow-roles'],
            scenarioVote: { scenarioId: 'scen-pediatric-team', optionId: 'ped-workflow-team' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Smidigt avvägt — Leo somnade lugnt och ute-teamet hann tillbaka precis när Sal 1 gulade.',
            },
            takeawayHeading: 'Riktat stöd i den kritiska fasen utan att låsa hela golvet',
            protectedNote:
              'Både Leos induktion och grannsalens flöde hölls ihop genom tydlig tidsram för förstärkningen.',
            tradeoffNote:
              'Kortare förvärmningstid ger mindre värmereserv om ingreppet skulle dra ut på tiden.',
            deltas: { patientCare: 4, flow: 6, teamWellbeing: 2 },
            setFlags: ['pediatric_safe'],
            candidateId: 'cand-35075716',
            evidenceNote:
              'Suleiman-Martos et al. (2022, 26 RCT:er) visar att enkel lekfull avledning kraftigt minskar barns induktionsoro utan att kräva lång extra förberedelsetid.',
          },
        ],
      },
      {
        id: 's2-t1-keep-trio',
        label: 'Lös starten inom salsteamet (1 Op-ssk, 1 An-ssk, 1 USK) så grannsalarna behåller ute-teamet',
        spokenReply:
          'Vi behöver se hur 1+1+1 på sal faktiskt bär vid rutinmässiga barnfall utan att dra bort ute-teamet från grannsalarna — låt oss fördela rollerna tydligt här inne.',
        topicIds: ['workflow-roles', 'pediatric-ortho'],
        deltas: { flow: 8, sustainability: 6, patientCare: -4, teamWellbeing: -3 },
        setFlags: ['kept_trio_pediatric'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            text: 'Okej, jag respekterar helhetssynen på golvet — men då måste vi bestämma direkt vem av oss tre som följer ut pappan när Leo sover, och jag känner mig faktiskt lite pirrig om luftvägen strular.',
          },
          {
            speaker: 'leo_parent',
            text: 'Pappan märker tvekan: Går allt bra? Vem visar mig vägen ut när han somnat?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's2-t2-trio-roles',
            label: 'Tydliggör rollerna högt framför pappan och ha uteteamet på snabb stand-by',
            spokenReply:
              'Vi säger det rakt ut nu: en har fullt fokus på Leos luftväg, en sköter läkemedel och värme, och en följer med dig ut i korridoren — och vi har kollega precis utanför dörren om det behövs.',
            topicIds: ['pediatric-ortho', 'workflow-roles'],
            scenarioVote: { scenarioId: 'scen-pediatric-team', optionId: 'ped-airway-safety' },
            closingReply: {
              speaker: 'leo_parent',
              text: 'Pappan: Tack, det kändes mycket tryggare när jag hörde er plan tydligt!',
            },
            takeawayHeading: 'Rolltydlighet gjorde 1+1+1 på sal hållbart — men synliggjorde sårbarhet',
            protectedNote:
              'Övriga salar behöll sitt stöd från ute-teamet och salsteamet övade på tydlig ansvarsfördelning vid barnfall.',
            tradeoffNote:
              'Mindre säkerhetsmarginal vid oväntad luftvägskomplikation eller om en ovan narkosläkare söver.',
            deltas: { patientCare: 6, teamWellbeing: 4, flow: 4 },
            setFlags: ['pediatric_safe'],
            candidateId: 'cand-39556153',
            evidenceNote:
              'Zimmermann et al. (2025) lyfter att skillnaden mellan vana och faktisk risk i pediatrisk luftvägshantering avgörs av teamets lokala erfarenhet och back-up-plan.',
          },
          {
            id: 's2-t2-trio-reconsider',
            label: 'Lyssna på kollegans oro och kalla ändå in en person under de fem första minuterna',
            spokenReply:
              'Om du känner dig otrygg kring luftvägen väger det tyngre än schemat — vi ber om fem minuters uppbackning just under induktionen, sen klarar vi resten själva.',
            topicIds: ['psych-safety', 'pediatric-ortho'],
            scenarioVote: { scenarioId: 'scen-pediatric-team', optionId: 'ped-workflow-team' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Tack för att du tog min oro på allvar — fem minuter gör all skillnad i världen.',
            },
            takeawayHeading: 'Psykologisk trygghet fick styra bemanningen i stunden',
            protectedNote:
              'Kollegans uttryckta oro respekterades, vilket sänkte stressen och stärkte tilliten i laget.',
            tradeoffNote:
              'Gör bemanningen mindre förutsägbar för driften och kräver tydliga kriterier för när extra kompetens ska kallas in.',
            deltas: { teamWellbeing: 8, patientCare: 6, flow: -4 },
            setFlags: ['pediatric_safe'],
            candidateId: 'cand-40410101',
            evidenceNote:
              'Att skilja på lokal vana och klinisk risk kräver både faktaunderlag (t.ex. EUROFAST, Frykholm et al. 2025) och trygg dialog om kompetens på sal.',
          },
        ],
      },
      {
        id: 's2-t1-material-green',
        label: 'Behåll 1+1+1 på sal, men skjut upp starten 10 minuter för lugn förvärmning och genomgång',
        spokenReply:
          'Vi drar inte bort ute-teamet från grannsalarna, men vi stressar inte heller in i en kall sal — vi tar tio lugna minuter med förvärmning, hälavlastning och tydlig plan innan vi börjar.',
        topicIds: ['perioperative-hypothermia', 'green-or-materials', 'pediatric-ortho'],
        deltas: { sustainability: 8, patientCare: 6, flow: -7 },
        setFlags: ['green_action', 'prewarmed_child'],
        characterReactions: [
          {
            speaker: 'leo_parent',
            text: 'Pappan: Så skönt att han får bli varm och hinna vänja sig vid rummet först.',
          },
          {
            speaker: 'colleague_team',
            text: 'Nu hinner vi förbereda salen ordentligt utan extra personal — men en sak till: ska vi öppna reservmaterialet nu för säkerhets skull, eller hålla det oöppnat utanför och riskera en extra dörröppning om ingreppet ändras?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's2-t2-green-keep-closed',
            label: 'Håll reservsetet oöppnat i närförrådet — acceptera risken för en extra hämtning',
            spokenReply:
              'Vi slänger alldeles för mycket oanvänt sterilt material. Låt reservsetet ligga oöppnat precis utanför så tar vi bara in det om det verkligen behövs.',
            topicIds: ['green-or-materials', 'infection-implants'],
            scenarioVote: { scenarioId: 'scen-pediatric-team', optionId: 'ped-calm-hypothermia' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Bra poäng — den här gången behövdes inte reservsetet alls, så vi sparade en hel korg avfall.',
            },
            takeawayHeading: 'Minskat klimatsvinn ställt mot beredskap och dörrtrafik',
            protectedNote:
              'Onödigt svinn av dyra engångs- och sterilprodukter undveks och källsorteringen blev minimal.',
            tradeoffNote:
              'Om operationen oväntat byter riktning ökar väntetid och antal dörröppningar mitt i ingreppet.',
            deltas: { sustainability: 10, flow: -2, patientCare: 2 },
            setFlags: ['green_action', 'pediatric_safe'],
            candidateId: 'cand-35487421',
            evidenceNote:
              'Rouvière et al. (2022) visade att minskat överuttag sparar både stora utsläpp (203 ton CO₂e/år) och pengar, medan Groenen et al. (2025) visar att enstaka dörröppningar har marginell SSI-effekt vid lågriskingrepp.',
          },
          {
            id: 's2-t2-open-backup',
            label: 'Ha ett litet standardiserat grundset redo — prioritera noll avbrott på sal',
            spokenReply:
              'Vid barnoperationer vill jag inte riskera onödig väntetid eller språng i dörrarna om något ändras — vi öppnar grundsetet nu och ser hellre över innehållet i kundanpassade set långsiktigt.',
            topicIds: ['green-or-materials', 'safe-surgery-handover'],
            scenarioVote: { scenarioId: 'scen-pediatric-team', optionId: 'ped-airway-safety' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Klokt — bättre att krympa innehållet i våra kundanpassade set än att chansa mitt under sövning.',
            },
            takeawayHeading: 'Smidigt flöde idag, långsiktig miljöförbättring via set-översyn',
            protectedNote:
              'Inga oväntade avbrott eller dörröppningar under barnoperationen.',
            tradeoffNote:
              'Mer oanvänt engångsmaterial går i soporna här och nu tills de kundanpassade seten uppdateras.',
            deltas: { flow: 6, patientCare: 4, sustainability: -3 },
            setFlags: ['pediatric_safe'],
            candidateId: 'cand-39039604',
            evidenceNote:
              'Pillay et al. (2024) pekar ut just ”för säkerhets skull”-öppnande som en av de största utmaningarna för grönare operationssalar.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. 12:15 · SAL 4 — SAM (NY KOLLEGA), LUNCHKEDJAN, DUBBELDÄCKARE & DÖRREN
  // =========================================================================
  {
    id: 'scene-midday',
    stepNumber: 3,
    time: '12:15',
    location: 'Sal 4 · Höftprotes & lunchavlösning',
    title: 'Lunchkedjan spricker — stötta en ny kollega eller rädda de andras rast?',
    image: './scenes/act3-midshift-or.jpg',
    imageAlt: 'Ortopedisk operationssal med dubbeldäckare och sterila instrumentgaller',
    getContext: (state) => {
      const carry = state.flags.tight_schedule
        ? 'Förmiddagens förseningar slår nu rakt in i lunchlösningarna.'
        : 'Mitt på dagen är trycket som högst på ute-teamet som ska lösa flera salar i rad.';
      return `${carry} Mitt i en lång höftprotes ska lunchavlösningen ske. Den nya kollegan Sam kämpar med tunga arbetsmoment, tröttande arbetsställning och osäkerhet kring en salsdörr som öppnats två gånger. Samtidigt väntar två andra salar på lunch — tappar du fem minuter här får sista kollegan inte äta förrän kl. 13:30.`;
    },
    getOpeningLines: () => [
      {
        speaker: 'colleague_new',
        text: 'Jag känner att axlarna och ryggen redan tar stryk i den här arbetshöjden, och jag tappar lite överblicken… och nyss klev någon in genom dörren igen. Borde jag ha sagt ifrån?',
      },
      {
        speaker: 'colleague_team',
        text: 'Jag står redo att lösa dig på lunch nu, men jag måste lösa Sal 1 och Sal 2 direkt efter. Om vi inte växlar snabbt nu hinner kollegorna där inne inte äta förrän halv två.',
      },
    ],
    getTurn1Choices: () => [
      {
        id: 's3-t1-coach-sam',
        label: 'Stanna kvar 5 minuter av din egen rast: avlasta Sams arbetsställning och gå igenom läget i lugn och ro',
        spokenReply:
          'Vi låter inte en ny kollega slita ut sig eller stå osäker. Jag ger fem minuter av min egen lunch till att justera arbetshöjd, hjälpmedel och ge en lugn genomgång — så hinner avlösaren ändå vidare i tid.',
        topicIds: ['supervision-rotation', 'ergonomics-radiation'],
        deltas: { sustainability: 8, patientCare: 6, teamWellbeing: -6, flow: -2 },
        setFlags: ['mentored_novice', 'ergo_champion'],
        characterReactions: [
          {
            speaker: 'colleague_new',
            text: 'Vilken skillnad när vi fick ordning på arbetshöjden och överblicken — axlarna slappnade av direkt! Men förlåt att du tappade tid på din egen lunch…',
          },
          {
            speaker: 'colleague_team',
            text: 'Jättefint mot Sam, men du har stått på sal hela förmiddagen utan paus. Och dörren då — tar vi upp det nu under pågående protes eller efteråt?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's3-t2-speak-now',
            label: 'Säg ifrån kort och sakligt om dörren nu mitt i ingreppet',
            spokenReply:
              'Jag säger bara kort innan jag går: ”Vi håller på med protes — kan vi ta ärenden via telefon så dörren hålls stängd?” Sen tar jag mina 20 minuter lunch.',
            topicIds: ['psych-safety', 'infection-implants'],
            scenarioVote: { scenarioId: 'scen-pediatric-team', optionId: 'ped-workflow-team' },
            closingReply: {
              speaker: 'colleague_new',
              text: 'Det blev lite tyst ett ögonblick, men dörren hölls faktiskt stängd resten av operationen.',
            },
            takeawayHeading: 'Stark handledning och tydlig gräns — på bekostnad av egen vila',
            protectedNote:
              'Sam fick konkret ergonomiskt stöd i rummet och såg hur man kan tala upp kring hygien på sal.',
            tradeoffNote:
              'Din egen lunchrast krympte och en rak tillsägelse mitt i ett känsligt moment kan ibland skapa kort friktion i rummet.',
            deltas: { patientCare: 6, sustainability: 6, teamWellbeing: -6 },
            setFlags: ['spoke_up', 'ergo_champion'],
            candidateId: 'cand-35777184',
            evidenceNote:
              'Thakur et al. (2022) visade 14 % lägre axelbelastning med ergonomiska hjälpmedel som dubbeldäckare, medan Nijkamp et al. (2024) beskriver hur bristen på tid för handledning ofta faller på enskilda kollegors raster.',
          },
          {
            id: 's3-t2-debrief-after',
            label: 'Vänta med dörrfrågan till debriefingen så koncentrationen på protesen inte bryts',
            spokenReply:
              'Vi bryter inte fokus mitt i ett känsligt skede av protesen nu — vi tar upp trafiken lugnt i vår korta debriefing direkt efter så alla är mottagliga.',
            topicIds: ['psych-safety', 'supervision-rotation'],
            scenarioVote: { scenarioId: 'scen-pediatric-team', optionId: 'ped-workflow-team' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Klok tajming — ofta landar återkoppling bättre när ingen står mitt i ett stressigt moment.',
            },
            takeawayHeading: 'Konstruktiv tajming, men trafiken pågår under ingreppet',
            protectedNote:
              'Sams ergonomi och lugn räddades och återkopplingen tas när hela teamet kan lyssna utan stress.',
            tradeoffNote:
              'Risken finns att dörren öppnas fler gånger under just denna protes och att debriefingen hinns bort vid snabbt byte.',
            deltas: { teamWellbeing: 4, sustainability: 6, patientCare: -2 },
            setFlags: ['mentored_novice'],
            candidateId: 'cand-40013687',
            evidenceNote:
              'Skegg et al. (2024) och Kwon et al. (2025) visar spänningen mellan att säga ifrån omedelbart vs. att debriefa efteråt när tidspressen gör att eftersamtal lätt stryks.',
          },
        ],
      },
      {
        id: 's3-t1-protect-lunch-chain',
        label: 'Kör snabb, strukturerad 60-sekunders rapport så hela lunchkedjan håller för alla salar',
        spokenReply:
          'Vi måste skydda allas 30-minutersraster idag. Jag ger en rak 60-sekunders rapport om patientläge, kritiska punkter och var vi är i ingreppet — Sam, vi tar dina frågor lugnt efter operationen.',
        topicIds: ['workflow-roles', 'safe-surgery-handover'],
        deltas: { flow: 8, teamWellbeing: 8, sustainability: -4 },
        setFlags: ['structured_handoff'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            text: 'Tack! Nu hinner jag lösa både Sal 1 och Sal 2 innan kl. 13 så att ingen kollapsar av blodsockerfall.',
          },
          {
            speaker: 'colleague_new',
            text: 'Okej, jag förstår att alla måste hinna äta… men jag känner mig fortfarande lite ensam här inne när det är så tungt.',
          },
        ],
        followUpChoices: () => [
          {
            id: 's3-t2-structured-pair',
            label: 'Be avlösaren checka in med Sam om 10 min och boka reflektionstid i schemat',
            spokenReply:
              'Du ska inte stå ensam, Sam. Jag ber avlösaren kolla läget med dig direkt när hen är klar med rundan, och vi ber om schemalagd reflektionstid den här veckan.',
            topicIds: ['supervision-rotation', 'workflow-roles'],
            scenarioVote: { scenarioId: 'scen-pediatric-team', optionId: 'ped-workflow-team' },
            closingReply: {
              speaker: 'colleague_new',
              text: 'Tack — bara att veta att någon kollar in och att det blir tid för frågor senare hjälper mycket.',
            },
            takeawayHeading: 'Hela enhetens raster skyddade — handledningen kräver strukturell tid',
            protectedNote:
              'Alla tre salar fick sina 30-minutersraster i tid och överlämningen skedde strukturerat.',
            tradeoffNote:
              'Sam fick bära en tuff stund i skarpt läge utan direkt ergonomisk avlastning i rummet.',
            deltas: { teamWellbeing: 6, flow: 4, sustainability: 4 },
            setFlags: ['structured_handoff'],
            candidateId: 'cand-34032660',
            evidenceNote:
              'Abraham et al. (2021, 680 855 operationer) visar värdet av korta, strukturerade överlämningar — samtidigt som Chellam Singh & Arulappan (2023) belyser klämman mellan rasttider och bemanning.',
          },
          {
            id: 's3-t2-check-lines',
            label: 'Lägg en extra halvminut på gemensam säkerhetskoll inför avlösningen (märkning, läge & plan)',
            spokenReply:
              'Innan jag går ut dubbelkollar vi bara gemensamt märkta infarter, patientläge och kommande steg i operationen så avlösningen blir vattentät.',
            topicIds: ['safe-surgery-handover'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-ward-handover' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Skönt — då har vi exakt samma bild av läget om något oväntat händer under din lunch.',
            },
            takeawayHeading: 'Fokus på kärnsäkerhet vid avlösning och lunchflöde',
            protectedNote:
              'Tydlig gemensam lägesbild vid överlämningen och säker lunchkedja för hela golvet.',
            tradeoffNote:
              'Både Sams ergonomiska belastning och frågan om dörrtrafiken lämnades olösta i detta fall.',
            deltas: { patientCare: 8, flow: 4, sustainability: -3 },
            setFlags: ['structured_handoff'],
            candidateId: 'cand-38214596',
            evidenceNote:
              'Ebertz et al. (2024) visade att strukturerade överlämningar ökade kompletta rapporter från 40 % till 74 % (p < 0,001).',
          },
        ],
      },
      {
        id: 's3-t1-address-door-first',
        label: 'Ta tag i dörröppningarna och avbrotten på sal direkt inför hela rummet',
        spokenReply:
          'Innan vi byter av måste vi stoppa springet i dörren — vi har en öppen höftprotes här inne och det skapar både stress och infektionsrisk.',
        topicIds: ['infection-implants', 'psych-safety'],
        deltas: { patientCare: 8, teamWellbeing: -3, flow: -4 },
        setFlags: ['spoke_up'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            text: 'Fair enough — det blev lite tvär ton mot kollegan som bara skulle lämna en grej, men dörren hölls stängd. Nu behöver vi ändå lösa lunchen och Sams tunga arbetsställning.',
          },
          {
            speaker: 'colleague_new',
            text: 'Skönt att någon sa det högt… jag kände mig osäker på om man får säga till när någon bara sticker in huvudet.',
          },
        ],
        followUpChoices: () => [
          {
            id: 's3-t2-repair-tone',
            label: 'Runda av lugnt med kollegan utanför efteråt så stämningen förblir god',
            spokenReply:
              'Jag säger ett vänligt ord till kollegan i korridoren på väg till lunchen så att ingen tar det personligt — det handlar om rutinen, inte om personen.',
            topicIds: ['psych-safety', 'infection-implants'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-ward-handover' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Starkt gjort — att kunna vara tydlig på sal och varm i korridoren är svårt men guld värt.',
            },
            takeawayHeading: 'Tydlighet i stunden kombinerad med omtanke efteråt',
            protectedNote:
              'Steril miljö och modet att tala upp visades tydligt, utan att lämna en sur stämning kvar.',
            tradeoffNote:
              'Kräver känslomässig energi mitt i ett hektiskt skift, och frågan om hur mycket enskilda dörröppningar faktiskt påverkar infektionsrisken är omdiskuterad.',
            deltas: { teamWellbeing: 6, patientCare: 4 },
            setFlags: ['spoke_up'],
            candidateId: 'cand-40503604',
            evidenceNote:
              'Groenen et al. (2025, 4 412 patienter) visar att varje extra dörröppning ger en liten relativ ökning av SSI (OR 1,012) — tydligast vid högriskingrepp — men ger svagt stöd för hårda konflikter kring nollpolicy.',
          },
          {
            id: 's3-t2-fix-ergo-now',
            label: 'Använd växlingen till att justera arbetshöjd och avlastning så Sam orkar resten av dagen',
            spokenReply:
              'Vi tar ett par minuter till att anpassa arbetshöjd och avlastningshjälpmedel nu — ingen ska slita ut axlar och rygg under sin introduktion.',
            topicIds: ['ergonomics-radiation', 'supervision-rotation'],
            scenarioVote: { scenarioId: 'scen-pediatric-team', optionId: 'ped-workflow-team' },
            closingReply: {
              speaker: 'colleague_new',
              text: 'Tack! Det känns verkligen som att arbetsmiljön tas på allvar här.',
            },
            takeawayHeading: 'Både hygienfokus och fysisk avlastning prioriterades',
            protectedNote:
              'Tydliga gränser kring trafiken och konkret ergonomisk förbättring för en ny kollega.',
            tradeoffNote:
              'Förlängde lunchväxlingen med flera minuter, vilket kändes av på de andra salarna.',
            deltas: { teamWellbeing: 6, sustainability: 6, flow: -5 },
            setFlags: ['ergo_champion', 'mentored_novice'],
            candidateId: 'cand-33049927',
            evidenceNote:
              'Abdollahi et al. (2020) visade signifikant minskade rygg-, nack- och axelbesvär hos operationspersonal efter riktat ergonomiarbete på sal.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 4. 15:35 · BRIEFINGHÖRNAN — AKUTFALL VS. 11 H DYGNSVILA + GABAPENTIN-SBAR
  // =========================================================================
  {
    id: 'scene-dusk',
    stepNumber: 4,
    time: '15:35',
    location: 'Briefinghörnan · Dagens avslut',
    title: 'Kvällens sista akutpatient mot 11 timmars dygnsvila — och gabapentin inför amputation',
    image: './scenes/act4-dusk-corridor.jpg',
    imageAlt: 'Skymningsljus genom sjukhusfönster i Malmö över ett lugnt briefingbord',
    getContext: (state) => {
      const energy =
        state.balance.teamWellbeing < 56
          ? 'Tröttheten efter en tung arbetsdag sitter i kroppen hos flera i laget.'
          : 'Dagen har flutit relativt bra, men klockan tickar snabbt mot kvällspass.';
      return `Skymningen faller över Malmö. ${energy} Två svåra kliniska avvägningar återstår: ortopedjouren vill starta en skör höftfraktur sent ikväll för att klara 24–48-timmarsmålet (vilket pressar flera i kvällsteamet under 11 timmars dygnsvila inför morgondagens dagpass). Samtidigt undrar kollegan hur ni ställer er till Omvårdnadsrådets förslag om preoperativ gabapentin inför morgondagens amputation.`;
    },
    getOpeningLines: () => [
      {
        speaker: 'surgeon',
        text: 'Jag vet att klockan drar iväg, men den här äldre patienten har legat med höftfraktur sedan igår kväll. Väntar vi till imorgon bitti får hon ligga ytterligare en natt med smärta och deliriumrisk. Kan vi köra henne ikväll?',
      },
      {
        speaker: 'colleague_team',
        text: 'Två i kvällsteamet har dagpass kl. 07:30 imorgon — går fallet sent spricker 11-timmarsvilan eller så saknas personal imorgon bitti. Och förresten: borde vi införa preoperativ gabapentin till morgondagens amputation redan nu?',
      },
    ],
    getTurn1Choices: () => [
      {
        id: 's4-t1-operate-tonight',
        label: 'Prioritera kvällens höftfrakturpatient: starta operationen ikväll för att undvika en natt till',
        spokenReply:
          'Ur patientens perspektiv är ännu en natt med smärta, fasta och deliriumrisk för tung. Vi mobiliserar för att köra ikväll — och dokumenterar dygnsvilan skriftligt hos driften så morgondagens lucka löses formellt.',
        topicIds: ['recovery-oncall', 'geriatric-delirium'],
        deltas: { patientCare: 10, flow: 6, teamWellbeing: -10 },
        setFlags: ['operated_tonight'],
        characterReactions: [
          {
            speaker: 'surgeon',
            text: 'Tack — för just den här patienten gör det stor skillnad att slippa vänta till imorgon.',
          },
          {
            speaker: 'colleague_team',
            text: 'Vi ställer självklart upp för patienten, men nu måste någon stanna hemma imorgon bitti enligt 11-timmarsregeln och då blir dagpasset underbemannat. Och hur tänker du om gabapentin inför amputationen imorgon?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's4-t2-gaba-wait-evidence',
            label: 'Behåll nuvarande smärtrutin tills hela enheten hunnit granska studierna gemensamt',
            spokenReply:
              'Jag tycker vi väntar med ny standardrutin tills vi granskat forskningen gemensamt i Journal Club, så vi inte inför förändringar snabbare än vi hinner utvärdera.',
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-pain-amputation' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Rimligt bromsat — då står vi stadigare när vi väl bestämmer oss, även om morgondagens patient följer nuvarande rutin.',
            },
            takeawayHeading: 'Kvällens patient först — gemensam evidensgranskning före ny rutin',
            protectedNote:
              'Kvällens höftfraktur slapp ytterligare en natt i väntan, och ny läkemedelsrutin hålls tillbaka tills evidensen granskats.',
            tradeoffNote:
              'Kvällsteamet arbetar tröttare sent på dygnet, morgondagens dagpass tappar bemanning och amputationsrutinen dröjer.',
            deltas: { sustainability: 8, patientCare: 4, teamWellbeing: -4 },
            setFlags: ['evidence_gabapentin', 'dialogue_oncall'],
            candidateId: 'cand-33648740',
            evidenceNote:
              'Kim et al. (2021, 177 090 höftfrakturer) fann ingen ökad 30-dagarsmortalitet vid jourkirurgi för att nå <48 h — samtidigt som svenska Öster et al. (2023) visar att kort dygnsvila (<11 h) ger kraftig trötthet och ökad felrisk.',
          },
          {
            id: 's4-t2-gaba-discuss-anesthesia',
            label: 'Lyft gabapentin till individuell bedömning med anestesi & ortopedi redan inför imorgon',
            spokenReply:
              'Vi behöver inte vänta en hel termin för morgondagens patient — låt anestesiläkare och operatör göra en individuell bedömning imorgon, så följer Omvårdnadsrådet upp utfallet.',
            topicIds: ['amputation-gabapentin', 'safe-surgery-handover'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-pain-amputation' },
            closingReply: {
              speaker: 'surgeon',
              text: 'Rimligt! Individuell plan imorgon och gemensam genomgång av forskningen längre fram.',
            },
            takeawayHeading: 'Pragmatisk linje här och nu, tyngre belastning på bemanningen',
            protectedNote:
              'Både kvällens höftfraktur och morgondagens amputationspatient får aktiv uppmärksamhet utan byråkratisk väntan.',
            tradeoffNote:
              'Hög kvällsbelastning sliter på personalen, och individuella upplägg utan gemensam rutin skapar ojämlik vård mellan olika team.',
            deltas: { patientCare: 6, flow: 4, teamWellbeing: -6 },
            setFlags: ['dialogue_oncall'],
            candidateId: 'cand-41041431',
            evidenceNote:
              'Johan et al. (2025) och Abrishami et al. (2025) ger delvis olika bilder av preventiv smärtlindring vid amputation — ett tydligt exempel på varför klinisk evidens behöver tolkas gemensamt.',
          },
        ],
      },
      {
        id: 's4-t1-protect-rest',
        label: 'Argumentera för första start imorgon bitti för att skydda 11-timmars dygnsvila & morgondagens team',
        spokenReply:
          'Om patienten är medicinskt stabil ikväll tycker jag vi sätter henne som nummer ett imorgon bitti. Att spräcka dygnsvilan skapar trötta team och riskerar att stryka planerade patienter imorgon.',
        topicIds: ['recovery-oncall', 'psych-safety'],
        deltas: { teamWellbeing: 10, sustainability: 6, patientCare: -6, flow: -4 },
        setFlags: ['protected_rest', 'dialogue_oncall'],
        characterReactions: [
          {
            speaker: 'surgeon',
            text: 'Jag hör er om dygnsvilan — men det är jag som bär det medicinska beslutet och ansvarar om hon får delirium eller komplikationer av att ligga en natt till. Hur tryggar vi henne i natt i så fall?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's4-t2-confirm-medical-call',
            label: 'Respektera jourens medicinska mandat men kräv en tydlig bemanningsplan om vi kör',
            spokenReply:
              'Du äger det medicinska beslutet — bedömer du att hon behöver opereras ikväll jobbar vi utifrån det, men då löser vi bemanningen öppet ihop med driften så ingen hamnar i otillåten kort vila.',
            topicIds: ['recovery-oncall', 'psych-safety'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-ward-handover' },
            closingReply: {
              speaker: 'surgeon',
              text: 'Uppskattar att vi kan prata så rakt. Hon har bra smärtlindring och stabila värden, så vi sätter henne först kl. 08 imorgon och säkrar smärt- och vätskeplan på avdelningen ikväll.',
            },
            takeawayHeading: 'Tydlig rollgräns och hållbar vila — med ansvar för nattens omvårdnad',
            protectedNote:
              'Kvällsteamets 11-timmars dygnsvila och morgondagens bemanning skyddades utan konflikt kring ansvarsgränser.',
            tradeoffNote:
              'Höftfrakturpatienten får vänta ytterligare 12–14 timmar på operation, vilket kräver god smärtlindring och vätskebalans på vårdavdelningen.',
            deltas: { teamWellbeing: 8, sustainability: 4, patientCare: -2 },
            setFlags: ['dialogue_oncall', 'protected_rest'],
            candidateId: 'cand-35896350',
            evidenceNote:
              'Svensk studie (Öster et al. 2023) visar att kort vila (<11 h) mellan kvälls- och dagpass ger sömnbrist hos 80 % av sjuksköterskor/USK och ökad upplevd felrisk hos en tredjedel.',
          },
          {
            id: 's4-t2-link-gaba-sbar',
            label: 'Säkra morgondagens start och lyft både dygnsvila och gabapentin-SBAR till Journal Club',
            spokenReply:
              'Vi säkrar att hon får god smärtlindring ikväll och startar först kl. 08 — och så tar vi både jourkirurgi/dygnsvila och gabapentin vid amputation som evidensfrågor på nästa Journal Club.',
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-pain-amputation' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Klockrent — det här är ju precis de svåra gråzonerna där vi behöver forskning, inte bara tyckande.',
            },
            takeawayHeading: 'Vardagens svåraste gråzoner blir forskningsfrågor',
            protectedNote:
              'Teamets återhämtning skyddades och två verkliga kliniska tvistefrågor förankras i evidens.',
            tradeoffNote:
              'Kvällens patient väntar till imorgon bitti, och svaret på gabapentinfrågan dröjer tills evidensen granskats gemensamt.',
            deltas: { teamWellbeing: 6, sustainability: 8, patientCare: -3 },
            setFlags: ['evidence_gabapentin', 'dialogue_oncall'],
            candidateId: 'cand-41089633',
            evidenceNote:
              'Abrishami et al. (2025, 20 RCT:er) fann låg evidens för att rutinmässig preoperativ gabapentin förebygger kronisk fantomsmärta — trots att många kliniker hoppas på stark effekt.',
          },
        ],
      },
      {
        id: 's4-t1-evidence-first',
        label: 'Villkora kvällsfallet med bemanningsstöd från driften — och ta ställning till gabapentin-SBAR',
        spokenReply:
          'Innan vi säger ja eller nej till ikväll vill jag veta om driften kan täcka morgondagens lucka så ingen spräcker dygnsvilan — och kring gabapentin behöver vi bestämma om vi vågar pröva nytt eller invänta mer underlag.',
        topicIds: ['amputation-gabapentin', 'psych-safety'],
        deltas: { sustainability: 8, patientCare: 4, flow: -4 },
        setFlags: ['evidence_gabapentin'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            text: 'Precis det är knäckfrågan i Omvårdnadsrådet: väntar vi alltid på perfekta studier händer ingenting, men inför vi något utan starkt stöd kan vi ge sköra patienter onödig sedation och fallrisk.',
          },
          {
            speaker: 'surgeon',
            text: 'Håller med om att det är svårt — men jag behöver också ert besked om höftfrakturen ikväll inom tio minuter.',
          },
        ],
        followUpChoices: () => [
          {
            id: 's4-t2-both-structured',
            label: 'Håll fast vid kritisk evidensgranskning i JC — och låt jouren ta beslutet om ikväll i dialog',
            spokenReply:
              'Vi granskar gabapentin-studierna gemensamt i Journal Club innan vi ändrar PM, och för kvällens höftfraktur tar vi ett snabbt trepartssamtal med koordinatorn om bemanningen just nu.',
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-pain-amputation' },
            closingReply: {
              speaker: 'surgeon',
              text: 'Bra struktur — då vet alla vem som beslutar vad, och jag kommer gärna på den Journal Club-träffen!',
            },
            takeawayHeading: 'Vetenskaplig försiktighet och tydlig ansvarsdialog',
            protectedNote:
              'Ni undviker att införa en läkemedelsrutin utan kritisk granskning och löser jourfrågan via dialog.',
            tradeoffNote:
              'Morgondagens amputationspatient får ännu ingen ny standardrutin, och kvällens beslut återstår att lösa med driften.',
            deltas: { sustainability: 8, teamWellbeing: 4, flow: -2 },
            setFlags: ['evidence_gabapentin', 'dialogue_oncall'],
            candidateId: 'cand-41089633',
            evidenceNote:
              'Abrishami et al. (2025, 20 RCT:er) och Johan et al. (2025) visar varför frågan är genuint kluven: liten akut smärtlindring ställs mot svag långtidseffekt på fantomsmärta och risk för biverkningar.',
          },
          {
            id: 's4-t2-pilot-follow',
            label: 'Föreslå ett begränsat pilotupplägg med tydlig uppföljning via Omvårdnadsrådet',
            spokenReply:
              'Om anestesi och ortopedi ser nytta för utvalda patienter kan vi pröva ett strukturerat upplägg med tydlig uppföljning av både smärta och yrsel — och utvärdera det tillsammans.',
            topicIds: ['amputation-gabapentin', 'safe-surgery-handover'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-pain-amputation' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Spännande sätt att koppla SBAR till praktisk uppföljning — då gissar vi inte blint i alla fall.',
            },
            takeawayHeading: 'Handlingskraftig förbättring med inbyggd uppföljning',
            protectedNote:
              'Engagemanget kring SBAR i Omvårdnadsrådet tas tillvara i praktiskt förbättringsarbete.',
            tradeoffNote:
              'Kräver administrativ tid att följa upp biverkningar och riskerar att införa en åtgärd innan full evidens finns.',
            deltas: { patientCare: 4, sustainability: 6, teamWellbeing: -4 },
            setFlags: ['evidence_gabapentin'],
            candidateId: 'cand-41041431',
            evidenceNote:
              'Johan et al. (2025) belyser multimodala strategier mot fantomsmärta — där lokal uppföljning är avgörande för att se verklig patientnytta.',
          },
        ],
      },
    ],
  },
];

export function summarizeWorkdayStyle(balance: WorkdayBalance): {
  title: string;
  summary: string;
} {
  const entries: Array<[keyof WorkdayBalance, number]> = [
    ['patientCare', balance.patientCare],
    ['flow', balance.flow],
    ['teamWellbeing', balance.teamWellbeing],
    ['sustainability', balance.sustainability],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  const top = entries[0][0];

  if (top === 'patientCare') {
    return {
      title: 'I dagens vägval vägde patientens trygghet i stunden tyngst',
      summary:
        'När tidspress och omvårdnad krockade valde du oftast att skydda patienten framför dig — även när det krympte marginalerna för schemat.',
    };
  }
  if (top === 'flow') {
    return {
      title: 'I dagens vägval vägde helheten och flödet för alla patienter tyngst',
      summary:
        'Du höll blicken på hela dagens akutlista och grannsalarna så att inte eftermiddagens patienter och byten skulle strykas.',
    };
  }
  if (top === 'teamWellbeing') {
    return {
      title: 'I dagens vägval vägde teamets ork och hållbara villkor tyngst',
      summary:
        'Du skyddade raster, dygnsvila och arbetsmiljö — utifrån tanken att ett utvilat och tryggt team är grunden för god vård imorgon också.',
    };
  }
  return {
    title: 'I dagens vägval vägde långsiktig utveckling, lärande och hållbarhet tyngst',
    summary:
      'Du valde att stanna upp för systemfrågor, handledning, miljö och evidensgranskning — även när det kostade extra energi i stunden.',
  };
}

export function buildWorkdayConsequences(state: DialogueState): Array<{
  title: string;
  text: string;
  candidateId?: string;
}> {
  const items: Array<{ title: string; text: string; candidateId?: string }> = [];

  if (state.flags.strict_positioning) {
    items.push({
      title: '07:40 · Sal 3 (Astrid & akutlistan)',
      text: 'Astrid fick en lugn och noggrann uppläggning utan tryck- eller KAD-problem, samtidigt som eftermiddagens program fick mindre marginal.',
      candidateId: 'cand-39164036',
    });
  } else if (state.flags.sbar_fasting) {
    items.push({
      title: '07:40 · Fasta mellan avdelning & OP',
      text: 'Glappet i fastarutiner lyftes ur morgonstressen och blev en konkret fråga för samarbetet mellan vårdavdelning och OP.',
      candidateId: 'cand-38187936',
    });
  } else {
    items.push({
      title: '07:40 · Sal 3 & eftermiddagens flöde',
      text: 'Genom att hålla tempot räddades dagens akutlista från strykningar — till priset av tajtare marginaler kring en skör patient.',
      candidateId: 'cand-37437464',
    });
  }

  if (state.flags.called_pediatric_backup) {
    items.push({
      title: '10:15 · Barnortopedi vs. grannsalar',
      text: 'Leo och hans pappa fick trygg förstärkning vid induktion, medan grannsalarnas byten fick vänta på ute-teamet.',
      candidateId: 'cand-38340096',
    });
  } else if (state.flags.green_action) {
    items.push({
      title: '10:15 · Barnmiljö & minskat svinn',
      text: 'Ni undvek onödigt öppnat engångsmaterial och värmde Leo aktivt — en tydlig balansgång mellan grön OP och beredskap.',
      candidateId: 'cand-35487421',
    });
  } else {
    items.push({
      title: '10:15 · 1+1+1 på sal vid barnoperation',
      text: 'Att lösa starten med 1 Op-ssk, 1 An-ssk och 1 USK på sal skyddade ute-teamet för resten av golvet men gjorde kompetensstöd vid barnstart till en nyckelfråga.',
      candidateId: 'cand-39556153',
    });
  }

  if (state.flags.ergo_champion) {
    items.push({
      title: '12:15 · Handledning, ergonomi & egen rast',
      text: 'Sam fick konkret ergonomiskt stöd och en lugn genomgång — men till priset av din egen lunchtid.',
      candidateId: 'cand-35777184',
    });
  } else if (state.flags.structured_handoff) {
    items.push({
      title: '12:15 · Lunchkedjan vs. handledning',
      text: 'Strukturerad 60-sekundersrapport räddade 30-minutersrasterna för alla salar, medan introduktionen fick vänta till efteråt.',
      candidateId: 'cand-34032660',
    });
  } else {
    items.push({
      title: '12:15 · Säga ifrån mitt i ingreppet',
      text: 'Att sätta gräns kring dörröppningar visade civilkurage för en ny kollega, men krävde extra energi för att hålla god stämning.',
      candidateId: 'cand-40503604',
    });
  }

  if (state.flags.operated_tonight) {
    items.push({
      title: '15:35 · Kvällens patient vs. morgondagens team',
      text: 'Höftfrakturen slapp en natt till i väntan, men kvällspasset slet på dygnsvilan och påverkade morgondagens bemanning.',
      candidateId: 'cand-33648740',
    });
  } else if (state.flags.protected_rest) {
    items.push({
      title: '15:35 · 11-timmars dygnsvila vs. väntetid',
      text: 'Teamets vila och morgondagens bemanning värnades i dialog med jouren — med krav på god omvårdnad av patienten över natten.',
      candidateId: 'cand-35896350',
    });
  } else {
    items.push({
      title: '15:35 · Gabapentin-SBAR & evidens',
      text: 'Avvägningen mellan snabb smärtrutin och noggrann evidensgranskning lyfts rakt in i nästa Journal Club.',
      candidateId: 'cand-41089633',
    });
  }

  return items.slice(0, 4);
}
