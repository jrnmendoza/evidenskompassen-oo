import type { TopicCard } from '../types';

export interface MinutesMatch {
  topic: TopicCard;
  hitCount: number;
  matchedKeywords: string[];
}

export interface FrontierSuggestion {
  id: string;
  title: string;
  subtitle: string;
  matchedTerms: string[];
}

const FRONTIER_PATTERNS: Array<{
  id: string;
  title: string;
  subtitle: string;
  terms: string[];
}> = [
  {
    id: 'frontier-throughput',
    title: 'Kapacitet, saxning och patientsäkerhet vid långväntande flöden',
    subtitle:
      'Hur hög operationskapacitet och snabba byten balanseras mot kvalitet och arbetsmiljö.',
    terms: ['saxning', 'saxa', 'långväntande', 'operationskapacitet', 'flöde', 'byten', 'sal 21'],
  },
  {
    id: 'frontier-retained-items',
    title: 'Förebygga kvarlämnat material och säkra räknerutiner på sal',
    subtitle:
      'Evidens kring instrument- och dukräkning, avbrott på sal och systematisk avvikelseanalys.',
    terms: ['borttappad', 'operationsduk', 'kvarlämnat', 'räkning', 'dukar'],
  },
  {
    id: 'frontier-botox-special',
    title: 'Säker hantering av särskilda läkemedel (t.ex. botulinumtoxin) i OP',
    subtitle:
      'Gemensamma rutiner för beredning, hantering och avfall av högrisk- och specialläkemedel.',
    terms: ['botox', 'botulinum', 'läkemedelsburkar', 'avdunstar', 'trubbiga'],
  },
  {
    id: 'frontier-info-channels',
    title: 'Informationsflöde och digitala kanaler på operationsavdelning',
    subtitle:
      'Att nå skiftarbetande team utan informationsöverbelastning (intranät, appar, tavlor).',
    terms: ['hemvist', 'veckobrev', 'best', 'infotavla', 'informationskanal', 'chattfunktion'],
  },
  {
    id: 'frontier-journal-ethics',
    title: 'Sekretess, journalläsning och etik i perioperativ vård',
    subtitle:
      'Tydliga gränser kring uppföljning, lärande och patientintegritet i journalen.',
    terms: ['dataintrång', 'journalen', 'sekretess', 'uppföljning', 'integritet'],
  },
  {
    id: 'frontier-interpreter',
    title: 'Perioperativ kommunikation vid språkbarriärer och tolkanvändning',
    subtitle:
      'Säker pre- och postoperativ kommunikation för patienter som talar andra språk.',
    terms: ['tolk', 'språk', 'språkbarriär', 'översättning'],
  },
];

/**
 * Körs 100 % lokalt i användarens webbläsare. Texten lämnar aldrig enheten.
 */
export function scanMinutesLocally(
  rawText: string,
  topics: TopicCard[],
): {
  matches: MinutesMatch[];
  frontiers: FrontierSuggestion[];
  wordCount: number;
  redactedHintCount: number;
} {
  const normalized = rawText.toLowerCase();
  const wordCount = rawText
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const redactedHintCount =
    (rawText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)?.length ?? 0) +
    (rawText.match(/vard\.i\.skane\.se/gi)?.length ?? 0);

  const matches: MinutesMatch[] = [];

  for (const topic of topics) {
    const matchedKeywords: string[] = [];
    let hitCount = 0;

    for (const kw of topic.keywords) {
      const needle = kw.toLowerCase();
      if (!needle) continue;
      const occurrences = countOccurrences(normalized, needle);
      if (occurrences > 0) {
        matchedKeywords.push(kw);
        hitCount += occurrences;
      }
    }

    if (hitCount > 0) {
      matches.push({ topic, hitCount, matchedKeywords });
    }
  }

  matches.sort((a, b) => b.hitCount - a.hitCount);

  const frontiers: FrontierSuggestion[] = [];
  for (const pattern of FRONTIER_PATTERNS) {
    const matchedTerms = pattern.terms.filter((term) => normalized.includes(term));
    if (matchedTerms.length >= 1) {
      frontiers.push({
        id: pattern.id,
        title: pattern.title,
        subtitle: pattern.subtitle,
        matchedTerms,
      });
    }
  }

  return { matches, frontiers, wordCount, redactedHintCount };
}

function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let idx = 0;
  while (true) {
    idx = haystack.indexOf(needle, idx);
    if (idx === -1) break;
    count += 1;
    idx += needle.length;
  }
  return count;
}
