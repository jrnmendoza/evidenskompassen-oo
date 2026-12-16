import type { RoleId } from '../types';
import type { CandidateId } from './candidates';
import type { DialogueTurn1Choice, DialogueTurn2Choice } from './dialogueCampaign';

type Ending = Omit<DialogueTurn2Choice, 'firstArticleId'>;
type Branch = Omit<DialogueTurn1Choice, 'followUpChoices' | 'exclusiveRole'> & {
  firstArticleId: CandidateId;
  endings: [Ending, Ending];
};

// Branch IDs stay in the local story. The ballot uses the same topic and answer IDs for everyone.
const branches: Record<'morning' | 'lunch', Record<RoleId, Branch>> = {
  morning: {
    op_ssk: {
      id: 'op-count',
      followUpPrompt: 'Hur får ni arbetsro under räkningen?',
      label: 'Planera den första kontrollräkningen',
      action:
        'Samla den som ska räkna med dig och gå igenom vad som behöver vara klart vid instrumentbordet.',
      firstArticleId: 'cand-38600519',
      topicIds: ['workflow-roles'],
      deltas: { patientCare: 5, flow: -3 },
      characterReactions: [
        { speaker: 'astrid', expression: 'warm', text: 'Det känns bättre när jag vet vad ni håller på med.' },
        {
          speaker: 'colleague_team',
          expression: 'speaking',
          listeners: { astrid: 'warm' },
          text: 'Vi väntar på besked om ett extra instrument. Nu ringer Sal 18 också.',
        },
      ],
      endings: [
        {
          id: 'op-count-instrument',
          label: 'Red ut instrumentfrågan före räkningen',
          action: 'Be om besked om extrainstrumentet innan ni börjar. Låt en annan kollega ta samtalet.',
          topicIds: ['workflow-roles'],
          closingReply: {
            speaker: 'colleague_team',
            expression: 'speaking',
            text: 'Då har vi materiallistan klar när vi börjar räkna.',
          },
          takeawayHeading: 'Färre frågor vid bordet',
          protectedNote: 'Ni redde ut ett möjligt avbrott i förväg.',
          tradeoffNote: 'Det tog tid att få besked och en kollega fick lämna sin förberedelse.',
          deltas: { patientCare: 5, flow: -4 },
          candidateId: 'cand-38600519',
          evidenceNote:
            'Studien kartlade avbrott vid den första räkningen. Den jämförde inte olika sätt att hantera telefonsamtal.',
        },
        {
          id: 'op-count-responsibility',
          label: 'Fördela ansvar för kompresser och avbrott',
          action:
            'Gå igenom vem som bekräftar antalet kompresser och hur ni hanterar en avbruten räkning enligt lokal rutin.',
          topicIds: ['workflow-roles'],
          closingReply: {
            speaker: 'colleague_team',
            expression: 'speaking',
            text: 'Jag tar frågorna om material innan vi börjar. Sedan räknar vi tillsammans.',
          },
          takeawayHeading: 'Tydliga roller vid räkningen',
          protectedNote: 'Båda vet hur ni ska agera om räkningen avbryts.',
          tradeoffNote: 'Under tiden väntar Sal 18 på återkoppling.',
          deltas: { teamWellbeing: 5, sustainability: 3, flow: -4 },
          candidateId: 'cand-24908834',
          evidenceNote:
            'Intervjuerna handlar om samarbete och ansvar för kompressräkning. Följ lokal rutin vid avbrott.',
        },
      ],
    },
    an_ssk: {
      id: 'an-dialogue',
      followUpPrompt: 'Vem stannar hos Astrid under avstämningen?',
      label: 'Låt Astrid styra tempot i anestesisamtalet',
      action:
        'Ta reda på vad Astrid vill veta innan du kopplar övervakningen. Kom överens om hur hon kan be om en paus.',
      firstArticleId: 'cand-25867040',
      topicIds: ['geriatric-delirium'],
      deltas: { patientCare: 6, flow: -4 },
      characterReactions: [
        {
          speaker: 'astrid',
          expression: 'concerned',
          text: 'Jag blir rädd när jag inte vet vad som ska hända. Kan du stanna här?',
        },
        {
          speaker: 'colleague_team',
          expression: 'speaking',
          listeners: { astrid: 'concerned' },
          text: 'Anestesiläkaren vill stämma av med dig. Jag kan vara kvar här eller hjälpa till med förberedelserna.',
        },
      ],
      endings: [
        {
          id: 'an-dialogue-one-step',
          label: 'Stanna vid huvudändan och förklara ett steg i taget',
          action:
            'Behåll kontakten med Astrid. Be läkaren komma till er och ge Astrid tid att svara mellan momenten.',
          topicIds: ['geriatric-delirium'],
          closingReply: {
            speaker: 'astrid',
            expression: 'warm',
            text: 'Nu vet jag vad den där klämman är till för.',
          },
          takeawayHeading: 'En röst nära Astrid',
          protectedNote: 'Astrid fick tid att ställa frågor till samma person.',
          tradeoffNote: 'Avstämningen med läkaren fick anpassas till samtalet vid bordet.',
          deltas: { patientCare: 6, flow: -4 },
          candidateId: 'cand-25867040',
          evidenceNote:
            'Anestesisjuksköterskor beskrev bemötande vid demens och höftfraktur. Intervjuerna avgör inte hur länge ett samtal ska pågå.',
        },
        {
          id: 'an-dialogue-continuity',
          label: 'För över samtalet till en namngiven kollega',
          action:
            'Presentera kollegan för Astrid. Berätta tillsammans vad ni kommit överens om innan du stämmer av med läkaren.',
          topicIds: ['geriatric-delirium'],
          closingReply: {
            speaker: 'colleague_team',
            expression: 'speaking',
            text: 'Jag sitter kvar här. Ni har kommit överens om ett tecken för paus, eller hur?',
          },
          takeawayHeading: 'Samma överenskommelse vid bytet',
          protectedNote: 'Kollegan fick höra vad som gjorde Astrid trygg medan du kunde prata med läkaren.',
          tradeoffNote: 'En ny kontakt kan kräva att ni tar om delar av samtalet.',
          deltas: { flow: 4, teamWellbeing: -3 },
          candidateId: 'cand-40190900',
          evidenceNote:
            'Studien gäller kontinuitet i anestesisjuksköterskors samtal med patienter. Den prövade inte just detta byte vid demens.',
        },
      ],
    },
    usk: {
      id: 'usk-checklist',
      followUpPrompt: 'Vad vill du följa upp vid nästa kontroll?',
      label: 'Få med dina observationer i säkerhetskontrollen',
      action:
        'Visa teamet vilka uppgifter som saknas från avdelningen och fråga när du ska ta upp det du sett vid uppläggningen.',
      firstArticleId: 'cand-37303377',
      topicIds: ['safe-surgery-handover'],
      deltas: { teamWellbeing: 4, flow: -3 },
      characterReactions: [
        {
          speaker: 'astrid',
          expression: 'concerned',
          text: 'Det trycker under foten när jag ligger så här.',
        },
        {
          speaker: 'colleague_team',
          expression: 'speaking',
          text: 'Vi justerar stödet tillsammans nu. Avdelningen ska komplettera rapporten.',
        },
      ],
      endings: [
        {
          id: 'usk-checklist-owner',
          label: 'Bekräfta vem som följer upp luckorna',
          action:
            'Stäm av med ansvarig sjuksköterska vem som tar emot kompletteringen och hur teamet får veta att frågan är löst.',
          topicIds: ['safe-surgery-handover'],
          closingReply: {
            speaker: 'colleague_team',
            expression: 'speaking',
            text: 'Jag tar emot samtalet och återkopplar till er innan vi går vidare.',
          },
          takeawayHeading: 'En tydlig mottagare',
          protectedNote: 'Den saknade informationen fick en utsedd mottagare.',
          tradeoffNote: 'Teamet behövde avsätta tid för ytterligare en avstämning.',
          deltas: { teamWellbeing: 6, flow: -3 },
          candidateId: 'cand-37303377',
          evidenceNote:
            'Den svenska enkäten gäller undersköterskans roll i WHO:s checklista. Avdelningens förberedelselista är en annan kontroll. Ansvar fördelas enligt lokal rutin.',
        },
        {
          id: 'usk-checklist-position',
          label: 'Lyft det ändrade fotstödet vid time-out',
          action:
            'Berätta vid teamets time-out hur stödet ändrades och be den ansvariga kollegan bekräfta att läget kontrollerats igen.',
          topicIds: ['safe-surgery-handover'],
          closingReply: {
            speaker: 'colleague_team',
            expression: 'speaking',
            text: 'Då tar vi med den nya placeringen när vi går igenom patientläget.',
          },
          takeawayHeading: 'Ändringen blev känd i hela teamet',
          protectedNote: 'Din observation följde med till den gemensamma kontrollen.',
          tradeoffNote: 'En kollega fick ta över en del av materialförberedelserna.',
          deltas: { patientCare: 5, teamWellbeing: -2 },
          candidateId: 'cand-19719811',
          evidenceNote:
            'I enkäten ingick undersköterskor och frågor om kontroll av patientläge. Studien mätte attityder till time-out, inte effekten av att flytta ett stöd.',
        },
      ],
    },
  },
  lunch: {
    op_ssk: {
      id: 'op-sterile',
      followUpPrompt: 'Hur bekräftar ni vilket instrument som tillkommit?',
      label: 'Lämna över det sterila instrumentbordet',
      action:
        'Gå igenom instrumentbordet med avlösaren och stäm av vilka instrument som tillkommit under ingreppet.',
      firstArticleId: 'cand-38922824',
      topicIds: ['workflow-roles'],
      deltas: { patientCare: 5, flow: -3 },
      characterReactions: [
        {
          speaker: 'colleague_new',
          expression: 'speaking',
          text: 'Det kom in ett extra instrument efter att vi började.',
        },
        {
          speaker: 'colleague_team',
          expression: 'speaking',
          text: 'Jag tar över bordet. Rapporten är klar, men jag vill dubbelkolla tillägget.',
        },
      ],
      endings: [
        {
          id: 'op-sterile-switch',
          label: 'Använd frågestunden i SWITCH',
          action:
            'Gå tillbaka till instrument och kontrollräkning i rapportstödet. Be avlösaren ta upp kvarvarande frågor innan bytet.',
          topicIds: ['workflow-roles'],
          closingReply: {
            speaker: 'colleague_team',
            expression: 'warm',
            text: 'Nu vet jag var instrumentet ligger och vad som tillkommit.',
          },
          takeawayHeading: 'Frågor fick plats vid bordet',
          protectedNote: 'Avlösaren kunde få tillägget förklarat i sitt sammanhang.',
          tradeoffNote: 'Avlösningen i nästa sal fick vänta medan ni stämde av.',
          deltas: { teamWellbeing: 5, flow: -4 },
          candidateId: 'cand-38922824',
          evidenceNote:
            'SWITCH studerades hos operationssjuksköterskor. De skattade sin egen prestation. Studien mätte inte antalet kvarglömda instrument.',
        },
        {
          id: 'op-sterile-compare',
          label: 'Stäm av tillägget mot dokumentationen',
          action:
            'Be den cirkulerande kollegan läsa upp noteringen om instrumentet. Jämför med avlösarens uppgifter före bytet.',
          topicIds: ['workflow-roles'],
          closingReply: {
            speaker: 'colleague_team',
            expression: 'speaking',
            text: 'Vi har samma uppgift om tillägget på båda håll.',
          },
          takeawayHeading: 'En gemensam bild av tillägget',
          protectedNote: 'Ni kunde upptäcka om något fallit bort mellan rapport och dokumentation.',
          tradeoffNote: 'Den cirkulerande kollegan fick skjuta på ett annat ärende.',
          deltas: { patientCare: 5, flow: -3 },
          candidateId: 'cand-34275484',
          evidenceNote:
            'Pilotstudien följde informationsbortfall hos instrumenterande och cirkulerande personal vid byten. Den isolerade inte effekten av högläsning vid lunch.',
        },
      ],
    },
    an_ssk: {
      id: 'an-monitor',
      followUpPrompt: 'Hur återupptar ni rapporten efter avbrottet?',
      label: 'Samordna bytet vid anestesiarbetsplatsen',
      action:
        'Gå med avlösaren igenom vad som har ändrats under ingreppet. Avsätt tid för frågor vid monitorn.',
      firstArticleId: 'cand-28437261',
      topicIds: ['workflow-roles'],
      deltas: { patientCare: 4, flow: -2 },
      characterReactions: [
        {
          speaker: 'colleague_new',
          expression: 'speaking',
          text: 'Sal 18 undrar var de kan hitta en reservkabel. Jag kan hjälpa dem om jag vet vem jag ska fråga.',
        },
        {
          speaker: 'colleague_team',
          expression: 'concerned',
          text: 'Jag har hört rapporten fram till avbrottet. Vi har övervakningen kvar.',
        },
      ],
      endings: [
        {
          id: 'an-monitor-report',
          label: 'Återgå till rapportstödet tillsammans',
          action:
            'Gå tillbaka till den senast bekräftade punkten i anestesirapporten. Stäm av övervakning och nästa moment innan ansvaret lämnas över.',
          topicIds: ['workflow-roles'],
          closingReply: {
            speaker: 'colleague_team',
            expression: 'speaking',
            text: 'Jag ser var vi blev avbrutna. Nu går vi igenom det som återstår.',
          },
          takeawayHeading: 'Rapporten fick en tydlig fortsättning',
          protectedNote: 'Ni kunde jämföra vad som sagts med rapportens kontrollpunkter.',
          tradeoffNote: 'Materialfrågan från grannsalen fick vänta.',
          deltas: { patientCare: 6, flow: -4 },
          candidateId: 'cand-28437261',
          evidenceNote:
            'I anestesiteam med anestesisjuksköterskor studerades träning och en synlig checklista tillsammans. En enskild omstart efter avbrott utvärderades inte.',
        },
        {
          id: 'an-monitor-interruptions',
          label: 'Ge utrustningsfrågan en egen kontaktväg',
          action:
            'Be en tillgänglig kollega ta kabelärendet. Slutför anestesirapporten vid monitorn och bekräfta vem som tar över.',
          topicIds: ['workflow-roles'],
          closingReply: {
            speaker: 'colleague_team',
            expression: 'speaking',
            text: 'Jag tar kabeln med Sal 18 så att ni får avsluta rapporten.',
          },
          takeawayHeading: 'Två uppgifter fick var sin mottagare',
          protectedNote: 'Ni kunde fortsätta rapporten medan Sal 18 fick hjälp.',
          tradeoffNote: 'En annan kollega fick avbryta sina förberedelser.',
          deltas: { flow: 4, teamWellbeing: -3 },
          candidateId: 'cand-35045998',
          evidenceNote:
            'Svenska anestesisjuksköterskor observerades under hela ingrepp. Utrustning var en källa till avbrott. Studien testade inte hur ärenden ska fördelas vid lunch.',
        },
      ],
    },
    usk: {
      id: 'usk-supplies',
      followUpPrompt: 'Hur ser du till att stödet kommer fram?',
      label: 'Samordna materialärenden inför avlösningen',
      action:
        'Gå igenom beställningarna med avlösaren och ute-teamet. Stäm av vilka ärenden som väntar på besked.',
      firstArticleId: 'cand-21098628',
      topicIds: ['workflow-roles'],
      deltas: { flow: 4, teamWellbeing: -2 },
      characterReactions: [
        {
          speaker: 'colleague_new',
          expression: 'concerned',
          text: 'Jag bad om ett nytt stöd till nästa lägesändring. Jag vet inte om någon tog emot frågan.',
        },
        {
          speaker: 'colleague_team',
          expression: 'speaking',
          text: 'Jag kan hjälpa till här inne och ute-teamet är på väg till förrådet.',
        },
      ],
      endings: [
        {
          id: 'usk-supplies-parallel',
          label: 'Samordna hämtningen med ute-teamet',
          action:
            'Be ute-teamet bekräfta att de hämtar stödet på sin runda. Visa under tiden avlösaren var det övriga materialet finns.',
          topicIds: ['workflow-roles'],
          closingReply: {
            speaker: 'colleague_team',
            expression: 'speaking',
            text: 'De hämtar stödet. Jag går med dig och tittar på resten.',
          },
          takeawayHeading: 'Två uppgifter kunde göras samtidigt',
          protectedNote: 'Du hann visa materialet på sal medan en kollega var på väg till förrådet.',
          tradeoffNote: 'Ni blev beroende av ute-teamets turordning mellan salarna.',
          deltas: { flow: 6, teamWellbeing: -3 },
          candidateId: 'cand-21098628',
          evidenceNote:
            'Undersköterskor i ett svenskt operationsteam beskrev bland annat tidspress och parallellt arbete. Intervjuerna jämförde inte olika sätt att hämta material.',
        },
        {
          id: 'usk-supplies-ownership',
          label: 'Följ själv materialärendet till överlämningen',
          action:
            'Kom överens med avlösaren om vem som stannar på sal. Hämta stödet och bekräfta direkt för den nya kollegan att det är på plats.',
          topicIds: ['psych-safety', 'workflow-roles'],
          closingReply: {
            speaker: 'colleague_new',
            expression: 'warm',
            text: 'Nu ser jag var stödet finns och behöver inte be någon mer att hämta det.',
          },
          takeawayHeading: 'Ett tydligt avslut på ärendet',
          protectedNote: 'Den nya kollegan fick direkt återkoppling och ni undvek dubbla beställningar.',
          tradeoffNote: 'Din rast började senare när du själv tog vägen via förrådet.',
          deltas: { teamWellbeing: 4, flow: -5 },
          candidateId: 'cand-25435809',
          evidenceNote:
            'Studien belyser undersköterskors och sjuksköterskors syn på ansvar och kommunikation på sjukhus. Den gäller flera vårdmiljöer och prövar ingen särskild materialrutin.',
        },
      ],
    },
  },
};

export function professionChoice(scene: keyof typeof branches, role: RoleId): DialogueTurn1Choice {
  const { firstArticleId, endings, ...opening } = branches[scene][role];
  return {
    ...opening,
    exclusiveRole: role,
    followUpChoices: () => endings.map((ending) => ({ ...ending, firstArticleId })),
  };
}
