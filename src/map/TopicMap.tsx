import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp, ExternalLink, Layers, Maximize, Minus, Plus, Search } from 'lucide-react';
import { TopicArt } from '../components/TopicGraphic';
import type { RoleId } from '../types';
import { ROLE_MAP, ROLES } from '../data/roles';
import { SCENARIOS } from '../data/scenarios';
import { MAX_TOKENS, type Selection } from '../lib/voting';
import { originLabel } from '../data/topics';
import { MapEngine, type Mode } from './engine';
import {
  ARTICLES,
  discussedText,
  forRole,
  listLabel,
  near,
  NODE,
  paperRole,
  relatedTopics,
  search,
  SOURCES,
  SOURCE_NODES,
  THREAD_NODES,
  TOPICS,
  viaText,
  type Kind,
  type MapNode,
} from './graph';
import './map.css';

const LAYERS: [Kind, string][] = [
  ['article', 'Artiklar'],
  ['thread', 'Gemensamma teman'],
  ['source', 'Källor'],
];

const INDEX = [...THREAD_NODES, ...SOURCE_NODES].sort((a, b) => a.label.localeCompare(b.label, 'sv'));

type Go = (id: string | null) => void;

/** Rösterna som ges i kartan. */
export interface MapVote {
  picks: Selection;
  /** Vald artikel för varje ämnes följdfråga. */
  answers: Record<string, string>;
  toggleTopic: (id: string) => void;
  toggleArticle: (question: string, topicId: string, id: string) => void;
  onContinue: () => void;
}
const pmid = (n: MapNode) => (n.paper && 'pmid' in n.paper ? n.paper.pmid : '');
/** Följdfrågan där artikeln är ett svar. */
const questionOf = (n: MapNode) => SCENARIOS.find((q) => q.options.some((o) => o.id === pmid(n)));
const isChosen = (n: MapNode, vote?: MapVote) => {
  const question = vote && questionOf(n);
  return !!question && !!vote.picks[question.topicId] && vote.answers[question.id] === pmid(n);
};

function SelectionSummary({ vote, go }: { vote: MapVote; go: Go }) {
  const topics = TOPICS.filter((t) => vote.picks[t.id]);
  if (!topics.length) return null;
  const left = topics.filter((t) => !near(t.id, 'article').some((a) => isChosen(a, vote))).length;
  return (
    <button className="selection-summary" onClick={() => go(null)}>
      <span className="selection-pictures" aria-hidden>
        {topics.map((t) => <TopicArt key={t.id} id={t.id} />)}
      </span>
      <span>
        <strong>Visa mina val ({topics.length})</strong>
        <span className="note">
          {left === 0 ? 'Nästa steg är att granska din röst.' :
            left === 1 ? 'En följdfråga kvar före granskning.' : `${left} följdfrågor kvar före granskning.`}
        </span>
      </span>
      <ArrowRight aria-hidden />
    </button>
  );
}

function VoteButton(props: {
  vote: MapVote;
  go: Go;
  on: boolean;
  full: boolean;
  label: string;
  chosen: string;
  note?: string;
  onClick: () => void;
}) {
  const { on, full, label, chosen, note, onClick } = props;
  const blocked = full && !on;
  return (
    <div className="map-vote">
      <button data-on={on || undefined} disabled={blocked} onClick={onClick}>
        {on ? <Check aria-hidden /> : <Plus aria-hidden />}
        {on ? chosen + '. Ta bort valet' : label}
      </button>
      {(blocked || note) && (
        <p className="note">
          {blocked ? `Du har valt ${MAX_TOKENS} ämnen. Ta bort ett för att byta.` : note}
        </p>
      )}
      <SelectionSummary vote={props.vote} go={props.go} />
    </div>
  );
}

export const ReadingRole = createContext<RoleId | null>(null);

function RoleMark() {
  return <i className="role-mark" aria-hidden />;
}

function Row({ node, go, note, picked }: { node: MapNode; go: Go; note?: string | null | false; picked?: boolean }) {
  const role = useContext(ReadingRole);
  const match = role && forRole(node, role);
  return (
    <li>
      <button data-node={node.id} className="map-row" onClick={() => go(node.id)}>
        {node.kind === 'topic' ? (
          <TopicArt id={node.id} />
        ) : (
          <i className="mark" data-kind={node.discussed ? 'discussed' : node.kind} data-main={node.main} data-match={match || undefined} />
        )}
        <span>
          <strong>{node.kind === 'article' ? listLabel(node) : node.label}</strong>
          {match && <span className="role-badge">För din roll</span>}
          {note && <span className="note">{note}</span>}
        </span>
        {picked && (
          <>
            <Check size={18} aria-hidden />
            <span className="sr">{node.kind === 'topic' ? 'Valt' : 'Vald'}</span>
          </>
        )}
      </button>
    </li>
  );
}
function Group(props: { title: string; note?: string; top?: boolean; children: ReactNode }) {
  const { title, note, top, children } = props;
  const Heading = top ? 'h2' : 'h3';
  return (
    <section>
      <Heading className="group-title">{title}</Heading>
      {note && <p className="note">{note}</p>}
      {children}
    </section>
  );
}
const fromLabel = (n: MapNode) => {
  const from = originLabel(n.topic!).replace(/^Tema från /, '');
  return from[0].toUpperCase() + from.slice(1);
};
const studyNote = (n: MapNode) =>
  n.paper && ('pmid' in n.paper ? n.paper.studyType + (n.paper.isSwedish ? ' · Svensk studie' : '') : n.paper.journal);
const newest = (a: MapNode, b: MapNode) => b.year! - a.year! || a.label.localeCompare(b.label, 'sv');

function TopicPanel({ node, go, vote }: { node: MapNode; go: Go; vote?: MapVote }) {
  const topic = node.topic!;
  const all = near(node.id, 'article').sort(newest);
  const main = all.filter((a) => a.main);
  const old = all.filter((a) => a.discussed && !a.main);
  const rest = all.filter((a) => !a.main && !a.discussed);
  return (
    <>
      <div className="topic-head">
        <TopicArt id={topic.id} />
        <h2 tabIndex={-1}>{topic.title}</h2>
      </div>
      <p className="lead">{topic.whyNow}</p>
      <p className="from">{originLabel(topic)}</p>
      {vote && (
        <VoteButton
          vote={vote}
          go={go}
          on={!!vote.picks[topic.id]}
          full={Object.keys(vote.picks).length >= MAX_TOKENS}
          label="Välj ämnet"
          chosen="Valt"
          onClick={() => vote.toggleTopic(topic.id)}
        />
      )}
      <Group
        title="Kan väljas till Journal Club"
        note={vote && 'Öppna en artikel för att välja den. Du kan också välja artikel i nästa steg.'}
      >
        <ul>
          {main.map((a) => (
            <Row key={a.id} node={a} go={go} note={studyNote(a)} picked={isChosen(a, vote)} />
          ))}
        </ul>
      </Group>
      {old.length > 0 && (
        <Group title="Redan diskuterat">
          <ul>
            {old.map((a) => (
              <Row key={a.id} node={a} go={go} note={/^\d/.test(a.discussed!) ? 'Diskuterad ' + a.discussed : undefined} />
            ))}
          </ul>
        </Group>
      )}
      <Group title="Hänger ihop med" note="Ämnen vars artiklar handlar om samma sak.">
        <ul>
          {relatedTopics(topic.id).map(({ topic: other, via }) => (
            <Row key={other.id} node={other} go={go} note={viaText(via)} />
          ))}
        </ul>
      </Group>
      {rest.length > 0 && (
        <Group title="Mer att läsa">
          <ul>
            {rest.map((a) => (
              <Row key={a.id} node={a} go={go} note={studyNote(a)} />
            ))}
          </ul>
        </Group>
      )}
    </>
  );
}

function ArticlePanel({ node, go, vote }: { node: MapNode; go: Go; vote?: MapVote }) {
  const paper = node.paper!;
  const role = useContext(ReadingRole)!;
  const match = forRole(node, role);
  const team = paper.primaryRoles.length === ROLES.length;
  const question = questionOf(node);
  const angle = question?.options.find((o) => o.id === node.id);
  const topic = question && NODE.get(question.topicId)!;
  const candidate = 'pmid' in paper;
  return (
    <>
      <p className="kicker">{paperRole(node)}</p>
      <h2 tabIndex={-1}>{node.label}</h2>
      <div className="role-info">
        {match ? (
          <span className="role-badge"><RoleMark /> För dig som {ROLE_MAP[role].label.toLowerCase()}</span>
        ) : team ? 'För hela teamet' : 'Särskilt för ' + paper.primaryRoles.map((r) => ROLE_MAP[r].shortLabel).join(' och ')}
      </div>
      <p className="paper-title" lang="en">
        {paper.title}
      </p>
      <p className="note">
        {paper.authors} · <i>{paper.journal}</i> ({paper.year})
      </p>
      {candidate && <p className="note">{studyNote(node)}</p>}
      <p className="lead">{candidate ? paper.swedishSummary : paper.swedishTakeaway}</p>
      {angle && (match || team) && (
        <div className="role-example-map">
          <strong>{ROLE_MAP[role].label}</strong>
          <p>{angle.examples[role]}</p>
        </div>
      )}
      {node.discussed && <p className="from">{discussedText(node.discussed)}</p>}
      {vote && question && topic && (
        <VoteButton
          vote={vote}
          go={go}
          on={isChosen(node, vote)}
          full={!vote.picks[topic.id] && Object.keys(vote.picks).length >= MAX_TOKENS}
          label="Välj artikeln"
          chosen="Vald"
          note={
            vote.picks[topic.id]
              ? `Ämnet ${topic.label} är valt. Du kan välja en artikel per ämne.`
              : `Rösten går även till ämnet ${topic.label}.`
          }
          onClick={() => vote.toggleArticle(question.id, topic.id, pmid(node))}
        />
      )}
      {candidate && (
        <Group title="Att diskutera">
          <p>{paper.discussionPrompt}</p>
        </Group>
      )}
      <a
        className="open-paper"
        href={candidate ? paper.pubmedUrl : paper.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {candidate ? 'Öppna i PubMed' : 'Öppna artikeln'} <ExternalLink size={17} aria-hidden />
        <span className="sr">{paper.title}, ny flik</span>
      </a>
      <Group title="Kopplad till">
        <ul>
          {near(node.id, 'topic').map((t) => (
            <Row key={t.id} node={t} go={go} note="Ämne" />
          ))}
          {near(node.id, 'thread').map((t) => (
            <Row key={t.id} node={t} go={go} note="Beröringspunkt" />
          ))}
        </ul>
      </Group>
    </>
  );
}

function ThreadPanel({ node, go }: { node: MapNode; go: Go }) {
  const articles = near(node.id, 'article');
  return (
    <>
      <p className="kicker">Beröringspunkt</p>
      <h2 tabIndex={-1}>{node.label}</h2>
      <p className="lead">
        {articles.length} artiklar i {node.topics.length} ämnen handlar om detta.
      </p>
      {TOPICS.filter((t) => node.topics.includes(t.id)).map((t) => (
        <section key={t.id} className="by-topic">
          <ul>
            <Row node={t} go={go} />
          </ul>
          <ul className="under">
            {articles
              .filter((a) => a.topics.includes(t.id))
              .sort(newest)
              .map((a) => (
                <Row key={a.id} node={a} go={go} note={studyNote(a)} />
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function SourcePanel({ node, go }: { node: MapNode; go: Go }) {
  const source = SOURCES.find((s) => s.id === node.id)!;
  const talked = near(node.id, 'article');
  return (
    <>
      <p className="kicker">Källa</p>
      <h2 tabIndex={-1}>
        {source.label} {source.period}
      </h2>
      <p className="lead">{source.text}</p>
      <Group title="Ämnen härifrån">
        <ul>
          {near(node.id, 'topic').map((t) => (
            <Row key={t.id} node={t} go={go} />
          ))}
        </ul>
      </Group>
      {talked.length > 0 && (
        <Group title="Diskuterade artiklar">
          <ul>
            {talked.map((a) => (
              <Row
                key={a.id}
                node={a}
                go={go}
                note={/^\d/.test(a.discussed!) ? 'Diskuterad ' + a.discussed : 'Datum saknas'}
              />
            ))}
          </ul>
        </Group>
      )}
    </>
  );
}

function Directory({ go }: { go: Go }) {
  return (
    <details className="map-directory">
      <summary>Utforska teman och källor</summary>
      <p className="note">Ett tema binder ihop artiklar från olika ämnen. Källan visar varifrån ämnet kommer.</p>
      {[THREAD_NODES, SOURCE_NODES].map((group) => (
        <div key={group[0].kind}>
          <h3>{group === THREAD_NODES ? 'Gemensamma teman' : 'Källor'}</h3>
          <div className="map-tags">
            {group.map((n) => (
              <button key={n.id} data-node={n.id} onClick={() => go(n.id)}>{n.label}</button>
            ))}
          </div>
        </div>
      ))}
    </details>
  );
}

function RoleList({ role, go, vote }: { role: RoleId; go: Go; vote: MapVote }) {
  const papers = ARTICLES.filter((a) => forRole(a, role)).sort(newest);
  return (
    <>
      <p className="kicker">För min roll</p>
      <h2 tabIndex={-1}>{ROLE_MAP[role].label}</h2>
      <p className="lead">
        {papers.length} artiklar med särskild koppling till din roll. På kartan känns de igen på den ljusa pricken i mitten.
      </p>
      <ul className="role-list">
        {papers.map((a) => (
          <Row key={a.id} node={a} go={go} picked={isChosen(a, vote)}
            note={NODE.get(a.topics[0])!.label + ' · ' + (a.main ? 'Kan väljas' : a.discussed ? 'Diskuterad' : 'Fördjupning')} />
        ))}
      </ul>
    </>
  );
}

function Start({ go, visited, vote, onRole }: { go: Go; visited: ReadonlySet<string>; vote: MapVote; onRole: () => void }) {
  const role = useContext(ReadingRole)!;
  const [query, setQuery] = useState('');
  const found = useMemo(() => (query.trim() ? search(query) : null), [query]);
  const seen = TOPICS.filter((t) => visited.has(t.id)).length;
  const picked = TOPICS.filter((t) => vote.picks[t.id]);
  const kinds: Record<Kind, string> = { topic: 'Ämne', thread: 'Beröringspunkt', source: 'Källa', article: '' };
  return (
    <>
      <h1 tabIndex={-1}>Ämneskartan</h1>
      <p className="lead">
        {picked.length ? 'Tryck på ett val för att ändra det. Du får granska din röst innan du sparar den.'
          : 'Tryck på en bild eller ett namn för att läsa mer. Du kan dra och kasta bilderna utan att rösta.'}
      </p>
      {picked.length > 0 && (
        <Group top title={`Dina val, ${picked.length} av ${MAX_TOKENS}`}>
          <ul className="map-picks">
            {picked.map((t) => {
              const article = near(t.id, 'article').find((a) => isChosen(a, vote));
              return (
                <Row
                  key={t.id}
                  node={t}
                  go={go}
                  note={article ? listLabel(article) : 'Artikel väljs i nästa steg'}
                  picked
                />
              );
            })}
          </ul>
        </Group>
      )}
      <button className="role-link" onClick={onRole}>
        <RoleMark />
        <span>För min roll <small>{ROLE_MAP[role].label}</small></span>
        <ArrowRight size={18} aria-hidden />
      </button>
      <label className="map-search">
        <Search size={19} aria-hidden />
        <span className="sr">Sök ämne eller artikel</span>
        <input
          type="search"
          placeholder="Sök ämne eller artikel"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {!found && <Directory go={go} />}
      {found ? (
        <>
          <p className="note" role="status">
            {found.length ? `${found.length} ${found.length === 1 ? 'träff' : 'träffar'}` : 'Inga träffar. Prova ett annat ord.'}
          </p>
          <ul>
            {found.map((n) => (
              <Row key={n.id} node={n} go={go} note={kinds[n.kind] || NODE.get(n.topics[0])!.label} />
            ))}
          </ul>
        </>
      ) : (
        <Group top title="Alla ämnen" note={seen ? `Du har utforskat ${seen} av ${TOPICS.length}.` : undefined}>
          <ul>
            {TOPICS.map((t) => (
              <Row
                key={t.id}
                node={t}
                go={go}
                note={fromLabel(t)}
                picked={!!vote.picks[t.id]}
              />
            ))}
          </ul>
        </Group>
      )}
      <p className="note about">
        Kartan visar 15 ämnen och {ARTICLES.length} artiklar. De {THREAD_NODES.length} beröringspunkterna är valda efter
        artiklarnas titlar och sammanfattningar. Vi sparar
        bara din yrkesroll och det du väljer, först när du skickar din röst.
      </p>
    </>
  );
}

/** Innehållet om en nod. */
export function Panel({ node, go, vote }: { node: MapNode; go: Go; vote?: MapVote }) {
  if (node.kind === 'topic') return <TopicPanel node={node} go={go} vote={vote} />;
  if (node.kind === 'article') return <ArticlePanel node={node} go={go} vote={vote} />;
  if (node.kind === 'thread') return <ThreadPanel node={node} go={go} />;
  return <SourcePanel node={node} go={go} />;
}

/** Kartan täcker hela skärmen tills den lämnas. */
export default function TopicMap({
  onDone,
  role,
  exitLabel = 'Byt läge',
  vote,
}: {
  onDone: () => void;
  role: RoleId;
  exitLabel?: string;
  vote: MapVote;
}) {
  const layers = useRef<HTMLDialogElement>(null);
  const leaving = useRef<HTMLDialogElement>(null);
  const { picks } = vote;
  const picked = useMemo(() => new Set(Object.keys(picks)), [picks]);
  const papers = useMemo(() => new Set(SCENARIOS.flatMap((q) =>
    picks[q.topicId] && vote.answers[q.id] ? [vote.answers[q.id]] : [],
  )), [picks, vote.answers]);
  const count = picked.size;
  const leave = () => (count ? leaving.current!.showModal() : onDone());
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<MapEngine>(null);
  const panel = useRef<HTMLElement>(null);
  const [path, setPath] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>('web');
  const [hidden, setHidden] = useState<ReadonlySet<Kind>>(new Set());
  const [visited, setVisited] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState(false);
  const [roleList, setRoleList] = useState(false);
  const showRoleList = () => {
    setRoleList(true);
    setOpen(true);
  };
  const selected = path[path.length - 1] ?? null;
  const node = selected ? NODE.get(selected)! : null;

  // An article keeps the web around the topic, thread or source it was opened from.
  const root = useMemo(() => {
    if (!node) return null;
    if (node.kind !== 'article') return node.id;
    const from = [...path].reverse().find((id) => NODE.get(id)!.kind !== 'article');
    return from && near(node.id, NODE.get(from)!.kind).some((n) => n.id === from) ? from : node.topics[0];
  }, [node, path]);

  const go: Go = (id) => {
    if (!id) setRoleList(false);
    if (id === selected) {
      if (id) setOpen(true);
      return;
    }
    setPath((p) => (id === null ? [] : p.includes(id) ? p.slice(0, p.indexOf(id) + 1) : [...p, id]));
    if (id) {
      // Following an explicit link should never open an invisible node.
      const kind = NODE.get(id)!.kind;
      if (hidden.has(kind)) setHidden(new Set([...hidden].filter((k) => k !== kind)));
      setOpen(true);
      if (NODE.get(id)!.kind === 'topic') setVisited((v) => new Set(v).add(id));
    }
  };
  const latest = useRef(go);
  latest.current = go;

  useEffect(() => {
    const map = new MapEngine(canvas.current!, (id) => {
      if (!id) setOpen(false);
      latest.current(id);
    }, role);
    engine.current = map;
    (canvas.current as unknown as { map: MapEngine }).map = map;
    return () => map.destroy();
  }, [role]);
  useEffect(
    () => engine.current!.show({ root, selected, mode, hidden, picked, papers }),
    [root, selected, mode, hidden, picked, papers, role],
  );
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    panel.current!.scrollTop = 0;
    panel.current!.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true });
  }, [selected, roleList]);
  const done = useRef(onDone);
  done.current = onDone;
  useLayoutEffect(() => {
    const box = dialog.current!;
    if (!box.open) box.showModal();
    panel.current!.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    // The administrator address must not end up behind the map.
    const close = () => done.current();
    addEventListener('hashchange', close);
    return () => removeEventListener('hashchange', close);
  }, []);

  const preview = (target: EventTarget | null) => {
    const id = target instanceof Element ? target.closest<HTMLElement>('[data-node]')?.dataset.node : null;
    engine.current?.preview(id ?? null);
  };
  const back = path[path.length - 2];
  const layerButtons = (
    <>
      {LAYERS.map(([kind, label]) => (
        <button
          key={kind}
          aria-pressed={!hidden.has(kind)}
          onClick={() =>
            setHidden((h) => {
              const next = new Set(h);
              if (!next.delete(kind)) next.add(kind);
              return next;
            })
          }
        >
          <i className="mark" data-kind={kind} data-main />
          {label}
        </button>
      ))}
      <span>
        <i className="mark" data-kind="discussed" data-main />
        Diskuterad
      </span>
    </>
  );
  const content = (
    <>
      <div className="map-stage">
        <canvas
          ref={canvas}
          role="img"
          aria-label="Karta över ämnen, källor och artiklar. Allt innehåll finns också i listan."
        />
        <div className="map-top">
          <button className="map-exit" onClick={leave}>
            <ArrowLeft aria-hidden />
            <span>{exitLabel}</span>
          </button>
          <div className="map-modes" role="group" aria-label="Vy">
            <button aria-pressed={mode === 'web'} onClick={() => setMode('web')}>
              Nät
            </button>
            <button aria-pressed={mode === 'time'} onClick={() => setMode('time')}>
              Tid
            </button>
          </div>
        </div>
        <button className="map-done" data-ready={count > 0 || undefined} onClick={vote.onContinue}>
          Rösta
          <span key={count}>
            {count}
            <span aria-hidden>/</span>
            <span className="sr"> av </span>
            {MAX_TOKENS}
            <span className="sr"> ämnen valda</span>
          </span>
          <ArrowRight aria-hidden />
        </button>
        <p className="sr" role="status">
          {count === 0 ? 'Inga ämnen valda' : `${count} av ${MAX_TOKENS} ämnen valda. ${papers.size} artiklar valda.`}
        </p>
        {mode === 'web' ? (
          <>
            <div className="map-layers" role="group" aria-label="Visa på kartan">
              {layerButtons}
              <button className="map-layer-menu" onClick={() => layers.current!.showModal()}>
                <Layers aria-hidden /> Kartlager
              </button>
            </div>
            <div className="map-zoom">
              <button aria-label="Zooma in" onClick={() => engine.current!.zoom(1.35)}>
                <Plus aria-hidden />
              </button>
              <button aria-label="Zooma ut" onClick={() => engine.current!.zoom(1 / 1.35)}>
                <Minus aria-hidden />
              </button>
              <button aria-label="Visa hela kartan" onClick={() => engine.current!.fit()}>
                <Maximize aria-hidden />
              </button>
            </div>
          </>
        ) : (
          <div className="map-layers">
            <span>
              <i className="mark" data-kind="article" data-main />
              Artikel efter utgivningsår
            </span>
            <span>
              <i className="mark" data-kind="discussed" data-main />
              Diskuterad
            </span>
            <span>
              <i className="mark" data-kind="notes" />
              Temat finns i anteckningar 2025–2026
            </span>
          </div>
        )}
      </div>
      {mode === 'web' && !open && !node && (
        <div className="map-strip" role="group" aria-label="Gemensamma teman och källor">
          {INDEX.map((n) => (
            <button key={n.id} data-kind={n.kind} onClick={() => go(n.id)}
              onFocus={() => engine.current?.preview(n.id)} onBlur={() => engine.current?.preview(null)}>
              {n.label}
            </button>
          ))}
        </div>
      )}
      <div className="sheet-actions">
        <button className="sheet-handle" aria-expanded={open} onClick={() => {
          if (open && !node) setRoleList(false);
          setOpen(!open);
        }}>
          {open ? <ChevronDown aria-hidden /> : <ChevronUp aria-hidden />}
          {open ? 'Visa mer av kartan' : node ? 'Visa ' + node.label : 'Visa alla ämnen'}
        </button>
        {!open && !node && (
          <button className="role-shortcut" onClick={showRoleList}><RoleMark /> För min roll</button>
        )}
      </div>
      <aside
        className="map-panel"
        ref={panel}
        aria-label="Innehåll"
        onFocus={(e) => preview(e.target)}
        onBlur={() => preview(null)}
        onPointerOver={(e) => preview(e.target)}
        onPointerLeave={() => preview(null)}
        onPointerUp={(e) => { if (e.pointerType !== 'mouse') preview(null); }}
        onPointerCancel={() => preview(null)}
      >
        {(node || roleList) && (
          <nav aria-label="Tillbaka">
            {roleList && node && !back && (
              <button onClick={() => setPath([])}><ArrowLeft size={18} aria-hidden /> För min roll</button>
            )}
            {back && (
              <button onClick={() => go(back)}>
                <ArrowLeft size={18} aria-hidden />
                {NODE.get(back)!.label}
              </button>
            )}
            <button onClick={() => go(null)}>
              {!back && !(roleList && node) && <ArrowLeft size={18} aria-hidden />}
              Alla ämnen
            </button>
          </nav>
        )}
        <ReadingRole.Provider value={role}>
          {!node && roleList && <RoleList role={role} go={go} vote={vote} />}
          {!node && !roleList && <Start go={go} visited={visited} vote={vote} onRole={showRoleList} />}
          {node && <Panel node={node} go={go} vote={vote} />}
        </ReadingRole.Provider>
      </aside>
    </>
  );
  return (
    <dialog
      className="map"
      ref={dialog}
      data-open={open || undefined}
      aria-label="Ämneskartan"
      onCancel={(e) => {
        // Escape goes one step back in the map, and leaves it from the start.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (path.length) setPath(path.slice(0, -1));
        else if (roleList) setRoleList(false);
        else leave();
      }}
    >
      {content}
      <dialog className="map-leave layer-options" ref={layers} aria-labelledby="layer-title">
        <h2 id="layer-title">Visa på kartan</h2>
        {layerButtons}
        <button className="stay" onClick={() => layers.current!.close()}>Klar</button>
      </dialog>
      <dialog className="map-leave" ref={leaving} aria-labelledby="map-leave-title">
        <h2 id="map-leave-title">Lämna kartan?</h2>
        <p>Dina val i kartan försvinner om du lämnar den.</p>
        <button className="stay" onClick={() => leaving.current!.close()}>
          Stanna kvar
        </button>
        <button onClick={onDone}>Lämna</button>
      </dialog>
    </dialog>
  );
}
