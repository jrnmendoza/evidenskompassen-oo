import { professionChoice } from './professionBranches.ts';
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
}

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  astrid: { id: 'astrid', name: 'Astrid, 83 år' },
  colleague_team: { id: 'colleague_team', name: 'Kollega i salsteamet' },
  colleague_new: { id: 'colleague_new', name: 'Ny kollega' },
  leo_parent: { id: 'leo_parent', name: 'Leos pappa' },
  leo: { id: 'leo', name: 'Leo, 7 år' },
  surgeon: { id: 'surgeon', name: 'Ortopedjouren' },
};

export type Expression = 'focused' | 'speaking' | 'concerned' | 'warm';

export interface DialogueLine {
  speaker: CharacterId;
  expression: Exclude<Expression, 'focused'>;
  settlesTo?: 'warm' | 'concerned';
  listeners?: Partial<Record<CharacterId, Exclude<Expression, 'speaking'>>>;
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
  firstArticleId: CandidateId;
  evidenceNote: string;
}

// Both follow-ups retain the first decision's reading, even if the topic changes.
function followUps(firstArticleId: CandidateId, choices: Omit<DialogueTurn2Choice, 'firstArticleId'>[]) {
  return () => choices.map((choice) => ({ ...choice, firstArticleId }));
}

export interface DialogueTurn1Choice {
  exclusiveRole?: RoleId;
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
  conversations?: Record<string, string | undefined>;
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
        expression: 'concerned',
        text: 'Ursäkta… jag är så torr i munnen och lite rädd för det här smala bordet. Kan vi ta det lite lugnt?',
      },
      {
        speaker: 'colleague_team',
        expression: 'concerned',
        text: 'Vi ligger en halvtimme efter. Tar starten längre tid nu kanske 88-åringen som är planerad till kl. 14 får vänta till i morgon. Hur gör vi?',
      },
    ],
    getTurn1Choices: ({ role }) => [
      {
        id: 's1-t1-astrid-first',
        label: 'Ge Astrid mer tid vid sträckbordet',
        action: {
          op_ssk:
            'Gå igenom stöden vid sträckbordet med Astrid och kontrollera var det kan uppstå tryck innan du tar upp förseningen.',
          an_ssk:
            'Berätta för Astrid vad du gör och gå i lugn takt igenom övervakning och slangar inför lägesändringen.',
          usk: 'Gör i ordning stöd och förflyttningshjälpmedel. Fråga Astrid var det skaver och för det vidare till teamet.',
        }[role],
        topicIds: ['positioning-safety', 'geriatric-delirium', 'ergonomics-radiation'],
        deltas: { patientCare: 10, teamWellbeing: 4, flow: -9 },
        setFlags: ['prioritized_astrid'],
        characterReactions: [
          {
            speaker: 'astrid',
            expression: 'warm',
            text: 'Tack, nu känns det lite lugnare.',
          },
          {
            speaker: 'colleague_team',
            expression: 'concerned',
            listeners: { astrid: 'warm' },
            text: 'Hon blev mycket lugnare — men nu ligger vi redan över 35 minuter efter inför nästa byte, och draglakanet på bordet känns skört för sidoförflyttning. Vad gör vi?',
          },
        ],
        followUpChoices: followUps('cand-32501251', [
          {
            id: 's1-t2-swap-linen',
            label: 'Byt till flergångslakan och kontrollera tryckpunkter',
            action: {
              op_ssk:
                'Föreslå byte av draglakan, kontrollera hälarnas läge och flagga för minst 30 minuters försening.',
              an_ssk:
                'Samordna lakanbytet med teamet, kontrollera klämma och slangar efteråt och flagga för minst 30 minuters försening.',
              usk: 'Hämta flergångslakan och hjälp till vid bytet. Visa var stöd behöver flyttas och uppmärksamma teamet på minst 30 minuters försening.',
            }[role],
            topicIds: ['positioning-safety', 'catheter-bladder-safety', 'green-or-materials'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
              text: 'Jag ringer koordinatorn så vi kan se över eftermiddagens program medan ni byter lakan.',
            },
            takeawayHeading: 'Mer tid för Astrid och mindre marginal i eftermiddag',
            protectedNote:
              'Teamet bytte lakan, såg över hälstöden och kontrollerade hur klämma och kateterslang låg.',
            tradeoffNote:
              'Förseningen krymper marginalerna för eftermiddagens sköra akutpatienter och lunchavlösningarna.',
            deltas: { patientCare: 8, sustainability: 6, flow: -8 },
            setFlags: ['strict_positioning', 'tight_schedule'],
            candidateId: 'cand-39164036',
            companionId: 'cand-33314605',
            evidenceNote:
              'Översikten gäller tryck från utrustning och hälstudien jämför förband. Förflyttningsstudien gäller hjälpmedel. Ingen av dem avgör vilket lakan som ska användas här.',
          },
          {
            id: 's1-t2-keep-moving',
            label: 'Behåll bäddningen och gör en riktad kontroll',
            action: {
              op_ssk:
                'Behåll bäddningen och kontrollera tillsammans med teamet var utrustningen ligger mot huden.',
              an_ssk:
                'Behåll bäddningen och kontrollera hur saturationsklämman och slangarna ligger innan ni går vidare.',
              usk: 'Behåll bäddningen och hjälp till att hitta veck eller klämda slangar. Visa vad du ser för ansvarig kollega.',
            }[role],
            topicIds: ['positioning-safety', 'workflow-roles'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
              text: 'Rimlig kompromiss — vi tar de största riskpunkterna snabbt och försöker rädda eftermiddagens program.',
            },
            takeawayHeading: 'Balansgång mellan trygg start och dagens akutflöde',
            protectedNote:
              'Astrid fick ett lugnt mottagande samtidigt som ni undvek att eftermiddagens höftfraktur halkar till imorgon.',
            tradeoffNote:
              'Snabbare kontroll ger mindre utrymme att åtgärda skavande engångsmaterial och kräver hög vaksamhet under hela ingreppet.',
            deltas: { flow: 6, patientCare: 2, teamWellbeing: -2 },
            setFlags: ['balanced_morning'],
            candidateId: 'cand-39164036',
            evidenceNote:
              'Var kan utrustningen trycka mot huden? Studierna jämför inte en riktad kontroll med en fullständig genomgång.',
          },
        ]),
      },
      {
        id: 's1-t1-parallel-flow',
        label: 'Fördela förberedelserna parallellt',
        action: {
          op_ssk: 'Förbered bordsstöd och instrument medan en kollega håller kontakten med Astrid.',
          an_ssk:
            'Håll kontakten med Astrid medan du kopplar övervakningen och kollegorna gör i ordning bordet.',
          usk: 'Ta fram avlastning och glidhjälpmedel medan en kollega berättar för Astrid vad som händer.',
        }[role],
        topicIds: ['workflow-roles', 'geriatric-delirium'],
        deltas: { flow: 9, patientCare: -3, teamWellbeing: -4 },
        setFlags: ['protected_flow'],
        characterReactions: [
          {
            speaker: 'astrid',
            expression: 'concerned',
            text: 'Oj, det händer så mycket runt omkring mig samtidigt… vem ska jag lyssna på?',
          },
          {
            speaker: 'colleague_team',
            expression: 'concerned',
            listeners: { astrid: 'concerned' },
            text: 'Nu hämtar vi in lite tid, men Astrid blir spänd av allt ljud. Grannsalen behöver narkosläkaren så fort vi har sövt. Hur gör vi?',
          },
        ],
        followUpChoices: followUps('cand-31097486', [
          {
            id: 's1-t2-pause-kink',
            label: 'Pausa för en gemensam kontroll',
            action: {
              op_ssk:
                'Be om två lugna minuter och kontrollera stöd och tryckpunkter medan en person pratar med Astrid.',
              an_ssk:
                'Be om två lugna minuter. Håll kontakten med Astrid och gå gemensamt igenom slangar och tryckpunkter.',
              usk: 'Pausa förberedelserna i två minuter och hjälp teamet att se var stöden ligger an. Låt en person prata med Astrid.',
            }[role],
            topicIds: ['catheter-bladder-safety', 'geriatric-delirium', 'positioning-safety'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'warm',
              listeners: { astrid: 'warm' },
              text: 'Hon lugnade ner sig direkt när rummet blev tyst och allt ligger fritt — nu ringer jag grannsalen att vi blir några minuter sena.',
            },
            takeawayHeading: 'En lugn stund för Astrid mitt i morgonens förberedelser',
            protectedNote:
              'Astrids lugn och en gemensam kontroll av positionering och kateterslang säkrades utan brådska.',
            tradeoffNote: 'Förskjuter narkosläkarens nästa start och krymper tidsmarginalen på grannsalen.',
            deltas: { patientCare: 8, flow: -4, teamWellbeing: 2 },
            setFlags: ['strict_positioning'],
            candidateId: 'cand-25867040',
            companionId: 'cand-39164036',
            evidenceNote:
              'Intervjuerna belyser kommunikation vid demens. Översikten gäller tryck från utrustning. Två minuter är ett exempel i berättelsen.',
          },
          {
            id: 's1-t2-delegate-finish',
            label: 'Minska avbrotten och fortsätt parallellt',
            action: {
              op_ssk:
                'Flytta undan bullrigt materialarbete och fortsätt förbereda bordet medan en kollega pratar med Astrid.',
              an_ssk:
                'Fortsätt med övervakningen och förklara ett moment i taget för Astrid medan övriga arbetar tyst.',
              usk: 'Dämpa ljud från vagnar och förpackningar och fortsätt med stöden medan en kollega pratar med Astrid.',
            }[role],
            topicIds: ['workflow-roles', 'geriatric-delirium'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
              settlesTo: 'concerned',
              text: 'Nu är vi i gång och läkaren kan gå vidare. Det blev rätt intensivt här inne.',
            },
            takeawayHeading: 'Tid för grannsalen och delad uppmärksamhet på sal',
            protectedNote:
              'Dagens akutlista och grannsalens start hölls intakta samtidigt som ljudmiljön dämpades.',
            tradeoffNote:
              'Parallella kontroller ställer högre kognitiva krav på laget och ger mindre utrymme för en skör patient med demens att hinna landa.',
            deltas: { flow: 8, patientCare: -2, teamWellbeing: -4 },
            setFlags: ['fast_paced_morning'],
            candidateId: 'cand-21633269',
            companionId: 'cand-25867040',
            evidenceNote:
              'Vilka ljud och samtal går att flytta? Pilotstudien beskriver avbrott vid induktion och intervjuerna gäller bemötande vid demens. Effekten av parallellt arbete är oklar.',
          },
        ]),
      },
      {
        id: 's1-t1-ward-fasting',
        label: 'Kontakta vårdavdelningen direkt',
        action: {
          op_ssk:
            'Stäm av vilka uppgifter som saknas i checklistan och be avdelningen bekräfta förberedelserna för nästa patient.',
          an_ssk:
            'Stäm av uppgifterna om fasta med avdelningen och lyft eventuella oklarheter till ansvarig läkare.',
          usk: 'Kontakta avdelningen om det som saknas på checklistan och förmedla uppgifterna om fasta till anestesisjuksköterskan.',
        }[role],
        topicIds: ['fasting-thirst-prep', 'safe-surgery-handover'],
        deltas: { sustainability: 9, patientCare: 4, flow: -6, teamWellbeing: -2 },
        setFlags: ['challenged_fasting'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            expression: 'concerned',
            listeners: { astrid: 'concerned' },
            text: 'Förstår frustrationen, men just nu blir det lätt försvarsställning på telefon när båda avdelningarna är stressade. Och Astrid ligger ju redan här och fryser lite.',
          },
          {
            speaker: 'astrid',
            expression: 'concerned',
            text: 'Pratar ni om mig? Gjorde jag något fel igår kväll?',
          },
        ],
        followUpChoices: followUps('cand-34106289', [
          {
            id: 's1-t2-sbar-later',
            label: 'Följ upp fastebeskeden efter morgonstarten',
            action: {
              op_ssk:
                'Fokusera på uppläggningen nu. Ta senare upp var checklistan brast med Omvårdnadsrådet.',
              an_ssk:
                'Stanna hos Astrid. Ta efter starten upp hur olika fastebesked upptäcks och följs upp med Omvårdnadsrådet.',
              usk: 'Hjälp Astrid till rätta nu. Beskriv efter starten för Omvårdnadsrådet när uppgifterna saknades i förberedelserna.',
            }[role],
            topicIds: ['fasting-thirst-prep', 'psych-safety'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
              settlesTo: 'warm',
              text: 'Då tar vi det med avdelningen senare. Jag stannar hos Astrid under tiden.',
            },
            takeawayHeading: 'Tid för Astrid nu och uppföljning senare',
            protectedNote:
              'Skillnaden mellan avdelningens och OP:s fastarutiner (och muntorrhet i PPM) adresseras systematiskt.',
            tradeoffNote:
              'En formell SBAR-process tar månader innan den märks i vardagen — nästa veckas patienter kan ändå komma lika torra i munnen.',
            deltas: { sustainability: 8, patientCare: 6, flow: -2 },
            setFlags: ['sbar_fasting'],
            candidateId: 'cand-40159991',
            evidenceNote:
              'Hur följer vi upp motstridiga fastebesked? Mätningarna gäller förbättringsarbete över tid. När frågan ska tas upp avgörs lokalt.',
          },
          {
            id: 's1-t2-call-now',
            label: 'Stäm av fastan för nästa patient nu',
            action: {
              op_ssk:
                'Kontakta avdelningen nu och stäm av vem som uppdaterar checklistan när tiderna flyttas.',
              an_ssk:
                'Kontrollera med avdelningen att nästa patient fått aktuellt fastebesked enligt gällande PM och individuell plan.',
              usk: 'Be avdelningen bekräfta att nästa patient fått besked. Förmedla frågor om fastan till ansvarig sjuksköterska direkt.',
            }[role],
            topicIds: ['fasting-thirst-prep', 'safe-surgery-handover'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
              text: 'De har fullt upp på avdelningen, men nu ska de se över fastan för nästa patient.',
            },
            takeawayHeading: 'Direkt effekt för dagens övriga patienter, men viss friktion',
            protectedNote:
              'Dagens övriga ortopedpatienter på vårdavdelningen får konkret nytta redan inom några timmar.',
            tradeoffNote:
              'Kostar tid mitt i morgonstarten och riskerar spänd ton mellan enheter när bägge sidor har hög arbetsbelastning.',
            deltas: { patientCare: 6, sustainability: 4, flow: -6, teamWellbeing: -3 },
            setFlags: ['sbar_fasting', 'tight_schedule'],
            candidateId: 'cand-34106289',
            companionId: 'cand-29112028',
            evidenceNote:
              'Hur syns ett ändrat besked för patienten och nästa team? Studierna gäller skriftlig information och checklistor. Följ aktuell individuell plan och gällande PM.',
          },
        ]),
      },
      professionChoice('morning', role),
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
        expression: 'concerned',
        listeners: { leo: 'concerned' },
        text: 'Han skakar lite, dels för att han fryser och dels för masken. Får jag vara kvar bredvid honom — och är ni tillräckligt många här inne?',
      },
      {
        speaker: 'colleague_team',
        expression: 'speaking',
        listeners: { leo_parent: 'concerned' },
        text: 'Ute-teamet behövs snart vid bytet på Sal 18. Ska vi kalla in en kollega utifrån eller lösa starten med oss tre på sal?',
      },
    ],
    getTurn1Choices: ({ role }) => [
      {
        id: 's2-t1-call-backup',
        label: 'Kalla in stöd under induktionen',
        action: {
          op_ssk:
            'Be ute-teamet hjälpa till med utrustningen under sövningen så att du kan hålla ordning på det sterila materialet.',
          an_ssk:
            'Be om en extra kollega vid sövningen och stäm av med anestesiteamet vilket stöd som behövs.',
          usk: 'Be ute-teamet komma in med material så att du kan stanna hos Leo och stötta anestesiteamet.',
        }[role],
        topicIds: ['pediatric-ortho', 'workflow-roles'],
        deltas: { patientCare: 10, teamWellbeing: 4, flow: -9 },
        setFlags: ['called_pediatric_backup'],
        characterReactions: [
          {
            speaker: 'leo_parent',
            expression: 'warm',
            text: 'Skönt att se att ni tar gott om tid och är flera hos honom.',
          },
          {
            speaker: 'colleague_team',
            expression: 'concerned',
            text: 'Ute-teamet ställer upp, men nu blir Sal 18 stående i sitt byte i tio minuter. Nu märker jag också att salen är sval och att vi saknar rätt storlek på värmemössa — kör vi igång nu eller väntar på förvärmning?',
          },
        ],
        followUpChoices: followUps('cand-35876723', [
          {
            id: 's2-t2-prewarm-now',
            label: 'Ta fem minuter för förvärmning',
            action: {
              op_ssk:
                'Använd de fem minuterna till att samordna värmningen med teamet och kontrollera Leos hälar på vuxenbordet.',
              an_ssk:
                'Föreslå fem minuters förvärmning före sövningen och stäm av hur ni följer Leos temperatur.',
              usk: 'Ta fram värmetäcke och hälstöd. Hjälp till under de fem minuter som teamet avsatt för förvärmning.',
            }[role],
            topicIds: ['perioperative-hypothermia', 'positioning-safety'],
            closingReply: {
              speaker: 'leo',
              expression: 'speaking',
              settlesTo: 'warm',
              listeners: { leo_parent: 'warm', colleague_team: 'warm' },
              text: 'Åh, täcket är varmt!',
            },
            takeawayHeading: 'Mer tid för Leo och ett senare byte på Sal 18',
            protectedNote: 'Leo fick normotermi, avlastade barnhälar och full personaltäthet vid induktion.',
            tradeoffNote: 'Grannsalarnas byten försenas och belastar ute-teamet strax före lunchrusningen.',
            deltas: { patientCare: 8, flow: -6, teamWellbeing: -2 },
            setFlags: ['prewarmed_child', 'pediatric_safe'],
            candidateId: 'cand-34299991',
            evidenceNote:
              'Översikten gäller temperatur hos barn. Fem minuter och hälavlastningen hör till berättelsen. Bemanningen behöver bedömas lokalt.',
          },
          {
            id: 's2-t2-start-release-float',
            label: 'Avled Leo med lek och stäm av när stödet kan avslutas',
            action: {
              op_ssk:
                'Skapa arbetsro medan Leo får leka. Stäm av med anestesiteamet när kollegan kan återgå till Sal 18.',
              an_ssk:
                'Använd lek för att avleda Leo vid sövningen. Stäm av med teamet när det extra stödet kan släppas.',
              usk: 'Hjälp Leo med en lek som han valt och ta fram täcket. Meddela ute-teamet när ni inte längre behöver hjälp.',
            }[role],
            topicIds: ['pediatric-ortho', 'workflow-roles'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'warm',
              listeners: { leo_parent: 'warm' },
              text: 'Leo somnade lugnt och ute-teamet hann tillbaka precis när Sal 18 behövde hjälp.',
            },
            takeawayHeading: 'Stöd vid sövningen och tid för grannsalen',
            protectedNote:
              'Både Leos induktion och grannsalens flöde hölls ihop genom tydlig tidsram för förstärkningen.',
            tradeoffNote:
              'Kortare förvärmningstid ger mindre värmereserv om ingreppet skulle dra ut på tiden.',
            deltas: { patientCare: 4, flow: 6, teamWellbeing: 2 },
            setFlags: ['pediatric_safe'],
            candidateId: 'cand-35075716',
            companionId: 'cand-40319229',
            evidenceNote:
              'Hur samspelar lek och föräldranärvaro vid sövningen? Studierna om oro avgör inte när en extra kollega kan lämna salen.',
          },
        ]),
      },
      {
        id: 's2-t1-keep-trio',
        label: 'Fördela uppgifterna inom salsteamet',
        action: {
          op_ssk:
            'Planera med salsteamet hur sterila förberedelser och materialhämtning ska fungera utan extra kollega.',
          an_ssk: 'Gå igenom med salsteamet hur ni hjälps åt vid sövningen och vem som följer pappan ut.',
          usk: 'Stäm av vilka saker som ska finnas inom räckhåll och hur du kan hjälpa till vid sövningen utan ute-teamet på sal.',
        }[role],
        topicIds: ['workflow-roles', 'pediatric-ortho'],
        deltas: { flow: 8, sustainability: 6, patientCare: -4, teamWellbeing: -3 },
        setFlags: ['kept_trio_pediatric'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            expression: 'concerned',
            listeners: { leo_parent: 'concerned' },
            text: 'Vem av oss följer ut pappan när Leo sover? Jag är lite orolig för hur vi ska hinna om det blir problem med luftvägen.',
          },
          {
            speaker: 'leo_parent',
            expression: 'speaking',
            settlesTo: 'concerned',
            listeners: { leo: 'concerned' },
            text: 'Går allt bra? Vem visar mig vägen ut när han somnat?',
          },
        ],
        followUpChoices: followUps('cand-35876723', [
          {
            id: 's2-t2-trio-roles',
            label: 'Gör en gemensam genomgång inför sövningen',
            action: {
              op_ssk:
                'Bekräfta vem som sköter materialet och hur ni når kollegan utanför medan anestesiteamet går igenom sin plan.',
              an_ssk:
                'Gå igenom luftväg och övervakning med anestesiteamet inför pappan. Bekräfta vem som följer honom ut och vem som finns i beredskap.',
              usk: 'Visa var utrustningen finns, kom överens om vem som följer pappan och kontrollera hur ni tillkallar kollegan utanför.',
            }[role],
            topicIds: ['pediatric-ortho', 'workflow-roles'],
            closingReply: {
              speaker: 'leo_parent',
              expression: 'warm',
              listeners: { leo: 'warm' },
              text: 'Tack, det kändes mycket tryggare när jag hörde er plan tydligt!',
            },
            takeawayHeading: 'En gemensam plan med förstärkning utanför salen',
            protectedNote:
              'Övriga salar behöll sitt stöd från ute-teamet och salsteamet övade på tydlig ansvarsfördelning vid barnfall.',
            tradeoffNote:
              'Mindre säkerhetsmarginal vid oväntad luftvägskomplikation eller om en ovan narkosläkare söver.',
            deltas: { patientCare: 6, teamWellbeing: 4, flow: 4 },
            setFlags: ['pediatric_safe'],
            candidateId: 'cand-35876723',
            companionId: 'cand-41612559',
            evidenceNote:
              'Vilka förberedelser kan teamet kontrollera tillsammans? Förälderns upplevelse belyses separat. Vem som följer med ut bestäms på sal.',
          },
          {
            id: 's2-t2-trio-reconsider',
            label: 'Stäm av oron och be om stöd de första fem minuterna',
            action: {
              op_ssk:
                'Be om förstärkning de första fem minuterna och fördela om materialuppgifterna tills teamet stämt av läget.',
              an_ssk:
                'Lyft oron för luftvägen med ansvarig anestesiläkare och be om förstärkning under de första fem minuterna.',
              usk: 'Be ute-teamet komma in och hjälp till med utrustningen under de första fem minuterna. Stäm av behovet av fortsatt stöd.',
            }[role],
            topicIds: ['psych-safety', 'pediatric-ortho'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
              text: 'Då kan vi få hjälp med starten. Vem meddelar Sal 18?',
            },
            takeawayHeading: 'Teamet tog upp oron inför sövningen',
            protectedNote:
              'Kollegans uttryckta oro respekterades, vilket sänkte stressen och stärkte tilliten i laget.',
            tradeoffNote:
              'Gör bemanningen mindre förutsägbar för driften och kräver tydliga kriterier för när extra kompetens ska kallas in.',
            deltas: { teamWellbeing: 8, patientCare: 6, flow: -4 },
            setFlags: ['pediatric_safe'],
            candidateId: 'cand-35876723',
            companionId: 'cand-39189845',
            evidenceNote:
              'Vad behöver bekräftas när någon lyfter en oro före sövning? Varken antal medarbetare eller fem minuters stöd prövades i studien.',
          },
        ]),
      },
      {
        id: 's2-t1-material-green',
        label: 'Skjut upp starten i tio minuter',
        action: {
          op_ssk: 'Be om tio minuter för att förbereda bord, hälstöd och material medan teamet värmer Leo.',
          an_ssk:
            'Använd tio minuter till att planera sövning och temperaturkontroll med teamet innan ni börjar.',
          usk: 'Ta tio minuter till att förbereda värmetäcke, stöd och reservmaterial medan ute-teamet hjälper grannsalarna.',
        }[role],
        topicIds: ['perioperative-hypothermia', 'green-or-materials', 'pediatric-ortho'],
        deltas: { sustainability: 8, patientCare: 6, flow: -7 },
        setFlags: ['green_action', 'prewarmed_child'],
        characterReactions: [
          {
            speaker: 'leo_parent',
            expression: 'warm',
            listeners: { leo: 'warm' },
            text: 'Så skönt att han får bli varm och hinna vänja sig vid rummet först.',
          },
          {
            speaker: 'colleague_team',
            expression: 'speaking',
            text: 'Ska vi öppna reservmaterialet direkt? Ligger det kvar utanför blir det en extra dörröppning om ingreppet ändras.',
          },
        ],
        followUpChoices: followUps('cand-34299991', [
          {
            id: 's2-t2-green-keep-closed',
            label: 'Låt reservsetet ligga kvar i förrådet',
            action: {
              op_ssk:
                'Identifiera reservsetet men låt det ligga oöppnat. Bestäm hur du signalerar om det behövs.',
              an_ssk:
                'Stäm av hur teamet kan hämta reservsetet vid behov utan att avbryta övervakningen av Leo.',
              usk: 'Kontrollera var reservsetet finns i förrådet och vem som hämtar det om planen ändras.',
            }[role],
            topicIds: ['green-or-materials', 'infection-implants'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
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
              'Vilket material öppnas i onödan och hur ofta behöver något hämtas? Studierna avgör inte var reservsetet ska ligga.',
          },
          {
            id: 's2-t2-open-backup',
            label: 'Förbered ett mindre grundset',
            action: {
              op_ssk:
                'Gå igenom vilka instrument som behövs direkt och öppna det mindre grundsetet när teamet är överens.',
              an_ssk:
                'Stäm av med operationssjuksköterskan när grundsetet kan öppnas utan att störa sövningen.',
              usk: 'Ta fram det mindre grundsetet och hjälp operationssjuksköterskan att hålla reservmaterialet åtskilt.',
            }[role],
            topicIds: ['green-or-materials', 'safe-surgery-handover'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
              text: 'Då har vi det vi behöver. Till nästa gång kanske vi kan ändra vad som ingår i setet?',
            },
            takeawayHeading: 'Ett mindre grundset och beredskap för komplettering',
            protectedNote: 'Inga oväntade avbrott eller dörröppningar under barnoperationen.',
            tradeoffNote:
              'Mer oanvänt engångsmaterial går i soporna här och nu tills de kundanpassade seten uppdateras.',
            deltas: { flow: 6, patientCare: 4, sustainability: -3 },
            setFlags: ['pediatric_safe'],
            candidateId: 'cand-37058987',
            companionId: 'cand-32473730',
            evidenceNote:
              'Vilket material i engångssetet används sällan? Översikten tar även upp instrumentgaller. Ett mindre set garanterar inte färre avbrott.',
          },
        ]),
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
        expression: 'concerned',
        text: 'Jag känner att axlarna och ryggen redan tar stryk i den här arbetshöjden, och jag tappar lite överblicken… och nyss klev någon in genom dörren igen. Borde jag ha sagt ifrån?',
      },
      {
        speaker: 'colleague_team',
        expression: 'speaking',
        settlesTo: 'concerned',
        listeners: { colleague_new: 'concerned' },
        text: 'Jag står redo att lösa dig på lunch nu, men jag måste lösa Sal 18 och Sal 19 direkt efter. Om vi inte växlar snabbt nu hinner kollegorna där inne inte äta förrän halv två.',
      },
    ],
    getTurn1Choices: ({ role }) => [
      {
        id: 's3-t1-coach-colleague',
        label: 'Hjälp kollegan med arbetsställningen före rasten',
        action: {
          op_ssk: 'Stanna fem minuter och se tillsammans över hur kollegan når instrumenten vid bordet.',
          an_ssk:
            'Stanna fem minuter och hjälp kollegan att placera utrustningen så att monitorn syns utan att kollegan behöver vrida sig.',
          usk: 'Stanna fem minuter och hjälp kollegan att flytta en vagn och få fram avlastningshjälpmedel.',
        }[role],
        topicIds: ['supervision-rotation', 'ergonomics-radiation'],
        deltas: { sustainability: 8, patientCare: 6, teamWellbeing: -6, flow: -2 },
        setFlags: ['mentored_novice', 'ergo_champion'],
        characterReactions: [
          {
            speaker: 'colleague_new',
            expression: 'warm',
            text: 'Vilken skillnad när vi fick ordning på arbetshöjden och överblicken — axlarna slappnade av direkt! Men förlåt att du tappade tid på din egen lunch…',
          },
          {
            speaker: 'colleague_team',
            expression: 'concerned',
            text: 'Du har själv stått på sal hela förmiddagen utan paus. Och dörren då — tar vi upp det nu under pågående protes eller efteråt?',
          },
        ],
        followUpChoices: followUps('cand-35777184', [
          {
            id: 's3-t2-speak-now',
            label: 'Ta upp dörröppningarna direkt',
            action: {
              op_ssk:
                'Lyft dörrtrafiken direkt och stäm av vilka materialönskemål som kan samlas i ett samtal.',
              an_ssk:
                'Påpeka avbrotten direkt och föreslå att frågor utifrån samlas hos en kontaktperson under det känsliga momentet.',
              usk: 'Erbjud dig att samla materialönskemålen och ringa ut dem så att onödiga passager kan undvikas.',
            }[role],
            topicIds: ['psych-safety', 'infection-implants'],
            closingReply: {
              speaker: 'colleague_new',
              expression: 'speaking',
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
              'Sambandet med infektion är osäkert. Att lyfta en risk är en separat teamfråga. Ingen av artiklarna jämför telefon med dörrpassager.',
          },
          {
            id: 's3-t2-debrief-after',
            label: 'Följ upp återkommande dörrpassager efteråt',
            action: {
              op_ssk:
                'Föreslå en genomgång efteråt av vilka instrumentärenden som orsakade onödig dörrtrafik.',
              an_ssk: 'Ta upp efteråt vilka avbrott som störde kommunikationen vid övervakningen.',
              usk: 'Gå efteråt igenom vad som behövde hämtas och vad som hade kunnat finnas på sal från början.',
            }[role],
            topicIds: ['psych-safety', 'supervision-rotation', 'infection-implants'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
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
            companionId: 'cand-40503604',
            evidenceNote:
              'Vad kan vi lära oss av återkommande dörrpassager? Eftersamtalet gäller lärande. En pågående säkerhetsrisk behöver lyftas direkt enligt lokal rutin.',
          },
        ]),
      },
      {
        id: 's3-t1-protect-lunch-chain',
        label: 'Prioritera lunchavlösningen',
        action: {
          op_ssk:
            'Håll rastplanen. Rapportera operationssteg, instrument och kontrollräkning till avlösaren.',
          an_ssk:
            'Håll rastplanen. Rapportera patientläge, övervakning och nästa kritiska moment till avlösaren.',
          usk: 'Håll rastplanen. Visa avlösaren var stöd och material finns och vilka önskemål från teamet som återstår.',
        }[role],
        topicIds: ['workflow-roles', 'safe-surgery-handover'],
        deltas: { flow: 8, teamWellbeing: 8, sustainability: -4 },
        setFlags: ['structured_handoff'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            expression: 'warm',
            text: 'Tack! Nu hinner jag lösa både Sal 18 och Sal 19 innan kl. 13.',
          },
          {
            speaker: 'colleague_new',
            expression: 'concerned',
            text: 'Okej, jag förstår att alla måste hinna äta… men jag känner mig fortfarande lite ensam här inne när det är så tungt.',
          },
        ],
        followUpChoices: followUps('cand-28437261', [
          {
            id: 's3-t2-structured-pair',
            label: 'Planera en avstämning om tio minuter',
            action: {
              op_ssk:
                'Be avlösaren återkomma om tio minuter och följ senare upp vilka instrumentmoment kollegan vill öva på.',
              an_ssk:
                'Planera en avstämning om tio minuter och följ upp vilket stöd kollegan behöver vid övervakningen.',
              usk: 'Be avlösaren titta in om tio minuter. Följ upp vilka moment i materialhanteringen som kollegan vill gå igenom.',
            }[role],
            topicIds: ['supervision-rotation', 'workflow-roles'],
            closingReply: {
              speaker: 'colleague_new',
              expression: 'warm',
              text: 'Tack — bara att veta att någon kollar in och att det blir tid för frågor senare hjälper mycket.',
            },
            takeawayHeading: 'Tid för både rast och handledning',
            protectedNote:
              'Alla tre salar fick sina 30-minutersraster i tid och överlämningen skedde strukturerat.',
            tradeoffNote: 'Den nya kollegan fick vänta på hjälp med den tunga arbetsställningen.',
            deltas: { teamWellbeing: 6, flow: 4, sustainability: 4 },
            setFlags: ['structured_handoff'],
            candidateId: 'cand-38187220',
            companionId: 'cand-34275484',
            evidenceNote:
              'Hur ordnas stöd för nya kollegor under en avlösning? Översikten gäller sjuksköterskor. Tio minuter är ett exempel i berättelsen.',
          },
          {
            id: 's3-t2-check-lines',
            label: 'Kontrollera läget tillsammans före bytet',
            action: {
              op_ssk:
                'Gå igenom operationssteget och instrumentkontrollen med avlösaren och be om bekräftelse före bytet.',
              an_ssk:
                'Gå tillsammans med avlösaren igenom märkta infarter, övervakning och vad ni väntar er härnäst.',
              usk: 'Gå tillsammans med avlösaren igenom hur stöden ligger och vilket reservmaterial som finns på sal.',
            }[role],
            topicIds: ['safe-surgery-handover', 'workflow-roles'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'warm',
              text: 'Skönt — då har vi exakt samma bild av läget om något oväntat händer under din lunch.',
            },
            takeawayHeading: 'En gemensam kontroll före lunchbytet',
            protectedNote:
              'Tydlig gemensam lägesbild vid överlämningen och säker lunchkedja för hela golvet.',
            tradeoffNote:
              'Både kollegans ergonomiska belastning och frågan om dörrtrafiken lämnades olösta i detta fall.',
            deltas: { patientCare: 8, flow: 4, sustainability: -3 },
            setFlags: ['structured_handoff'],
            candidateId: 'cand-34275484',
            companionId: 'cand-38922824',
            evidenceNote:
              'Vid personalbyten observerades vad som föll bort i rapporten. SWITCH-studien mätte självskattningar. Ingen studie prövade en extra halvminut vid lunch.',
          },
        ]),
      },
      {
        id: 's3-t1-address-door-first',
        label: 'Ta upp avbrotten med hela salsteamet',
        action: {
          op_ssk:
            'Lyft dörrtrafiken med hela teamet. Stäm av vilka ärenden nära det sterila fältet som kan samordnas.',
          an_ssk: 'Lyft inför hela teamet hur in- och utpassager påverkar arbetsron vid övervakningen.',
          usk: 'Berätta för salsteamet vilka materialärenden som orsakar extra passager och föreslå en gemensam kontaktväg.',
        }[role],
        topicIds: ['infection-implants', 'psych-safety'],
        deltas: { patientCare: 8, teamWellbeing: -3, flow: -4 },
        setFlags: ['spoke_up'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            expression: 'concerned',
            text: 'Det blev lite tvär ton mot kollegan som bara skulle lämna en grej, men dörren hölls stängd. Nu behöver vi ändå lösa lunchen och kollegans tunga arbetsställning.',
          },
          {
            speaker: 'colleague_new',
            expression: 'speaking',
            text: 'Skönt att någon sa det högt… jag kände mig osäker på om man får säga till när någon bara sticker in huvudet.',
          },
        ],
        followUpChoices: followUps('cand-40503604', [
          {
            id: 's3-t2-repair-tone',
            label: 'Följ upp enskilt hur det kändes att säga till',
            action: {
              op_ssk:
                'Stäm av enskilt hur kollegan upplevde att du sa till. Fråga vad som skulle göra det lättare att lyfta risker för det sterila fältet.',
              an_ssk:
                'Fråga enskilt hur kollegan upplevde tillsägelsen och hur ni kan säga till när avbrott stör övervakningen.',
              usk: 'Stäm av enskilt hur det kändes när du sa till. Fråga hur ni kan lyfta problem vid materialhämtning nästa gång.',
            }[role],
            topicIds: ['psych-safety', 'infection-implants'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
              settlesTo: 'warm',
              text: 'Jag hörde hur ni pratade efteråt. Nu vet jag hur jag kan ta upp det nästa gång.',
            },
            takeawayHeading: 'Dörrtrafik och samarbete',
            protectedNote: 'Teamet höll dörren stängd och kollegan fick möjlighet att prata om tillsägelsen.',
            tradeoffNote:
              'Samtalet tog tid från avlösningen och kollegan behövde fortfarande hjälp med arbetsställningen.',
            deltas: { teamWellbeing: 6, patientCare: 4 },
            setFlags: ['spoke_up'],
            candidateId: 'cand-39189845',
            companionId: 'cand-42788934',
            evidenceNote:
              'Hur kan vi bemöta en kollega som lyfter en risk? Intervjuerna belyser respekt i teamet. Enskild återkoppling jämfördes inte med samtal i grupp.',
          },
          {
            id: 's3-t2-fix-ergo-now',
            label: 'Justera arbetsställningen före bytet',
            action: {
              op_ssk: 'Se över höjd och räckavstånd vid instrumentbordet med kollegan innan du går på rast.',
              an_ssk:
                'Gå igenom räckavstånden vid arbetsbordet med kollegan och flytta utrustning som är svår att nå.',
              usk: 'Flytta vagnen tillsammans med kollegan så att materialet går att nå utan att sträcka sig över bordet.',
            }[role],
            topicIds: ['ergonomics-radiation', 'supervision-rotation'],
            closingReply: {
              speaker: 'colleague_new',
              expression: 'warm',
              text: 'Tack! Det känns verkligen som att arbetsmiljön tas på allvar här.',
            },
            takeawayHeading: 'Både hygienfokus och fysisk avlastning prioriterades',
            protectedNote:
              'Tydliga gränser kring trafiken och konkret ergonomisk förbättring för en ny kollega.',
            tradeoffNote: 'Förlängde lunchväxlingen med flera minuter, vilket kändes av på de andra salarna.',
            deltas: { teamWellbeing: 6, sustainability: 6, flow: -5 },
            setFlags: ['ergo_champion', 'mentored_novice'],
            candidateId: 'cand-35777184',
            evidenceNote:
              'Vilka lyft och räckavstånd går att påverka? Försöket jämförde instrumentbord. Det anger ingen individuell arbetshöjd och gäller inte alla arbetsstationer på sal.',
          },
        ]),
      },
      professionChoice('lunch', role),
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
        expression: 'concerned',
        text: 'Jag vet att klockan drar iväg, men den här äldre patienten har legat med höftfraktur sedan igår kväll. Väntar vi till imorgon bitti får hon ligga ytterligare en natt med smärta och deliriumrisk. Kan vi köra henne ikväll?',
      },
      {
        speaker: 'colleague_team',
        expression: 'concerned',
        text: 'Två i kvällsteamet har dagpass kl. 07:30 imorgon — går fallet sent spricker 11-timmarsvilan eller så saknas personal imorgon bitti. Och förresten: borde vi införa preoperativ gabapentin till morgondagens amputation redan nu?',
      },
    ],
    getTurn1Choices: ({ role }) => [
      {
        id: 's4-t1-operate-tonight',
        label: 'Föreslå operation i kväll',
        action: {
          op_ssk:
            'Beskriv för jouren vad som krävs för att ha sal och instrument klara i kväll. Flagga för avlösningsbehovet i morgon.',
          an_ssk:
            'Lyft patientens väntan och smärta med jouren inför bedömning av kvällsstart. Meddela driften hur vilan påverkas.',
          usk: 'Lyft möjligheten till kvällsstart med jouren. Beskriv när sal och utrustning kan vara klara och vilket stöd som behövs nästa pass.',
        }[role],
        topicIds: ['recovery-oncall', 'geriatric-delirium'],
        deltas: { patientCare: 10, flow: 6, teamWellbeing: -10 },
        setFlags: ['operated_tonight'],
        characterReactions: [
          {
            speaker: 'surgeon',
            expression: 'warm',
            text: 'Tack — för just den här patienten gör det stor skillnad att slippa vänta till imorgon.',
          },
          {
            speaker: 'colleague_team',
            expression: 'concerned',
            text: 'Vi ställer självklart upp för patienten, men nu måste någon stanna hemma imorgon bitti enligt 11-timmarsregeln och då blir dagpasset underbemannat. Och hur tänker du om gabapentin inför amputationen imorgon?',
          },
        ],
        followUpChoices: followUps('cand-33648740', [
          {
            id: 's4-t2-gaba-wait-evidence',
            label: 'Behåll nuvarande PM under granskningen',
            action: {
              op_ssk:
                'Följ nuvarande PM och ta upp med Omvårdnadsrådet hur frågor om smärtplanen fångas vid operationsförberedelserna.',
              an_ssk:
                'Följ nuvarande PM. Be Omvårdnadsrådet och medicinskt ansvariga granska studiernas behandlingsstart och uppföljning.',
              usk: 'Följ nuvarande PM och förmedla patientens frågor till ansvarig sjuksköterska inför genomgången med Omvårdnadsrådet.',
            }[role],
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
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
            evidenceNote:
              'Vilka studier gäller vuxna med behandlingsstart före amputation? Översikten om höftkirurgi gäller tid på dygnet. Ansvarig läkare bedömer patienten.',
          },
          {
            id: 's4-t2-gaba-discuss-anesthesia',
            label: 'Be om en individuell bedömning',
            action: {
              op_ssk:
                'Förmedla frågor om ingreppet och smärtplanen till operatör och anestesiläkare inför deras bedömning.',
              an_ssk:
                'Sammanställ uppgifter om tidigare smärta och be anestesiläkare och operatör bedöma patientens plan.',
              usk: 'Lyssna på patientens frågor om smärta och be ansvarig sjuksköterska ta dem vidare till läkarna för en individuell bedömning.',
            }[role],
            topicIds: ['amputation-gabapentin', 'safe-surgery-handover'],
            closingReply: {
              speaker: 'surgeon',
              expression: 'speaking',
              text: 'Då pratar jag med anestesiläkaren om patienten i morgon. Rutinen får vi gå igenom tillsammans senare.',
            },
            takeawayHeading: 'Pragmatisk linje här och nu, tyngre belastning på bemanningen',
            protectedNote:
              'Både kvällens höftfraktur och morgondagens amputationspatient tas upp med respektive ansvarig.',
            tradeoffNote:
              'Hög kvällsbelastning sliter på personalen, och individuella upplägg utan gemensam rutin skapar ojämlik vård mellan olika team.',
            deltas: { patientCare: 6, flow: 4, teamWellbeing: -6 },
            setFlags: ['dialogue_oncall'],
            candidateId: 'cand-41089633',
            companionId: 'cand-41041431',
            evidenceNote:
              'Jämför deltagarnas ålder, behandlingsstart och uppföljning. Ingen översikt avgör en enskild patients behandling. Ansvarig läkare gör bedömningen.',
          },
        ]),
      },
      {
        id: 's4-t1-protect-rest',
        label: 'Föreslå första start i morgon',
        action: {
          op_ssk:
            'Ta fram en plan för sal och instrument till första start i morgon, förutsatt att jouren bedömer att patienten kan vänta.',
          an_ssk: 'Be jouren bedöma om patienten kan vänta till första start och klargöra planen för natten.',
          usk: 'Förbered en lista över bord och hjälpmedel för första start i morgon om jouren bedömer att det går att vänta.',
        }[role],
        topicIds: ['recovery-oncall', 'psych-safety'],
        deltas: { teamWellbeing: 10, sustainability: 6, patientCare: -6, flow: -4 },
        setFlags: ['protected_rest', 'dialogue_oncall'],
        characterReactions: [
          {
            speaker: 'surgeon',
            expression: 'concerned',
            text: 'Jag hör er om dygnsvilan — men det är jag som bär det medicinska beslutet och ansvarar om hon får delirium eller komplikationer av att ligga en natt till. Hur tryggar vi henne i natt i så fall?',
          },
        ],
        followUpChoices: followUps('cand-33648740', [
          {
            id: 's4-t2-confirm-medical-call',
            label: 'Be om en bemanningsplan vid kvällsstart',
            action: {
              op_ssk:
                'Be driften klargöra vem som kan avlösa vid instrumentbordet i morgon om det blir operation i kväll.',
              an_ssk:
                'Be driften se över tillgången på anestesipersonal nästa pass om teamet behöver arbeta sent.',
              usk: 'Be samordnaren ordna avlösning för återställning av salen i kväll och förberedelser i morgon.',
            }[role],
            topicIds: ['recovery-oncall', 'psych-safety'],
            closingReply: {
              speaker: 'surgeon',
              expression: 'speaking',
              settlesTo: 'warm',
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
            companionId: 'cand-38581363',
            evidenceNote:
              'Enkäten omfattar även undersköterskor. Schemaläggningsstudien mäter bland annat sömn. Studier om operation utanför ordinarie tid kan inte avgöra om en patient kan vänta.',
          },
          {
            id: 's4-t2-link-gaba-sbar',
            label: 'Lyft båda frågorna till ansvariga',
            action: {
              op_ssk:
                'Förmedla salens förutsättningar till jouren och be Omvårdnadsrådet ta frågor om smärtplanen till medicinskt ansvariga.',
              an_ssk:
                'Be jouren klargöra nattens smärtplan. Lyft underlaget om fantomsmärta separat till Omvårdnadsrådet och medicinskt ansvariga.',
              usk: 'Förmedla patientens oro till sjuksköterskan. Lyft morgonens förberedelser med samordnaren och be att PM-frågan går vidare till ansvariga.',
            }[role],
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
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
            companionId: 'cand-35896350',
            evidenceNote:
              'Tre skilda frågor behöver hållas isär. Underlaget gäller långvarig fantomsmärta, kort vila och operation utanför ordinarie tid. Jouren bedömer om patienten kan vänta.',
          },
        ]),
      },
      {
        id: 's4-t1-evidence-first',
        label: 'Stäm av bemanningen innan ni ger besked',
        action: {
          op_ssk:
            'Stäm av instrumentberedskap och avlösning med koordinatorn. Lyft frågan om smärtplanen separat till ansvariga.',
          an_ssk:
            'Kontrollera bemanningen för anestesi med driften och be ansvarig läkare bedöma frågan om smärtbehandling.',
          usk: 'Kartlägg vem som kan hjälpa till vid uppläggning och återställning och förmedla frågor om läkemedel till ansvarig sjuksköterska.',
        }[role],
        topicIds: ['amputation-gabapentin', 'psych-safety', 'recovery-oncall'],
        deltas: { sustainability: 8, patientCare: 4, flow: -4 },
        setFlags: ['evidence_gabapentin'],
        characterReactions: [
          {
            speaker: 'colleague_team',
            expression: 'speaking',
            settlesTo: 'concerned',
            text: 'Precis det är knäckfrågan i Omvårdnadsrådet: väntar vi alltid på perfekta studier händer ingenting, men inför vi något utan starkt stöd kan vi ge sköra patienter onödig sedation och fallrisk.',
          },
          {
            speaker: 'surgeon',
            expression: 'concerned',
            text: 'Håller med om att det är svårt — men jag behöver också ert besked om höftfrakturen ikväll inom tio minuter.',
          },
        ],
        followUpChoices: followUps('cand-38581363', [
          {
            id: 's4-t2-both-structured',
            label: 'Invänta beslut om ändrat PM',
            action: {
              op_ssk:
                'Följ nuvarande PM och meddela koordinatorn vilket stöd som krävs vid nästa operationsstart.',
              an_ssk:
                'Stäm av att aktuell smärtplan följer nuvarande PM och be driften återkomma om bemanningen.',
              usk: 'Följ nuvarande rutin, kontrollera materialbehovet och förmedla bemanningsfrågan till samordnaren.',
            }[role],
            topicIds: ['amputation-gabapentin', 'recovery-oncall'],
            closingReply: {
              speaker: 'surgeon',
              expression: 'warm',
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
            companionId: 'cand-35896350',
            evidenceNote:
              'Underlaget om fantomsmärta är osäkert. Ändringar av PM hanteras av medicinskt ansvariga. Forskning om kort vila avgör inte hur nästa pass ska bemannas.',
          },
          {
            id: 's4-t2-pilot-follow',
            label: 'Föreslå uppföljning av smärta och biverkningar',
            action: {
              op_ssk:
                'Föreslå att Omvårdnadsrådet granskar hur smärtplanen följer med vid överlämning. Invänta medicinskt beslut.',
              an_ssk:
                'Föreslå att Omvårdnadsrådet granskar hur smärta och biverkningar följs över tid. Invänta medicinskt beslut.',
              usk: 'Föreslå att Omvårdnadsrådet följer hur patientens beskrivning av smärta och andra besvär förs vidare. Invänta medicinskt beslut.',
            }[role],
            topicIds: ['amputation-gabapentin', 'safe-surgery-handover'],
            closingReply: {
              speaker: 'colleague_team',
              expression: 'speaking',
              text: 'Då behöver vi också bestämma vem som ska följa upp och när vi ska stämma av.',
            },
            takeawayHeading: 'Ett lokalt förslag kräver tid för uppföljning',
            protectedNote:
              'Omvårdnadsrådet fick ett konkret förslag om att följa upp smärta och biverkningar vid amputation.',
            tradeoffNote:
              'Uppföljningen kräver tid. Nuvarande PM gäller tills medicinskt ansvariga fattar beslut.',
            deltas: { patientCare: 4, sustainability: 6, teamWellbeing: -4 },
            setFlags: ['evidence_gabapentin'],
            candidateId: 'cand-41089633',
            companionId: 'cand-17065896',
            evidenceNote:
              'Vilka utfall och biverkningar bör följas över tid? I jämförelsestudien på vuxna började behandlingen dagen efter amputationen. Den besvarar inte frågan om start före ingreppet.',
          },
        ]),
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
