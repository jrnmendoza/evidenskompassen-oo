import { PAST_ARTICLES } from '../data/articles';
import { CANDIDATE_ARTICLES } from '../data/candidates';
import { eligibleIds } from '../data/scenarios';
import { DEFAULT_TOPICS } from '../data/topics';
import { ROLES } from '../data/roles';
import type { CandidateArticle, PastArticle, RoleId, TopicCard } from '../types';

/**
 * Beröringspunkter: sådant som artiklar i minst två ämnen handlar om. Varje artikel är vald för hand
 * efter titel och svensk sammanfattning. En ny artikel i banken hamnar inte här av sig själv.
 */
export const THREADS: { id: string; label: string; articles: string[] }[] = [
  {
    id: 'hip',
    label: 'Höftfraktur',
    articles: [
      '36224550',
      '38831267',
      '36801597',
      '33648740',
      '40824357',
      '17607084',
      '25867040',
      '26740829',
      '21841719',
      '41892502',
      'art-postop-delirium',
    ],
  },
  {
    id: 'children',
    label: 'Barn',
    articles: [
      '40410101',
      '29221844',
      '34299991',
      '39001782',
      '40319229',
      '35075716',
      '39556153',
      '27101501',
      '41731413',
      '35876723',
      '41612559',
      '40767307',
      '32473730',
      '37058987',
    ],
  },
  {
    id: 'handover',
    label: 'Överlämning',
    articles: [
      '38214596',
      '22773891',
      '29112028',
      '31955896',
      '23683085',
      '34275484',
      '38922824',
      '34032660',
      '28437261',
      '35665794',
    ],
  },
  { id: 'joint', label: 'Ledprotes', articles: ['35213416', '37878246', '39352371'] },
  {
    id: 'team',
    label: 'Teamarbete',
    articles: [
      '38888365',
      '35876723',
      '36620282',
      '37452720',
      '42788934',
      '39189845',
      '40013687',
      '21098628',
      '19719811',
      'art-tdf-teamwork',
      'art-swedish-or-an',
    ],
  },
  {
    id: 'infection',
    label: 'Infektion',
    articles: ['40503604', '42838340', '33788226', '43010695', '36801597', '29881195', '41684874'],
  },
  {
    id: 'staff',
    label: 'Personalens arbetsmiljö',
    articles: [
      '35777184',
      '38313081',
      '33049927',
      '37004602',
      '32501251',
      '16754502',
      '35896350',
      '38581363',
      '38944887',
      '42645699',
      '38835271',
      'art-or-ergonomics',
    ],
  },
  {
    id: 'pain',
    label: 'Smärta',
    articles: ['41089633', '41041431', '17065896', '29221844', '39001782', '35075716'],
  },
  {
    id: 'training',
    label: 'Utbildning',
    articles: ['38187220', '40013687', '42199110', '28437261', '38922824', '33049927'],
  },
  {
    id: 'patient',
    label: 'Patientens upplevelse',
    articles: ['38187936', '40688262', '37437464', '41612559', '39352371', 'art-late-life-trauma'],
  },
];

/** Mötesanteckningarna har bara en period. Journal Club har dag och månad per artikel, men inget år. */
export const SOURCES = [
  {
    id: 'council',
    label: 'Omvårdnadsrådet',
    period: '2025–2026',
    text: 'Ämnena här bygger på teman i Omvårdnadsrådets anteckningar från 2025–2026. Frågorna har avgränsats efteråt.',
  },
  {
    id: 'apt',
    label: 'APT & professionsmöten',
    period: '2025–2026',
    text: 'Ämnena här bygger på teman i anteckningar från APT och professionsmöten 2025–2026. Frågorna har avgränsats efteråt.',
  },
  {
    id: 'jc',
    label: 'Journal Club',
    period: '',
    text: 'Ämnena här bygger på artiklar som redan har diskuterats på Journal Club. Dag och månad visas när de är kända. Årtalen saknas i underlaget.',
  },
];
const ORIGIN_SOURCES: Record<TopicCard['origin'], string[]> = {
  omvardnadsrad: ['council'],
  both_forums: ['council', 'apt'],
  apt_unit: ['apt'],
  past_jc: ['jc'],
  frontier: [],
};

export type Kind = 'topic' | 'source' | 'thread' | 'article';
export interface MapNode {
  id: string;
  kind: Kind;
  label: string;
  topics: string[];
  year?: number;
  /** Kan väljas i omröstningen. Det finns tre per ämne. */
  main?: boolean;
  discussed?: string;
  paper?: CandidateArticle | PastArticle;
  topic?: TopicCard;
}

/** Korta namn för artiklar som saknar fokus i banken eller bara finns bland de diskuterade. */
const SHORT: Record<string, string> = {
  '38340096': 'Förvärmning och hypotermi',
  '37437464': 'Patienters erfarenheter av blåsvård',
  '38831267': 'Risk för urinretention',
  '35213416': 'Urinretention vid ledprotes',
  '38214596': 'Strukturerat rapportstöd',
  '37465651': 'Operationssjuksköterskans roll',
  '36620282': 'Samarbete vid incheckning',
  '35487421': 'Miljöåtgärder på operation',
  '39039604': 'Hinder för minskat avfall',
  '40013687': 'Nya sjuksköterskors kompetens',
  'art-psych-safety': 'Hierarki vid debriefing',
  'art-tdf-teamwork': 'Hinder och stöd för teamarbete',
  'art-postop-delirium': 'Riskfaktorer för delirium',
  'art-swedish-or-an': 'Sjuksköterskors arbetsmiljö på sal',
  'art-late-life-trauma': 'Självständighet efter trauma',
  'art-or-ergonomics': 'Ergonomiska behov på sal',
  'art-green-ortho': 'Miljöinsatser inom ortopedi',
};

const byName = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label, 'sv');
const lowerFirst = (s: string) => (/^[A-ZÅÄÖ][a-zåäö]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

function build() {
  const topics: MapNode[] = DEFAULT_TOPICS.map((topic) => ({
    id: topic.id,
    kind: 'topic' as const,
    label: topic.title,
    topics: [topic.id],
    topic,
  })).sort(byName);
  const known = new Set(topics.map((t) => t.id));
  const articles: MapNode[] = CANDIDATE_ARTICLES.filter((a) => known.has(a.topicId)).map((paper) => ({
    id: paper.pmid,
    kind: 'article',
    label: paper.focus?.replace(' · Tidigare diskuterad', '') ?? SHORT[paper.pmid] ?? paper.studyType,
    topics: [paper.topicId],
    year: paper.year,
    main: eligibleIds.has(paper.pmid),
    paper,
  }));
  for (const paper of PAST_ARTICLES) {
    const doi = paper.url.split('doi.org/')[1];
    const same = articles.find((a) => a.paper && 'pmid' in a.paper && a.paper.title === paper.title);
    const twin = same ?? (doi && articles.find((a) => a.paper && 'doi' in a.paper && a.paper.doi === doi));
    if (twin) twin.discussed = paper.discussedLabel;
    else
      articles.push({
        id: paper.id,
        kind: 'article',
        label: SHORT[paper.id] ?? paper.title,
        topics: paper.topicIds,
        year: paper.year,
        discussed: paper.discussedLabel,
        paper,
      });
  }
  const threads: MapNode[] = THREADS.map((t) => ({
    id: t.id,
    kind: 'thread' as const,
    label: t.label,
    topics: [...new Set(articles.filter((a) => t.articles.includes(a.id)).flatMap((a) => a.topics))],
  })).sort(byName);
  const sources: MapNode[] = SOURCES.map((s) => ({
    id: s.id,
    kind: 'source',
    label: s.label,
    topics: topics.filter((t) => ORIGIN_SOURCES[t.topic!.origin].includes(s.id)).map((t) => t.id),
  }));
  const links: [string, string][] = [
    ...articles.flatMap((a) => a.topics.map((t): [string, string] => [a.id, t])),
    ...THREADS.flatMap((t) => t.articles.map((a): [string, string] => [a, t.id])),
    ...sources.flatMap((s) => s.topics.map((t): [string, string] => [s.id, t])),
    ...articles.filter((a) => a.discussed).map((a): [string, string] => [a.id, 'jc']),
  ];
  return { topics, articles, threads, sources, links };
}

export const { topics: TOPICS, articles: ARTICLES, threads: THREAD_NODES, sources: SOURCE_NODES, links: LINKS } =
  build();
// Shared papers stay in the library but do not distinguish one role from another.
export function forRole(node: MapNode, role: RoleId) {
  const roles = node.paper?.primaryRoles;
  return !!roles && roles.length < ROLES.length && roles.includes(role);
}

export const NODES: MapNode[] = [...SOURCE_NODES, ...THREAD_NODES, ...ARTICLES, ...TOPICS];
export const NODE = new Map(NODES.map((n) => [n.id, n]));
export const NEAR = new Map(NODES.map((n) => [n.id, new Set<string>()]));
for (const [a, b] of LINKS) {
  NEAR.get(a)!.add(b);
  NEAR.get(b)!.add(a);
}
export const near = (id: string, kind: Kind) => NODES.filter((n) => n.kind === kind && NEAR.get(id)!.has(n.id));

/** Ämnen som delar beröringspunkt med ett ämne, och vad de delar. */
export function relatedTopics(id: string) {
  const mine = THREAD_NODES.filter((t) => t.topics.includes(id));
  return TOPICS.filter((t) => t.id !== id)
    .map((topic) => ({ topic, via: mine.filter((t) => t.topics.includes(topic.id)) }))
    .filter((r) => r.via.length)
    .sort((a, b) => b.via.length - a.via.length || byName(a.topic, b.topic));
}

export function discussedText(label: string) {
  return /^\d/.test(label)
    ? `Diskuterad på Journal Club ${label}. Årtalet saknas i underlaget.`
    : 'Diskuterad på en tidigare Journal Club. Datumet saknas i underlaget.';
}

/**
 * Artikelns roll i omröstningen, med samma ord som i artikelbanken. Redaktionens grundförslag visas inte
 * här, eftersom kartan öppnas före omröstningen och inte ska styra valet.
 */
export const paperRole = (n: MapNode) =>
  n.main
    ? 'Huvudartikel'
    : n.paper && 'pmid' in n.paper
      ? 'Bakgrund / fördjupning'
      : 'Tidigare Journal Club';

const text = new Map(
  NODES.map((n) => {
    const p = n.paper;
    const words = [n.label, n.topic?.subtitle, n.topic?.whyNow, p?.title, p?.authors, p?.journal, p?.year];
    if (p) words.push('pmid' in p ? `${p.pmid} ${p.studyType} ${p.swedishSummary}` : p.swedishTakeaway);
    return [n.id, words.join(' ').toLocaleLowerCase('sv')];
  }),
);
export function search(query: string) {
  const words = query.trim().toLocaleLowerCase('sv').split(/\s+/);
  const order: Kind[] = ['topic', 'thread', 'source', 'article'];
  return NODES.filter((n) => words.every((w) => text.get(n.id)!.includes(w))).sort(
    (a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || (b.year ?? 0) - (a.year ?? 0) || byName(a, b),
  );
}

/** Kolumnerna i tidsvyn. De äldre åren delar kolumn, eftersom artiklarna där är få. */
export const PERIODS: { label: string; from: number; to: number }[] = [
  { label: 'Före 2013', from: 0, to: 2012 },
  { label: '2013–16', from: 2013, to: 2016 },
  { label: '2017–19', from: 2017, to: 2019 },
  ...[2020, 2021, 2022, 2023, 2024, 2025, 2026].map((y) => ({ label: String(y), from: y, to: y })),
];
export const listLabel = (n: MapNode) => (n.year ? `${n.label}, ${n.year}` : n.label);
export const viaText = (via: MapNode[]) => via.map((v, i) => (i ? lowerFirst(v.label) : v.label)).join(', ');

/** One step from a topic to its source, or two steps via a paper to a theme.
 * Keep the actual edges, since two neighbours need not be connected to each other. */
export function traceConnections(id: string) {
  const nodes = new Set([id]);
  const edges = new Set<string>();
  const add = (a: string, b: string) => {
    nodes.add(b);
    edges.add(a + '/' + b);
    edges.add(b + '/' + a);
  };
  const kind = NODE.get(id)!.kind;
  for (const other of NEAR.get(id)!) {
    add(id, other);
    if (NODE.get(other)!.kind !== 'article') continue;
    const target = kind === 'topic' ? 'thread' : 'topic';
    for (const next of NEAR.get(other)!) if (NODE.get(next)!.kind === target) add(other, next);
  }
  return { nodes, edges };
}
