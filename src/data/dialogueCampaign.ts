import type { RoleId } from '../types';
import type { CandidateId } from './candidates';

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

export type CharacterId = 'astrid' | 'leo' | 'leo_parent' | 'colleague_team' | 'colleague_new' | 'surgeon';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  portrait: [column: number, row: number];
}

// Positions on the transparent three-column, two-row cast sheet.
export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  astrid: { id: 'astrid', name: 'Astrid, 83 år', portrait: [0, 0] },
  colleague_team: { id: 'colleague_team', name: 'Kollega i salsteamet', portrait: [1, 0] },
  colleague_new: { id: 'colleague_new', name: 'Ny kollega', portrait: [2, 0] },
  leo_parent: { id: 'leo_parent', name: 'Leos pappa', portrait: [0, 1] },
  leo: { id: 'leo', name: 'Leo, 7 år', portrait: [1, 1] },
  surgeon: { id: 'surgeon', name: 'Ortopedjouren', portrait: [2, 1] },
};

export interface DialogueLine {
  speaker: CharacterId;
  text: string;
}

export interface DialogueTurn2Choice {
  id: string;
  label: string;
  action: string;
  topicIds: string[];

  closingReply: DialogueLine;
  takeawayHeading: string;
  protectedNote: string;
  tradeoffNote: string;
  deltas: Partial<WorkdayBalance>;
  setFlags?: string[];
  candidateId: CandidateId;
  companionId?: CandidateId;
  evidenceNote: string;
}

export interface DialogueTurn1Choice {
  id: string;
  label: string;
  action: string;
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

export interface DialogueState {
  role: RoleId;
  balance: WorkdayBalance;
  flags: Record<string, boolean>;
  sceneOutcomes: Record<string, DialogueTurn2Choice>;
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
    title: 'Astrid och den försenade morgonstarten',
    image: './scenes/act1-morning-or.jpg',
    imageAlt: 'Morgonljus i modern ortopedisk operationssal med sträckbord',
    getContext: () =>
      'Astrid, 83 år, har höftfraktur och lätt demens. Hon har fastat helt sedan kl. 21:00 i går, även från klara drycker. När hon kommer till Sal 22 är avdelningens preoperativa förberedelser och checklista ofullständiga. Ni behöver komplettera på sal och ligger redan minst 30 minuter efter. Två sköra patienter med höftfraktur väntar.',
    getOpeningLines: () => [
      {
        speaker: 'astrid',
        text: 'Ursäkta… jag är så torr i munnen och lite rädd för det här smala bordet. Kan vi ta det lite lugnt?',
      },
      {
        speaker: 'colleague_team',
        text: 'Vi ligger en halvtimme efter. Tar starten längre tid nu kanske 88-åringen som är planerad till kl. 14 får vänta till i morgon. Hur gör vi?',
      },
    ],
    getTurn1Choices: () => [
      {
        id: 's1-t1-astrid-first',
        label: 'Ge Astrid mer tid vid sträckbordet',
        action:
          'Gå igenom uppläggning, KAD och klämmor i lugn takt med Astrid och teamet. Ta schemat efteråt.',
        topicIds: ['positioning-safety', 'geriatric-delirium'],
        deltas: { patientCare: 10, teamWellbeing: 4, flow: -9 },
        setFlags: ['prioritized_astrid'],
        characterReactions: [
          {
            speaker: 'astrid',
            text: 'Tack, nu känns det lite lugnare.',
          },
          {
            speaker: 'colleague_team',
            text: 'Hon blev mycket lugnare — men nu ligger vi redan över 35 minuter efter inför nästa byte, och draglakanet på bordet känns skört för sidoförflyttning. Vad gör vi?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's1-t2-swap-linen',
            label: 'Byt till flergångslakan och kontrollera tryckpunkter',
            action:
              'Byt draglakanet nu och gör en full kontroll av hälar, saturationsklämma och KAD — och meddela koordinatorn direkt att salen blir minst 30 minuter försenad.',
            topicIds: ['positioning-safety', 'catheter-bladder-safety', 'green-or-materials'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Jag ringer koordinatorn så vi kan se över eftermiddagens program medan ni byter lakan.',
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
              'Studien gäller utrustningstryck hos vuxna. Val av draglakan, KAD och förseningen är separata frågor.',
          },
          {
            id: 's1-t2-keep-moving',
            label: 'Behåll bäddningen och gör en riktad kontroll',
            action:
              'Behåll bäddningen nu när Astrid är lugn, gör en snabb riktad kontroll av KAD-slang och saturationsklämma och rulla igång för att rädda eftermiddagens program.',
            topicIds: ['positioning-safety', 'workflow-roles'],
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
            evidenceNote: 'Översikten säger inte om en kortare kontroll ger samma skydd.',
          },
        ],
      },
      {
        id: 's1-t1-parallel-flow',
        label: 'Fördela förberedelserna parallellt',
        action: 'Låt en i teamet prata med Astrid medan övriga förbereder bord, övervakning och utrustning.',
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
            text: 'Nu hämtar vi in lite tid, men Astrid blir spänd av allt ljud. Grannsalen behöver narkosläkaren så fort vi har sövt. Hur gör vi?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's1-t2-pause-kink',
            label: 'Pausa för en gemensam kontroll',
            action:
              'Ta två helt lugna minuter med en enda röst till Astrid och dubbelkolla tryckpunkter och kateterslang gemensamt, även om grannsalen får vänta en kort stund.',
            topicIds: ['catheter-bladder-safety', 'geriatric-delirium', 'positioning-safety'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Hon lugnade ner sig direkt när rummet blev tyst och allt ligger fritt — nu ringer jag grannsalen att vi blir några minuter sena.',
            },
            takeawayHeading: 'Riktad lugnpaus mitt i ett pressat morgonschema',
            protectedNote:
              'Astrids lugn och en gemensam kontroll av positionering och kateterslang säkrades utan brådska.',
            tradeoffNote: 'Förskjuter narkosläkarens nästa start och krymper tidsmarginalen på grannsalen.',
            deltas: { patientCare: 8, flow: -4, teamWellbeing: 2 },
            setFlags: ['strict_positioning'],
            candidateId: 'cand-25867040',
            companionId: 'cand-39164036',
            evidenceNote:
              'Intervjuerna gäller kommunikation vid demens. Översikten belyser tryck från utrustning. Ingen av artiklarna prövar en två minuter lång paus.',
          },
          {
            id: 's1-t2-delegate-finish',
            label: 'Sänk ljudnivån och fortsätt parallellt',
            action:
              'Dämpa ljudnivån i salen så bara en person pratar med Astrid, medan övriga fortsätter kontrollen parallellt så att induktionen inte försenar grannsalen.',
            topicIds: ['workflow-roles', 'geriatric-delirium'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Nu är vi i gång och läkaren kan gå vidare. Det blev rätt intensivt här inne.',
            },
            takeawayHeading: 'Hög kapacitet för hela golvet med delad uppmärksamhet på sal',
            protectedNote:
              'Dagens akutlista och grannsalens start hölls intakta samtidigt som ljudmiljön dämpades.',
            tradeoffNote:
              'Parallella kontroller ställer högre kognitiva krav på laget och ger mindre utrymme för en skör patient med demens att hinna landa.',
            deltas: { flow: 8, patientCare: -2, teamWellbeing: -4 },
            setFlags: ['fast_paced_morning'],
            candidateId: 'cand-25867040',
            evidenceNote:
              'Tidigare diskuterad på OO. Intervjuerna belyser bemötande vid demens. Effekten av lägre ljudnivå och parallella förberedelser prövades inte.',
          },
        ],
      },
      {
        id: 's1-t1-ward-fasting',
        label: 'Kontakta vårdavdelningen direkt',
        action:
          'Ring vårdavdelningen direkt medan förberedelserna pågår för att stämma av fastan och checklistan inför nästa patient.',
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
            label: 'Ta upp fastan efter morgonstarten',
            action:
              'Lugna Astrid direkt och lägg fullt fokus på henne på sal — och lyft skillnaden i fastarutiner via Omvårdnadsrådet i stället för mitt i morgonstressen.',
            topicIds: ['fasting-thirst-prep', 'psych-safety'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Då tar vi det med avdelningen senare. Jag stannar hos Astrid under tiden.',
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
              'Studien gäller en vätskerutin vid planerad kirurgi. När en fråga ska lyftas på en akut sal avgörs lokalt.',
          },
          {
            id: 's1-t2-call-now',
            label: 'Stäm av fastan för nästa patient nu',
            action:
              'Ta ett kort, sakligt samtal med samordnaren på avdelningen direkt så att dagens två övriga patienter faktiskt får klara drycker enligt rutin.',
            topicIds: ['fasting-thirst-prep', 'safe-surgery-handover'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'De har fullt upp på avdelningen, men nu ska de se över fastan för nästa patient.',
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
              'Översikten ger bakgrund till väntetider. Följ gällande PM och stäm av patientens instruktioner med ansvarig kliniker.',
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
    title: 'Leo ska sövas. Hur fördelar ni stödet?',
    image: './scenes/act2-pediatric-or.jpg',
    imageAlt: 'Varm och lugn pediatrisk förberedelse i nordisk operationssal',
    contextNote: {
      title: '1+1+1 & ute-team',
      text: 'På sal arbetar 1 Op-ssk, 1 An-ssk och 1 USK. Två salar delar på ett ute-team med en extra kollega per yrkesgrupp som hjälper till vid starter, byten och lunchavlösningar.',
    },
    getContext: (state) => {
      const bridge = state.flags.tight_schedule
        ? 'Morgonens försening gör att schemat på golvet redan är tajt när nästa patient rullas fram.'
        : 'Trots att morgonens flöde rullade på är bemanningen utanför salarna tunn just nu.';
      return `${bridge} 7-årige Leo med underarmsfraktur kommer in med sin pappa. Salen är sval, vuxenbordet ger dålig tryckavlastning för barnhälar och ni bemannar salen enligt 1+1+1. Kallar ni in förstärkning från ute-teamet blir grannsalen utan det stödet i 15–20 minuter.`;
    },
    getOpeningLines: () => [
      {
        speaker: 'leo_parent',
        text: 'Han skakar lite, dels för att han fryser och dels för masken. Får jag vara kvar bredvid honom — och är ni tillräckligt många här inne?',
      },
      {
        speaker: 'colleague_team',
        text: 'Ute-teamet behövs snart vid bytet på Sal 18. Ska vi kalla in en kollega utifrån eller lösa starten med oss tre på sal?',
      },
    ],
    getTurn1Choices: () => [
      {
        id: 's2-t1-call-backup',
        label: 'Kalla in stöd under induktionen',
        action:
          'Be ute-teamet komma in under induktionen för extra marginal vid maskinduktion, läkemedel och föräldranärvaro — även om grannsalarnas byten får vänta.',
        topicIds: ['pediatric-ortho', 'workflow-roles'],
        deltas: { patientCare: 10, teamWellbeing: 4, flow: -9 },
        setFlags: ['called_pediatric_backup'],
        characterReactions: [
          {
            speaker: 'leo_parent',
            text: 'Skönt att se att ni tar gott om tid och är flera hos honom.',
          },
          {
            speaker: 'colleague_team',
            text: 'Ute-teamet ställer upp, men nu blir Sal 18 stående i sitt byte i tio minuter. Nu märker jag också att salen är sval och att vi saknar rätt storlek på värmemössa — kör vi igång nu eller väntar på förvärmning?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's2-t2-prewarm-now',
            label: 'Ta fem minuter för förvärmning',
            action:
              'Använd tiden med förstärkning inne till aktiv förvärmning och extra hälavlastning på vuxenbordet innan induktionen startar.',
            topicIds: ['perioperative-hypothermia', 'positioning-safety'],
            closingReply: {
              speaker: 'leo',
              text: 'Åh, täcket är varmt!',
            },
            takeawayHeading: 'Mer tid för Leo och ett senare byte på Sal 18',
            protectedNote: 'Leo fick normotermi, avlastade barnhälar och full personaltäthet vid induktion.',
            tradeoffNote: 'Grannsalarnas byten försenas och belastar ute-teamet strax före lunchrusningen.',
            deltas: { patientCare: 8, flow: -6, teamWellbeing: -2 },
            setFlags: ['prewarmed_child', 'pediatric_safe'],
            candidateId: 'cand-34299991',
            evidenceNote:
              'Fem minuter och hälkontrollen hör till fallet. Översikten anger ingen sådan tidsgräns.',
          },
          {
            id: 's2-t2-start-release-float',
            label: 'Ge kort stöd och släpp tillbaka kollegan',
            action:
              'Lägg värmetäcke direkt och gör en smidig induktion med lekfull avledning så att kollegan från ute-teamet kan återgå till grannsalen inom sju minuter.',
            topicIds: ['pediatric-ortho', 'workflow-roles'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Leo somnade lugnt och ute-teamet hann tillbaka precis när Sal 18 behövde hjälp.',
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
              'Studierna gäller avledning vid induktion. Tidsåtgången och konsekvensen för nästa sal är antaganden i berättelsen.',
          },
        ],
      },
      {
        id: 's2-t1-keep-trio',
        label: 'Fördela uppgifterna inom salsteamet',
        action:
          'Behåll 1+1+1 på sal för att inte dra bort ute-teamet från grannsalarna, och fördela rollerna tydligt mellan er tre inne i rummet.',
        topicIds: ['workflow-roles', 'pediatric-ortho'],
        deltas: { flow: 8, sustainability: 6, patientCare: -4, teamWellbeing: -3 },
        setFlags: ['kept_trio_pediatric'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            text: 'Vem av oss följer ut pappan när Leo sover? Jag är lite orolig för hur vi ska hinna om det blir problem med luftvägen.',
          },
          {
            speaker: 'leo_parent',
            text: 'Går allt bra? Vem visar mig vägen ut när han somnat?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's2-t2-trio-roles',
            label: 'Gå igenom planen tillsammans på sal',
            action:
              'Fördela uppgifterna öppet framför pappan (luftväg, läkemedel/värme och att följa pappan ut) och ha en kollega på beredskap precis utanför dörren.',
            topicIds: ['pediatric-ortho', 'workflow-roles'],
            closingReply: {
              speaker: 'leo_parent',
              text: 'Tack, det kändes mycket tryggare när jag hörde er plan tydligt!',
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
              'Riktlinjen i artikeln gäller främst de yngsta barnen. Den avgör inte bemanningen kring en sjuåring.',
          },
          {
            id: 's2-t2-trio-reconsider',
            label: 'Be om stöd de första fem minuterna',
            action:
              'Ta kollegans oro kring luftvägen på allvar och kalla in fem minuters uppbackning just under induktionen, och lös resten av fallet inom salsteamet.',
            topicIds: ['psych-safety', 'pediatric-ortho'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Då kan vi få hjälp med starten. Vem meddelar Sal 18?',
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
              'Artikeln gäller att våga lyfta behov. Hur länge förstärkningen behövs är en lokal bedömning.',
          },
        ],
      },
      {
        id: 's2-t1-material-green',
        label: 'Skjut upp starten i tio minuter',
        action:
          'Låt ute-teamet stanna vid grannsalarna, men ta tio lugna minuter inne på sal för förvärmning, hälavlastning och tydlig plan före start.',
        topicIds: ['perioperative-hypothermia', 'green-or-materials', 'pediatric-ortho'],
        deltas: { sustainability: 8, patientCare: 6, flow: -7 },
        setFlags: ['green_action', 'prewarmed_child'],
        characterReactions: [
          {
            speaker: 'leo_parent',
            text: 'Så skönt att han får bli varm och hinna vänja sig vid rummet först.',
          },
          {
            speaker: 'colleague_team',
            text: 'Ska vi öppna reservmaterialet direkt? Ligger det kvar utanför blir det en extra dörröppning om ingreppet ändras.',
          },
        ],
        followUpChoices: () => [
          {
            id: 's2-t2-green-keep-closed',
            label: 'Låt reservsetet ligga kvar i förrådet',
            action:
              'Håll reservsetet oöppnat i närförrådet för att undvika onödigt svinn, och hämta bara in det om ingreppet faktiskt ändras.',
            topicIds: ['green-or-materials', 'infection-implants'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Den här gången behövde vi aldrig hämta reservsetet.',
            },
            takeawayHeading: 'Mindre svinn och beredskap vid ändrad plan',
            protectedNote: 'Reservsetet behövdes aldrig och kunde ligga kvar oöppnat.',
            tradeoffNote:
              'Om planen hade ändrats hade någon behövt öppna dörren och hämta setet. Det kunde ha tagit tid.',
            deltas: { sustainability: 10, flow: -2, patientCare: 2 },
            setFlags: ['green_action', 'pediatric_safe'],
            candidateId: 'cand-40767307',
            companionId: 'cand-40503604',
            evidenceNote:
              'Studien visar hur svinn kan undersökas. Den prövade inte var reservsetet ska förvaras. Hur håller vi det tillgängligt utan extra dörröppningar?',
          },
          {
            id: 's2-t2-open-backup',
            label: 'Förbered ett mindre grundset',
            action:
              'Öppna ett litet standardiserat grundset direkt för noll avbrott under barnoperationen, och lyft hellre innehållet i kundanpassade set långsiktigt.',
            topicIds: ['green-or-materials', 'safe-surgery-handover'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Då har vi det vi behöver. Till nästa gång kanske vi kan ändra vad som ingår i setet?',
            },
            takeawayHeading: 'Smidigt flöde idag, långsiktig miljöförbättring via set-översyn',
            protectedNote: 'Inga oväntade avbrott eller dörröppningar under barnoperationen.',
            tradeoffNote:
              'Mer oanvänt engångsmaterial går i soporna här och nu tills de kundanpassade seten uppdateras.',
            deltas: { flow: 6, patientCare: 4, sustainability: -3 },
            setFlags: ['pediatric_safe'],
            candidateId: 'cand-29183168',
            evidenceNote:
              'Resultat från handkirurgi ger en jämförelse. Vilket reservmaterial som behöver finnas framme vid barnortopedi måste bedömas separat.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. 12:15 · SAL 23 — NY KOLLEGA, LUNCHKEDJAN, DUBBELDÄCKARE & DÖRREN
  // =========================================================================
  {
    id: 'scene-midday',
    stepNumber: 3,
    time: '12:15',
    location: 'Sal 23 · Lunchavlösning',
    title: 'En ny kollega behöver stöd vid lunchbytet',
    image: './scenes/act3-midshift-or.jpg',
    imageAlt: 'Ortopedisk operationssal med dubbeldäckare och sterila instrumentgaller',
    getContext: (state) => {
      const carry = state.flags.tight_schedule
        ? 'Förmiddagens förseningar slår nu rakt in i lunchlösningarna.'
        : 'Mitt på dagen är trycket som högst på ute-teamet som ska lösa flera salar i rad.';
      return `${carry} Mitt i en lång höftprotes ska lunchavlösningen ske. En ny kollega kämpar med tunga arbetsmoment, tröttande arbetsställning och osäkerhet kring en salsdörr som öppnats två gånger. Samtidigt väntar två andra salar på lunch — tappar du fem minuter här får sista kollegan inte äta förrän kl. 13:30.`;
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
        id: 's3-t1-coach-colleague',
        label: 'Stanna fem minuter av din rast',
        action: 'Justera arbetshöjd och hjälpmedel med kollegan. Avlösaren hinner då vidare till nästa sal.',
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
            text: 'Du har själv stått på sal hela förmiddagen utan paus. Och dörren då — tar vi upp det nu under pågående protes eller efteråt?',
          },
        ],
        followUpChoices: () => [
          {
            id: 's3-t2-speak-now',
            label: 'Ta upp dörröppningarna direkt',
            action:
              'Säg ifrån kort och sakligt om att hålla dörren stängd under pågående protes och ta ärenden via telefon, innan du går på din kvarvarande lunch.',
            topicIds: ['psych-safety', 'infection-implants'],
            closingReply: {
              speaker: 'colleague_new',
              text: 'Det blev lite tyst ett ögonblick, men dörren hölls faktiskt stängd resten av operationen.',
            },
            takeawayHeading: 'Stark handledning och tydlig gräns — på bekostnad av egen vila',
            protectedNote:
              'Kollegan fick konkret ergonomiskt stöd i rummet och såg hur man kan lyfta en hygienfråga på sal.',
            tradeoffNote:
              'Din egen lunchrast krympte och en rak tillsägelse mitt i ett känsligt moment kan ibland skapa kort friktion i rummet.',
            deltas: { patientCare: 6, sustainability: 6, teamWellbeing: -6 },
            setFlags: ['spoke_up', 'ergo_champion'],
            candidateId: 'cand-40503604',
            companionId: 'cand-39189845',
            evidenceNote:
              'Sambandet med infektion är osäkert. Hur och när vi säger till är en teamfråga. Se även artikeln om att våga säga till.',
          },
          {
            id: 's3-t2-debrief-after',
            label: 'Vänta till genomgången efteråt',
            action:
              'Undvik att bryta fokus mitt i ett känsligt moment av protesen och ta upp dörrtrafiken lugnt i en kort debriefing direkt efteråt.',
            topicIds: ['psych-safety', 'supervision-rotation'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Vi tar det efteråt. Jag vill gärna höra hur ni andra tänker om dörren.',
            },
            takeawayHeading: 'Konstruktiv tajming, men trafiken pågår under ingreppet',
            protectedNote:
              'Kollegans ergonomi och lugn räddades och återkopplingen tas när hela teamet kan lyssna utan stress.',
            tradeoffNote:
              'Risken finns att dörren öppnas fler gånger under just denna protes och att debriefingen hinns bort vid snabbt byte.',
            deltas: { teamWellbeing: 4, sustainability: 6, patientCare: -2 },
            setFlags: ['mentored_novice'],
            candidateId: 'cand-37452720',
            evidenceNote:
              'Ett eftersamtal kan stödja lärandet. En pågående säkerhetsrisk behöver lyftas direkt enligt lokal rutin.',
          },
        ],
      },
      {
        id: 's3-t1-protect-lunch-chain',
        label: 'Prioritera lunchavlösningen',
        action:
          'Ge en rak 60-sekunders rapport om patientläge, kritiska punkter och operationssteg så alla salars raster håller, och ta kollegans frågor lugnt efter operationen.',
        topicIds: ['workflow-roles', 'safe-surgery-handover'],
        deltas: { flow: 8, teamWellbeing: 8, sustainability: -4 },
        setFlags: ['structured_handoff'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            text: 'Tack! Nu hinner jag lösa både Sal 18 och Sal 19 innan kl. 13.',
          },
          {
            speaker: 'colleague_new',
            text: 'Okej, jag förstår att alla måste hinna äta… men jag känner mig fortfarande lite ensam här inne när det är så tungt.',
          },
        ],
        followUpChoices: () => [
          {
            id: 's3-t2-structured-pair',
            label: 'Planera en avstämning om tio minuter',
            action:
              'Be avlösaren titta in till kollegan så snart rundan är klar, och lyft behovet av schemalagd reflektionstid för nya kollegor den här veckan.',
            topicIds: ['supervision-rotation', 'workflow-roles'],
            closingReply: {
              speaker: 'colleague_new',
              text: 'Tack — bara att veta att någon kollar in och att det blir tid för frågor senare hjälper mycket.',
            },
            takeawayHeading: 'Tid för både rast och handledning',
            protectedNote:
              'Alla tre salar fick sina 30-minutersraster i tid och överlämningen skedde strukturerat.',
            tradeoffNote: 'Den nya kollegan fick vänta på hjälp med den tunga arbetsställningen.',
            deltas: { teamWellbeing: 6, flow: 4, sustainability: 4 },
            setFlags: ['structured_handoff'],
            candidateId: 'cand-38187220',
            companionId: 'cand-38922824',
            evidenceNote:
              'Översikten belyser handledning av nya kollegor. Den prövar ingen tiominutersgräns. Vem kan ge stöd direkt om det behövs under avlösningen?',
          },
          {
            id: 's3-t2-check-lines',
            label: 'Kontrollera läget tillsammans före bytet',
            action:
              'Lägg en extra halvminut före avlösningen på gemensam koll av märkta infarter, patientläge och kommande steg i operationen för att minska risken för missförstånd.',
            topicIds: ['safe-surgery-handover', 'workflow-roles'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Skönt — då har vi exakt samma bild av läget om något oväntat händer under din lunch.',
            },
            takeawayHeading: 'Fokus på kärnsäkerhet vid avlösning och lunchflöde',
            protectedNote:
              'Tydlig gemensam lägesbild vid överlämningen och säker lunchkedja för hela golvet.',
            tradeoffNote:
              'Både kollegans ergonomiska belastning och frågan om dörrtrafiken lämnades olösta i detta fall.',
            deltas: { patientCare: 8, flow: 4, sustainability: -3 },
            setFlags: ['structured_handoff'],
            candidateId: 'cand-38922824',
            companionId: 'cand-28437261',
            evidenceNote:
              'SWITCH prövades mellan operationssjuksköterskor. Effekten på avvikelser vid korta lunchbyten är oklar.',
          },
        ],
      },
      {
        id: 's3-t1-address-door-first',
        label: 'Ta upp avbrotten med hela salsteamet',
        action:
          'Markera direkt kring dörröppningarna inför hela salen för att skydda den sterila miljön under protesen och visa kollegan att man får säga ifrån.',
        topicIds: ['infection-implants', 'psych-safety'],
        deltas: { patientCare: 8, teamWellbeing: -3, flow: -4 },
        setFlags: ['spoke_up'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            text: 'Det blev lite tvär ton mot kollegan som bara skulle lämna en grej, men dörren hölls stängd. Nu behöver vi ändå lösa lunchen och kollegans tunga arbetsställning.',
          },
          {
            speaker: 'colleague_new',
            text: 'Skönt att någon sa det högt… jag kände mig osäker på om man får säga till när någon bara sticker in huvudet.',
          },
        ],
        followUpChoices: () => [
          {
            id: 's3-t2-repair-tone',
            label: 'Följ upp enskilt på väg till lunchen',
            action:
              'Följ upp vänligt med kollegan i korridoren på väg till lunchen så ingen tar tillsägelsen personligt — fokus ligger på rutinen.',
            topicIds: ['psych-safety', 'infection-implants'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Jag hörde hur ni pratade efteråt. Nu vet jag hur jag kan ta upp det nästa gång.',
            },
            takeawayHeading: 'Dörrtrafik och samarbete',
            protectedNote: 'Teamet höll dörren stängd och kollegan fick möjlighet att prata om tillsägelsen.',
            tradeoffNote:
              'Samtalet tog tid från avlösningen och kollegan behövde fortfarande hjälp med arbetsställningen.',
            deltas: { teamWellbeing: 6, patientCare: 4 },
            setFlags: ['spoke_up'],
            candidateId: 'cand-42788934',
            evidenceNote:
              'Intervjuerna belyser respekt i teamet. De jämför inte enskild återkoppling med samtal i grupp. Hur kan vi säga ifrån och samtidigt behålla förtroendet?',
          },
          {
            id: 's3-t2-fix-ergo-now',
            label: 'Justera arbetsställningen före bytet',
            action:
              'Använd växlingen till att justera arbetshöjd och avlastningshjälpmedel direkt så att kollegan orkar resten av passet.',
            topicIds: ['ergonomics-radiation', 'supervision-rotation'],
            closingReply: {
              speaker: 'colleague_new',
              text: 'Tack! Det känns verkligen som att arbetsmiljön tas på allvar här.',
            },
            takeawayHeading: 'Både hygienfokus och fysisk avlastning prioriterades',
            protectedNote:
              'Tydliga gränser kring trafiken och konkret ergonomisk förbättring för en ny kollega.',
            tradeoffNote: 'Förlängde lunchväxlingen med flera minuter, vilket kändes av på de andra salarna.',
            deltas: { teamWellbeing: 6, sustainability: 6, flow: -5 },
            setFlags: ['ergo_champion', 'mentored_novice'],
            candidateId: 'cand-33049927',
            evidenceNote:
              'Studien gäller ett utbildningsprogram över tid. Effekten av en enskild justering mättes inte.',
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
    title: 'En sen höftfraktur och en fråga om gabapentin',
    image: './scenes/act4-dusk-corridor.jpg',
    imageAlt: 'Skymningsljus genom sjukhusfönster i Malmö över ett lugnt briefingbord',
    contextNote: {
      title: 'Gabapentin inför amputation',
      text: 'Utgå från nuvarande PM. Förslag om ändrade rutiner går via Omvårdnadsrådet och medicinskt ansvariga inom anestesi och ortopedi.',
    },
    getContext: (state) => {
      const energy =
        state.balance.teamWellbeing < 56
          ? 'Tröttheten efter en tung arbetsdag sitter i kroppen hos flera i laget.'
          : 'Dagen har flutit relativt bra, men klockan tickar snabbt mot kvällspass.';
      return `${energy} Ortopedjouren vill operera en patient med höftfraktur i kväll. En sen start kan ge mindre än 11 timmars dygnsvila inför nästa dagpass. Samtidigt kommer en fråga om smärtlindring inför morgondagens amputation.`;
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
        label: 'Föreslå operation i kväll',
        action:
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
            label: 'Behåll nuvarande PM under granskningen',
            action:
              'Följ nuvarande PM för morgondagens amputation och invänta att Omvårdnadsrådet ihop med anestesi och ortopedi har gått igenom underlaget innan rutinerna ändras.',
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Då följer vi nuvarande PM i morgon. Jag tar med frågan till Omvårdnadsrådet.',
            },
            takeawayHeading: 'Kvällens patient först — gemensam utvärdering före ny rutin',
            protectedNote:
              'Kvällens höftfraktur slapp ytterligare en natt i väntan, och ny läkemedelsrutin hålls tillbaka tills underlaget bedömts av ansvariga.',
            tradeoffNote:
              'Kvällsteamet arbetar tröttare sent på dygnet, morgondagens dagpass tappar bemanning och amputationsrutinen dröjer.',
            deltas: { sustainability: 8, patientCare: 4, teamWellbeing: -4 },
            setFlags: ['evidence_gabapentin', 'dialogue_oncall'],
            candidateId: 'cand-41089633',
            companionId: 'cand-33648740',
            evidenceNote:
              'Översikten gäller långvarig fantomsmärta. Tidpunkten för höftkirurgi kräver en separat medicinsk bedömning.',
          },
          {
            id: 's4-t2-gaba-discuss-anesthesia',
            label: 'Be om en individuell bedömning',
            action:
              'Be anestesiläkare och operatör göra en individuell bedömning för morgondagens patient, och låt Omvårdnadsrådet samla in erfarenheterna framåt.',
            topicIds: ['amputation-gabapentin', 'safe-surgery-handover'],
            closingReply: {
              speaker: 'surgeon',
              text: 'Då pratar jag med anestesiläkaren om patienten i morgon. Rutinen får vi gå igenom tillsammans senare.',
            },
            takeawayHeading: 'Pragmatisk linje här och nu, tyngre belastning på bemanningen',
            protectedNote:
              'Både kvällens höftfraktur och morgondagens amputationspatient tas upp med respektive ansvarig.',
            tradeoffNote:
              'Hög kvällsbelastning sliter på personalen, och individuella upplägg utan gemensam rutin skapar ojämlik vård mellan olika team.',
            deltas: { patientCare: 6, flow: 4, teamWellbeing: -6 },
            setFlags: ['dialogue_oncall'],
            candidateId: 'cand-41041431',
            companionId: 'cand-41089633',
            evidenceNote:
              'Jämför med översikten om långvarig fantomsmärta. Studierna skiljer sig i ålder och behandlingsstart. Ansvarig läkare bedömer patienten.',
          },
        ],
      },
      {
        id: 's4-t1-protect-rest',
        label: 'Föreslå första start i morgon',
        action:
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
            label: 'Be om en bemanningsplan för kvällen',
            action:
              'Låt jouren äga det medicinska beslutet — men kräv att driften löser morgondagens bemanning öppet om fallet körs ikväll så ingen hamnar i otillåten kort vila.',
            topicIds: ['recovery-oncall', 'psych-safety'],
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
              'Enkäten beskriver erfarenheter av kort vila. Bemanning och gällande regler behöver bedömas lokalt.',
          },
          {
            id: 's4-t2-link-gaba-sbar',
            label: 'Lyft båda frågorna till ansvariga',
            action:
              'Säkra god smärtlindring ikväll och start kl. 08 imorgon — och skicka vidare både sena akutstarter och gabapentin vid amputation till Omvårdnadsrådet och medicinskt ansvariga.',
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Det vore skönt att veta hur vi ska göra när vi står här nästa gång vid halv fyra.',
            },
            takeawayHeading: 'Klart besked ikväll och strukturerad uppföljning i verksamheten',
            protectedNote:
              'Teamets återhämtning skyddades och två återkommande gråzoner skickas vidare i rätt forum.',
            tradeoffNote:
              'Kvällens patient väntar till imorgon bitti, och en uppdatering av smärtrutinen tar tid genom beslutsvägarna.',
            deltas: { teamWellbeing: 6, sustainability: 8, patientCare: -3 },
            setFlags: ['evidence_gabapentin', 'dialogue_oncall'],
            candidateId: 'cand-41089633',
            companionId: 'cand-33648740',
            evidenceNote:
              'Underlaget gäller fantomsmärta. Vem samordnar beslut om kvällens höftoperation och bemanning?',
          },
        ],
      },
      {
        id: 's4-t1-evidence-first',
        label: 'Stäm av bemanningen innan ni ger besked',
        action:
          'Stäm av om driften kan täcka morgondagens bemanningslucka innan besked om ikväll — och lyft frågan om gabapentin med medicinskt ansvariga.',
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
            label: 'Invänta beslut om ändrat PM',
            action:
              'Behåll nuvarande smärtrutin tills Omvårdnadsrådet och medicinskt ansvariga tagit ställning till gabapentin-underlaget, och ta ett snabbt samtal med koordinatorn om bemanningen för kvällens höftfraktur.',
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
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
              'Osäker effekt är skäl för kritisk granskning. Ändringar av PM hanteras av medicinskt ansvariga inom anestesi och ortopedi.',
          },
          {
            id: 's4-t2-pilot-follow',
            label: 'Föreslå en avgränsad utvärdering',
            action:
              'Be Omvårdnadsrådet ta fram ett förslag med uppföljning av smärta och biverkningar. Invänta beslut från medicinskt ansvariga inom anestesi och ortopedi.',
            topicIds: ['amputation-gabapentin', 'safe-surgery-handover'],
            closingReply: {
              speaker: 'colleague_team',
              text: 'Då behöver vi också bestämma vem som ska följa upp och när vi ska stämma av.',
            },
            takeawayHeading: 'Ett lokalt förslag kräver tid för uppföljning',
            protectedNote:
              'Omvårdnadsrådet fick ett konkret förslag om att följa upp smärta och biverkningar vid amputation.',
            tradeoffNote:
              'Uppföljningen kräver tid. Nuvarande PM gäller tills medicinskt ansvariga fattar beslut.',
            deltas: { patientCare: 4, sustainability: 6, teamWellbeing: -4 },
            setFlags: ['evidence_gabapentin'],
            candidateId: 'cand-17065896',
            companionId: 'cand-41089633',
            evidenceNote:
              'Studien följde upp fantomsmärta efter amputation. Den avgör inte om gabapentin bör ges före ingreppet. Vilka utfall och biverkningar behöver följas upp?',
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
  if (entries[0][1] === entries[1][1]) {
    return {
      title: 'Flera hänsyn vägde lika tungt',
      summary:
        'Se hur dina prioriteringar skiftade under dagen. Vilka avvägningar vill du diskutera med teamet?',
    };
  }
  const top = entries[0][0];

  if (top === 'patientCare') {
    return {
      title: 'Patientens trygghet vägde tyngst',
      summary: 'Du gav patienten framför dig tid, även när marginalerna i schemat krympte.',
    };
  }
  if (top === 'flow') {
    return {
      title: 'Hela dagens flöde vägde tyngst',
      summary: 'Du tog hänsyn till både grannsalarnas byten och patienterna på akutlistan.',
    };
  }
  if (top === 'teamWellbeing') {
    return {
      title: 'Teamets ork vägde tyngst',
      summary: 'Du gav utrymme för återhämtning och stöd mellan kollegor under passet.',
    };
  }
  return {
    title: 'Lärande och hållbarhet vägde tyngst',
    summary: 'Du gav plats åt frågor om hur teamet kan utveckla sina arbetssätt på längre sikt.',
  };
}

export function buildWorkdayConsequences(state: DialogueState) {
  return WORKDAY_SCENES.flatMap((scene) => {
    const choice = state.sceneOutcomes[scene.id];
    return choice ? [{ title: `${scene.time} · ${scene.location}`, choice }] : [];
  });
}
