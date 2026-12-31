import { lazy, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  MessagesSquare,
  ShieldCheck,
  Vote,
} from 'lucide-react';
import { Graph, Scissors, Heartbeat, HandHeart } from '@phosphor-icons/react';
import { ROLES, ROLE_MAP } from '../data/roles';
import { playChoose, playTurn, playTap } from '../lib/sound';
import type { RoleId } from '../types';
import type { Ballot, Receipt } from '../lib/useResponses';
import { useStep } from '../lib/useStep';
import { TopicArt } from './TopicGraphic';
import '../styles/entry.css';

const loadDialogue = () => import('./DialogueShiftView');
const loadDuel = () => import('./TopicDuel');
const DialogueShiftView = lazy(loadDialogue);
const TopicDuel = lazy(loadDuel);
const loadMap = () => import('../map/MapRound');
const MapRound = lazy(loadMap);

const glyphs = { op_ssk: Scissors, an_ssk: Heartbeat, usk: HandHeart };
const modes = [
  {
    id: 'dialogue',
    title: 'En dag på OO',
    time: '5–6 min',
    detail: 'Följ ett arbetspass i fyra scener. Välj sedan ämnen.',
    image: './scenes/act1-morning-or.webp',
  },
  {
    id: 'duel',
    title: 'Snabbduellen',
    time: '3–4 min',
    detail: 'Läs kort bakgrund och välj bland 15 ämnen i fem grupper.',
  },
] as const;
type ModeId = (typeof modes)[number]['id'] | 'map';

interface PlayProps {
  submit: (ballot: Ballot, retryId?: string) => Promise<Receipt>;
  /** Saknas i Ämneskartan som eget spel, som inte har någon rapport. */
  onInsights?: () => void;
  onArticles: (topicId: string, pmid?: string) => void;
}

export interface RoundProps extends PlayProps {
  role: RoleId;
  onExit: () => void;
  exitLabel?: string;
  onReset: () => void;
}

function Step({ number }: { number: number }) {
  return (
    <span className="steps">
      Steg {number} av 2
      <span aria-hidden>
        <i />
        <i className={number === 2 ? 'complete' : ''} />
      </span>
    </span>
  );
}

function RolePicker({ onChoose }: { onChoose: (id: RoleId) => void }) {
  return (
    <section className="enter">
      <div className="welcome">
        <img src="./scenes/act1-morning-or.webp" alt="" fetchPriority="high" />
        <div className="welcome-copy">
          <div className="eyebrow">
            <span className="dash" /> Inför nästa termin
          </div>
          <h1>
            Vad vill du lyfta på
            <br />
            nästa Journal Club?
          </h1>
          <p>Rösta på de frågor från vardagen på sal som du helst vill diskutera med teamet.</p>
          <div className="facts">
            <span>
              <BookOpen size={18} aria-hidden />
              15 ämnen
            </span>
            <span>
              <Vote size={19} aria-hidden />
              1–3 röster
            </span>
            <span>
              <Clock3 size={17} aria-hidden />
              Från 3 min
            </span>
          </div>
        </div>
      </div>
      <div className="row pick-heading">
        <h2>Välj din yrkesroll</h2>
        <Step number={1} />
      </div>
      <div className="roles">
        {ROLES.map((r) => {
          const Icon = glyphs[r.id];
          return (
            <button key={r.id} className="role-card" data-role={r.id} onClick={() => onChoose(r.id)}>
              <span className="role-icon">
                <Icon size={34} weight="duotone" aria-hidden />
              </span>
              <span className="role-abbr">{r.shortLabel}</span>
              <span className="role-copy">
                <strong>{r.label}</strong>
              </span>
              <span className="forward">
                <ArrowRight size={21} aria-hidden />
              </span>
            </button>
          );
        })}
      </div>
      <details className="privacy">
        <summary>
          <ShieldCheck size={18} aria-hidden />
          <span>
            Inget namn eller konto behövs. <u>Det här sparar vi</u>
          </span>
        </summary>
        <p>
          Vi sparar yrkesroll, ämnesval och följdsvar med slumpat id och tidpunkt. I En dag på OO sparas även
          artikelnummer från dina val för att föreslå läsning inom varje ämne. Små grupper döljs offentligt.
          Administratören kan se antalet röster per yrkesroll även i små grupper.
        </p>
      </details>
    </section>
  );
}

function ModePicker({
  role,
  onBack,
  onChoose,
}: {
  role: RoleId;
  onBack: () => void;
  onChoose: (mode: ModeId) => void;
}) {
  const title = useStep();
  // The next steps are small. Have them ready before the tap.
  useEffect(() => void Promise.allSettled([loadDialogue(), loadDuel(), loadMap()]), []);
  return (
    <section className="enter mode-picker">
      <div className="row">
        <button className="text-button" onClick={onBack}>
          <ArrowLeft size={17} aria-hidden />
          Byt roll
        </button>
        <Step number={2} />
      </div>
      <span className="role-label" data-role={role}>
        <Check size={16} aria-hidden />
        {ROLE_MAP[role].label}
      </span>
      <h1 ref={title} tabIndex={-1}>
        Hur vill du välja ämnen?
      </h1>
      <p>Alla tre sätten ger 1–3 röster och en följdfråga per valt ämne. Rösta en gång per period.</p>
      <button className="explore" onClick={() => onChoose('map')}>
        <Graph size={34} weight="duotone" aria-hidden />
        <span>
          <strong>Ämneskartan</strong>
          <span>Utforska hur ämnen, källor och artiklar hänger ihop. Rösta direkt i kartan.</span>
        </span>
        <span className="start">
          Öppna kartan
          <ArrowRight size={19} aria-hidden />
        </span>
      </button>
      <div className="modes">
        {modes.map((m) => (
          <button key={m.id} onClick={() => onChoose(m.id)}>
            <span className={'mode-image ' + m.id} aria-hidden>
              {m.id === 'dialogue' ? (
                <img src={m.image} alt="" />
              ) : (
                <span className="duel-fan">
                  <TopicArt id="fasting-thirst-prep" />
                  <TopicArt id="recovery-oncall" />
                  <TopicArt id="pediatric-ortho" />
                  <TopicArt id="safe-surgery-handover" />
                  <TopicArt id="green-or-materials" />
                </span>
              )}
            </span>
            <span className="mode-info">
              <span className="time">
                <Clock3 size={16} aria-hidden />
                {m.time}
              </span>
              <strong>{m.title}</strong>
              <span>{m.detail}</span>
              <span className="start">
                {m.id === 'dialogue' ? (
                  <MessagesSquare size={19} aria-hidden />
                ) : (
                  <Vote size={19} aria-hidden />
                )}
                {m.id === 'dialogue' ? 'Starta dagen' : 'Starta Snabbduellen'}
                <ArrowRight size={19} aria-hidden />
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function PlayView(props: PlayProps) {
  const [role, setRole] = useState<RoleId>();
  const [mode, setMode] = useState<ModeId>();
  function reset() {
    playTap();
    setMode(undefined);
    setRole(undefined);
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
  }
  if (!role)
    return (
      <RolePicker
        onChoose={(id) => {
          playChoose();
          setRole(id);
        }}
      />
    );
  if (!mode)
    return (
      <ModePicker
        role={role}
        onBack={reset}
        onChoose={(id) => {
          playTurn();
          setMode(id);
        }}
      />
    );
  const View = { dialogue: DialogueShiftView, duel: TopicDuel, map: MapRound }[mode];
  return <View {...props} role={role} onExit={() => setMode(undefined)} onReset={reset} />;
}
