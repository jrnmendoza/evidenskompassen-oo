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
  evidenceTopicId?: string;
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
  sceneCandidates: Record<string, string | undefined>;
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
  // 1. 07:40 · SAL 22 — ASTRID (83 ÅR) VS. EFTERMIDDAGENS AKUTLISTA
  // =========================================================================
  {
    id: 'scene-morning',
    stepNumber: 1,
    time: '07:40',
    location: 'Sal 22 · Morgonstart',
    title: 'Astrid på sträckbordet — lugn här och nu eller marginal för resten av listan?',
    image: './scenes/act1-morning-or.jpg',
    imageAlt: 'Morgonljus i modern ortopedisk operationssal med sträckbord',
    getContext: () =>
      'Astrid (83 år, höftfraktur och lätt demens) rullas in på Sal 22 från vårdavdelningen. Hon har hållits helt fastande sedan kl. 21 igår utan klara drycker, och flera preoperativa förberedelser är ofullständiga vid ankomst — bland annat saknas färdig checklista och förberedelser från avdelningen som ni nu måste komplettera på plats. Hon är torr i munnen och spänd, samtidigt som ytterligare två sköra höftfrakturer ligger på dagens program — tappar ni minst 30 minuter redan på morgonen riskerar eftermiddagens sista patient att bli struken till imorgon.',
    getOpeningLines: () => [
      {
        speaker: 'astrid',
        text: 'Ursäkta… jag är så torr i munnen och lite rädd för det här smala bordet. Kan vi ta det lite lugnt?',
      },
      {
        speaker: 'colleague_team',
        text: 'Hörni, vi ligger redan en halvtimme efter eftersom vi fick komplettera förberedelserna från avdelningen, och akutlistan är knökfull idag. Om vi drar ut på starten nu riskerar 88-åringen kl. 14 att få fasta ett helt dygn till. Hur väger vi det här?',
      },
    ],
    getTurn1Choices: () => [
      {
        id: 's1-t1-astrid-first',
        label: 'Ge Astrid extra tid för lugn kommunikation och gemensam genomgång vid sträckbordet',
        spokenReply:
          'Ge Astrid några lugna minuter så att hon känner sig trygg och teamet hinner gå igenom läggning, KAD och klämmor ordentligt — och hantera förseningen i schemat efteråt.',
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
            text: 'Hon blev mycket lugnare — men nu ligger vi redan över 35 minuter efter inför nästa byte, och draglakanet på bordet känns skört för sidoförflyttning. Vad gör vi?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's1-t2-swap-linen',
            label: 'Byt till flergångslakan och gör full tryck- och KAD-kontroll trots ny försening',
            spokenReply:
              'Byt draglakanet nu och gör en full kontroll av hälar, saturationsklämma och KAD — och meddela koordinatorn direkt att salen blir minst 30 minuter försenad.',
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
              'Tobiano et al. (2025) visar att utrustningsrelaterade tryckskador på sal (0,56–24,5 %) ofta uppstår kring slangar, klämmor och kontaktytor — ett tydligt skäl till noggrann kontroll, även när tidsmarginalen krymper.',
          },
          {
            id: 's1-t2-keep-moving',
            label: 'Behåll nuvarande bäddning, gör snabb riktad tryckkoll och kom igång direkt',
            spokenReply:
              'Behåll bäddningen nu när Astrid är lugn, gör en snabb riktad kontroll av KAD-slang och saturationsklämma och rulla igång för att rädda eftermiddagens program.',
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
            candidateId: 'cand-39884798',
            evidenceNote:
              'Peterson (2025) beskriver hur hög ålder, skörhet, operationstid och val av positioneringshjälpmedel samverkar för intraoperativ tryckskaderisk — medan avvägningen mot dagens övriga akuta höftfrakturer saknar enkelt facit.',
          },
        ],
      },
      {
        id: 's1-t1-parallel-flow',
        label: 'Arbeta parallellt i högre tempo så dagens övriga akuta höftfrakturer inte stryks',
        spokenReply:
          'Håll tempot uppe för att skydda dagens övriga höftfrakturer: en i laget pratar med Astrid medan övriga förbereder bord, övervakning och utrustning samtidigt.',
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
              'Ta två helt lugna minuter med en enda röst till Astrid och dubbelkolla tryckpunkter och kateterslang gemensamt, även om grannsalen får vänta en kort stund.',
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
            candidateId: 'cand-25867040',
            evidenceNote:
              'Svensk intervjustudie med anestesisjuksköterskor i Göteborg (Krupic et al. 2016) visar att avsatt tid för lugn, tydlig kommunikation och att bekräfta patientens upplevelse tydligt minskar oro hos höftfrakturpatienter med demens på sal.',
          },
          {
            id: 's1-t2-delegate-finish',
            label: 'Sänk ljudnivån direkt men fortsätt parallellt: en lugnar Astrid medan övriga kollar slangar och läge',
            spokenReply:
              'Dämpa ljudnivån i salen så bara en person pratar med Astrid, medan övriga fortsätter kontrollen parallellt så att induktionen inte försenar grannsalen.',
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
              'Arad et al. (2022, 2 184 operationsobservationer) visar att bristande gemensam samordning under incheckning och startfas fördubblar risken för avvikelser längre in i operationen.',
          },
        ],
      },
      {
        id: 's1-t1-ward-fasting',
        label: 'Ta direktkontakt med vårdavdelningen om nattfastan och oförberedd ankomst',
        spokenReply:
          'Ring vårdavdelningen direkt medan förberedelserna pågår för att markera kring nattfastan och oförberedd ankomst och bryta mönstret.',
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
            label: 'Lägg samtalet åt sidan för Astrid nu — lyft fastarutinerna strukturerat via Omvårdnadsrådet',
            spokenReply:
              'Lugna Astrid direkt och lägg fullt fokus på henne på sal — och lyft skillnaden i fastarutiner via Omvårdnadsrådet i stället för mitt i morgonstressen.',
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
              'Wiles & Macdonald (2024) visar att gemensamma vätskepolicys (”Sip til Send”) mellan vårdavdelning och OP signifikant ökar patientnöjdheten (p < 0,001) — nyckeln är tydlig samsyn mellan enheterna.',
          },
          {
            id: 's1-t2-call-now',
            label: 'Ta det korta samtalet med avdelningen direkt så dagens nästa patienter slipper samma sak',
            spokenReply:
              'Ta ett kort, sakligt samtal med samordnaren på avdelningen direkt så att dagens två övriga patienter faktiskt får klara drycker enligt rutin.',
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
            candidateId: 'cand-38741693',
            evidenceNote:
              'Rüggeberg et al. (2024) visar att patienter ofta fastar upp till 12 timmar trots 2-timmarsriktlinjer p.g.a. organisatoriska hinder, utan evidens att klara drycker ökar aspirationsrisken — medan tajmingen för ett samtal mitt i morgonstarten är en lokal samarbetsavvägning.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. 10:15 · SAL 19 — LEO (7 ÅR) & PAPPA VS. AVDELNINGENS BEMANNING (1+1+1)
  // =========================================================================
  {
    id: 'scene-pediatric',
    stepNumber: 2,
    time: '10:15',
    location: 'Sal 19 · Barnortopedi',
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
          'Be ute-teamet komma in under induktionen för extra marginal vid maskinduktion, läkemedel och föräldranärvaro — även om grannsalarnas byten får vänta.',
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
            text: 'Ute-teamet ställer upp, men nu blir Sal 18 stående i sitt byte i tio minuter. Nu märker jag också att salen är sval och att vi saknar rätt storlek på värmemössa — kör vi igång nu eller väntar på förvärmning?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's2-t2-prewarm-now',
            label: 'Lägg 5 minuter på aktiv förvärmning och extra hälavlastning innan masken',
            spokenReply:
              'Använd tiden med förstärkning inne till aktiv förvärmning och extra hälavlastning på vuxenbordet innan induktionen startar.',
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
            candidateId: 'cand-34299991',
            evidenceNote:
              'Nemeth et al. (2021) beskriver hur en obruten värmekedja med aktiv förvärmning före induktion skyddar barn mot perioperativ hypotermi — vilket även stöds av Uçak et al. (2024, 27 RCT:er).',
          },
          {
            id: 's2-t2-start-release-float',
            label: 'Använd förstärkningen för en lugn, snabb induktion så ute-teamet kommer ut direkt',
            spokenReply:
              'Lägg värmetäcke direkt och gör en smidig induktion med lekfull avledning så att kollegan från ute-teamet kan återgå till grannsalen inom sju minuter.',
            topicIds: ['pediatric-ortho', 'workflow-roles'],
            scenarioVote: { scenarioId: 'scen-pediatric-team', optionId: 'ped-workflow-team' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Smidigt avvägt — Leo somnade lugnt och ute-teamet hann tillbaka precis när Sal 18 gulade.',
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
          'Behåll 1+1+1 på sal för att inte dra bort ute-teamet från grannsalarna, och fördela rollerna tydligt mellan er tre inne i rummet.',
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
              'Fördela uppgifterna öppet framför pappan (luftväg, läkemedel/värme och att följa pappan ut) och ha en kollega på snabb stand-by precis utanför dörren.',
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
              'Ta kollegans oro kring luftvägen på allvar och kalla in fem minuters uppbackning just under induktionen, och lös resten av fallet inom salsteamet.',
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
            candidateId: 'cand-39189845',
            evidenceNote:
              'Wright et al. (2024) lyfter att en fungerande säkerhetskultur på sal bygger på att kollegors oro tas på allvar när någon säger ifrån — samtidigt ger forskningen ingen enkel formel för exakt när extra bemanning ska kallas in.',
          },
        ],
      },
      {
        id: 's2-t1-material-green',
        label: 'Behåll 1+1+1 på sal, men skjut upp starten 10 minuter för lugn förvärmning och genomgång',
        spokenReply:
          'Låt ute-teamet stanna vid grannsalarna, men ta tio lugna minuter inne på sal för förvärmning, hälavlastning och tydlig plan före start.',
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
              'Håll reservsetet oöppnat i närförrådet för att undvika onödigt svinn, och hämta bara in det om ingreppet faktiskt ändras.',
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
              'Öppna ett litet standardiserat grundset direkt för noll avbrott under barnoperationen, och lyft hellre innehållet i kundanpassade set långsiktigt.',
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
  // 3. 12:15 · SAL 23 — SAM (NY KOLLEGA), LUNCHKEDJAN, DUBBELDÄCKARE & DÖRREN
  // =========================================================================
  {
    id: 'scene-midday',
    stepNumber: 3,
    time: '12:15',
    location: 'Sal 23 · Höftprotes & lunchavlösning',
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
        text: 'Jag står redo att lösa dig på lunch nu, men jag måste lösa Sal 18 och Sal 19 direkt efter. Om vi inte växlar snabbt nu hinner kollegorna där inne inte äta förrän halv två.',
      },
    ],
    getTurn1Choices: () => [
      {
        id: 's3-t1-coach-sam',
        label: 'Stanna kvar 5 minuter av din egen rast: avlasta Sams arbetsställning och gå igenom läget i lugn och ro',
        spokenReply:
          'Lägg fem minuter av din egen lunch på att justera arbetshöjd, hjälpmedel och ge Sam en lugn genomgång, så hinner avlösaren ändå vidare i tid.',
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
              'Säg ifrån kort och sakligt om att hålla dörren stängd under pågående protes och ta ärenden via telefon, innan du går på din kvarvarande lunch.',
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
            candidateId: 'cand-38187220',
            evidenceNote:
              'Nijkamp et al. (2024, scoping review av 25 studier) visar hur strukturerat introduktionsstöd minskar stress och ”transition shock” hos nya kollegor på operationsavdelning — utan avsatt tid i schemat hamnar ansvaret lätt på enskilda kollegor i skarpt läge.',
          },
          {
            id: 's3-t2-debrief-after',
            label: 'Vänta med dörrfrågan till debriefingen så koncentrationen på protesen inte bryts',
            spokenReply:
              'Undvik att bryta fokus mitt i ett känsligt moment av protesen och ta upp dörrtrafiken lugnt i en kort debriefing direkt efteråt.',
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
            candidateId: 'cand-37452720',
            evidenceNote:
              'Skegg et al. (2023, systematisk översikt av 19 studier) visar att rutinmässig debriefing på sal stärker teamarbete, lärande och psykologisk trygghet — men också att den ofta stryks i vardagen utan tydligt stöd från driften.',
          },
        ],
      },
      {
        id: 's3-t1-protect-lunch-chain',
        label: 'Kör snabb, strukturerad 60-sekunders rapport så hela lunchkedjan håller för alla salar',
        spokenReply:
          'Ge en rak 60-sekunders rapport om patientläge, kritiska punkter och operationssteg så alla salars raster håller, och ta Sams frågor lugnt efter operationen.',
        topicIds: ['workflow-roles', 'safe-surgery-handover'],
        deltas: { flow: 8, teamWellbeing: 8, sustainability: -4 },
        setFlags: ['structured_handoff'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            text: 'Tack! Nu hinner jag lösa både Sal 18 och Sal 19 innan kl. 13 så att ingen kollapsar av blodsockerfall.',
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
              'Be avlösaren titta in till Sam så snart rundan är klar, och lyft behovet av schemalagd reflektionstid för nya kollegor den här veckan.',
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
            evidenceTopicId: 'supervision-rotation',
            evidenceNote:
              'Här finns inget enkelt forskningsfacit för hur en tajt lunchkedja ska vägas mot handledning i stunden — däremot visar litteraturen att nya kollegor mår klart bättre när reflektion och stöd planeras strukturellt i schemat snarare än att konkurrera med raster.',
          },
          {
            id: 's3-t2-check-lines',
            label: 'Lägg en extra halvminut på gemensam säkerhetskoll inför avlösningen (märkning, läge & plan)',
            spokenReply:
              'Lägg en extra halvminut före avlösningen på gemensam koll av märkta infarter, patientläge och kommande steg i operationen så överlämningen blir vattentät.',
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
            candidateId: 'cand-34032660',
            evidenceNote:
              'Abraham et al. (2021, systematisk översikt av 680 855 operationer) visar att intraoperativa personalbyten och avlösningar innebär ökad risk i 7 av 8 registerstudier, och att korta strukturerade avlösningsverktyg tydligt förbättrar informationsöverföringen.',
          },
        ],
      },
      {
        id: 's3-t1-address-door-first',
        label: 'Ta tag i dörröppningarna och avbrotten på sal direkt inför hela rummet',
        spokenReply:
          'Markera direkt kring dörröppningarna inför hela salen för att skydda den sterila miljön under protesen och visa Sam att man får säga ifrån.',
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
              'Följ upp vänligt med kollegan i korridoren på väg till lunchen så ingen tar tillsägelsen personligt — fokus ligger på rutinen.',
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
              'Använd växlingen till att justera arbetshöjd och avlastningshjälpmedel direkt så att Sam orkar resten av passet.',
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
          'Prioritera patienten ikväll för att undvika ännu en natt med smärta, fasta och deliriumrisk — och flagga dygnsvilan skriftligt till driften så morgondagens lucka löses formellt.',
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
            label: 'Behåll nuvarande smärtrutin tills Omvårdnadsrådet och ansvariga läkare utvärderat underlaget',
            spokenReply:
              'Följ nuvarande PM för morgondagens amputation och invänta att Omvårdnadsrådet ihop med anestesi och ortopedi har gått igenom underlaget innan rutinerna ändras.',
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-pain-amputation' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Rimligt bromsat — då står vi stadigare när vi väl bestämmer oss, även om morgondagens patient följer nuvarande rutin.',
            },
            takeawayHeading: 'Kvällens patient först — gemensam utvärdering före ny rutin',
            protectedNote:
              'Kvällens höftfraktur slapp ytterligare en natt i väntan, och ny läkemedelsrutin hålls tillbaka tills underlaget bedömts av ansvariga.',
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
            label: 'Lyft gabapentin till individuell bedömning med anestesi & ortopedi inför imorgon',
            spokenReply:
              'Be anestesiläkare och operatör göra en individuell bedömning för morgondagens patient, och låt Omvårdnadsrådet samla in erfarenheterna framåt.',
            topicIds: ['amputation-gabapentin', 'safe-surgery-handover'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-pain-amputation' },
            closingReply: {
              speaker: 'surgeon',
              text: 'Rimligt — en individuell bedömning imorgon och en samlad genomgång av rutinen längre fram.',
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
        label: 'Förorda första start imorgon bitti för att skydda 11-timmars dygnsvila & morgondagens team',
        spokenReply:
          'Förorda första start kl. 08 imorgon bitti om patienten är medicinskt stabil ikväll, för att skydda 11-timmarsvilan och undvika strykningar imorgon.',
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
              'Låt jouren äga det medicinska beslutet — men kräv att driften löser morgondagens bemanning öppet om fallet körs ikväll så ingen hamnar i otillåten kort vila.',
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
            label: 'Säkra morgondagens start och ta vidare både dygnsvila och gabapentin-PM via Omvårdnadsrådet',
            spokenReply:
              'Säkra god smärtlindring ikväll och start kl. 08 imorgon — och skicka vidare både sena akutstarter och gabapentin vid amputation till Omvårdnadsrådet och medicinskt ansvariga.',
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-pain-amputation' },
            closingReply: {
              speaker: 'colleague_team',
              text: 'Klokt — det här är ju precis gråzoner som behöver ett tydligt gemensamt arbetssätt i stället för ad hoc-beslut kl. halv fyra.',
            },
            takeawayHeading: 'Klart besked ikväll och strukturerad uppföljning i verksamheten',
            protectedNote:
              'Teamets återhämtning skyddades och två återkommande gråzoner skickas vidare i rätt forum.',
            tradeoffNote:
              'Kvällens patient väntar till imorgon bitti, och en uppdatering av smärtrutinen tar tid genom beslutsvägarna.',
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
        label: 'Villkora kvällsfallet med bemanningsstöd från driften — och ta ställning till gabapentin-PM',
        spokenReply:
          'Kolla först om driften kan täcka morgondagens bemanningslucka innan besked om ikväll — och ta samtidigt ställning till om gabapentin ska prövas eller invänta tydligare PM.',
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
            label: 'Invänta uppdaterat PM kring gabapentin — och lös kvällens bemanning i dialog med driften',
            spokenReply:
              'Behåll nuvarande smärtrutin tills Omvårdnadsrådet och medicinskt ansvariga tagit ställning till gabapentin-underlaget, och ta ett snabbt samtal med koordinatorn om bemanningen för kvällens höftfraktur.',
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
            scenarioVote: { scenarioId: 'scen-fasting-prep', optionId: 'prep-pain-amputation' },
            closingReply: {
              speaker: 'surgeon',
              text: 'Bra struktur — då vet alla vem som beslutar vad, så ringer jag koordinatorn direkt så löser vi kvällsplanen.',
            },
            takeawayHeading: 'Avvaktande kring nytt PM och tydlig dialog med driften',
            protectedNote:
              'Ni undviker att ändra läkemedelsrutin utan tydligt stöd och löser kvällens bemanningsfråga tillsammans med koordinatorn.',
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
              'Om anestesi och ortopedi ser nytta för utvalda patienter kan ni pröva ett avgränsat upplägg och följa upp både smärta och biverkningar via Omvårdnadsrådet.',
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
            evidenceTopicId: 'amputation-gabapentin',
            evidenceNote:
              'Här handlar vägvalet mer om hur enheten inför och följer upp nya rutiner lokalt än om en enskild studie: eftersom forskningen om preventiv gabapentin vid amputation spretar (Abrishami et al. 2025; Johan et al. 2025) kräver ett pilotupplägg tydliga mått på både smärta och biverkningar som yrsel och sedation.',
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
      title: '07:40 · Sal 22 (Astrid & akutlistan)',
      text: 'Astrid fick en lugn och noggrann uppläggning utan tryck- eller KAD-problem, samtidigt som eftermiddagens program fick mindre marginal.',
      candidateId: state.sceneCandidates['scene-morning'],
    });
  } else if (state.flags.sbar_fasting) {
    items.push({
      title: '07:40 · Fasta & förberedelser (avdelning & OP)',
      text: 'Glappet i fastarutiner och preoperativa förberedelser lyftes ur morgonstressen och blev en konkret fråga för samarbetet mellan vårdavdelning och OP.',
      candidateId: state.sceneCandidates['scene-morning'],
    });
  } else {
    items.push({
      title: '07:40 · Sal 22 & eftermiddagens flöde',
      text: 'Genom att hålla tempot räddades dagens akutlista från strykningar — till priset av tajtare marginaler kring en skör patient.',
      candidateId: state.sceneCandidates['scene-morning'],
    });
  }

  if (state.flags.called_pediatric_backup) {
    items.push({
      title: '10:15 · Barnortopedi vs. grannsalar',
      text: 'Leo och hans pappa fick trygg förstärkning vid induktion, medan grannsalarnas byten fick vänta på ute-teamet.',
      candidateId: state.sceneCandidates['scene-pediatric'],
    });
  } else if (state.flags.green_action) {
    items.push({
      title: '10:15 · Barnmiljö & minskat svinn',
      text: 'Ni undvek onödigt öppnat engångsmaterial och värmde Leo aktivt — en tydlig balansgång mellan grön OP och beredskap.',
      candidateId: state.sceneCandidates['scene-pediatric'],
    });
  } else {
    items.push({
      title: '10:15 · 1+1+1 på sal vid barnoperation',
      text: 'Att lösa starten med 1 Op-ssk, 1 An-ssk och 1 USK på sal skyddade ute-teamet för resten av golvet men gjorde kompetensstöd vid barnstart till en nyckelfråga.',
      candidateId: state.sceneCandidates['scene-pediatric'],
    });
  }

  if (state.flags.ergo_champion) {
    items.push({
      title: '12:15 · Handledning, ergonomi & egen rast',
      text: 'Sam fick konkret ergonomiskt stöd och en lugn genomgång — men till priset av din egen lunchtid.',
      candidateId: state.sceneCandidates['scene-midday'],
    });
  } else if (state.flags.structured_handoff) {
    items.push({
      title: '12:15 · Lunchkedjan vs. handledning',
      text: 'Strukturerad 60-sekundersrapport räddade 30-minutersrasterna för alla salar, medan introduktionen fick vänta till efteråt.',
      candidateId: state.sceneCandidates['scene-midday'],
    });
  } else {
    items.push({
      title: '12:15 · Säga ifrån mitt i ingreppet',
      text: 'Att sätta gräns kring dörröppningar visade civilkurage för en ny kollega, men krävde extra energi för att hålla god stämning.',
      candidateId: state.sceneCandidates['scene-midday'],
    });
  }

  if (state.flags.operated_tonight) {
    items.push({
      title: '15:35 · Kvällens patient vs. morgondagens team',
      text: 'Höftfrakturen slapp en natt till i väntan, men kvällspasset slet på dygnsvilan och påverkade morgondagens bemanning.',
      candidateId: state.sceneCandidates['scene-dusk'],
    });
  } else if (state.flags.protected_rest) {
    items.push({
      title: '15:35 · 11-timmars dygnsvila vs. väntetid',
      text: 'Teamets vila och morgondagens bemanning värnades i dialog med jouren — med krav på god omvårdnad av patienten över natten.',
      candidateId: state.sceneCandidates['scene-dusk'],
    });
  } else {
    items.push({
      title: '15:35 · Gabapentin-PM & kliniskt underlag',
      text: 'Avvägningen mellan nytt smärt-PM och försiktighet med biverkningar togs vidare strukturerat via Omvårdnadsrådet och ansvariga läkare.',
      candidateId: state.sceneCandidates['scene-dusk'],
    });
  }

  return items.slice(0, 4);
}
