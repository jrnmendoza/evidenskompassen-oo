import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ShieldCheck, X } from 'lucide-react';
import { Scissors, Heartbeat, HandHeart } from '@phosphor-icons/react';
import { TopicArt } from '../components/TopicGraphic';
import { REVIEW } from '../review';
import { ROLES } from '../data/roles';
import { playChoose, playTap } from '../lib/sound';
import { useResponses } from '../lib/useResponses';
import type { RoleId } from '../types';
import { NODE, TOPICS } from './graph';
import IdleGuard from './IdleGuard';
import MapRound from './MapRound';
import { Panel, ReadingRole } from './TopicMap';
import './game.css';

const glyphs = { op_ssk: Scissors, an_ssk: Heartbeat, usk: HandHeart };
// Places around the edge, as percentages. The middle is left free for the roles.
const SPOTS = [
  [7, 14], [21, 7], [36, 12], [52, 6], [68, 11], [83, 7], [94, 18], [5, 40],
  [95, 45], [6, 67], [94, 71], [16, 90], [37, 94], [62, 93], [84, 91],
]; // prettier-ignore
const THREADS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [0, 7], [6, 8], [7, 9], [8, 10], [9, 11], [11, 12],
  [12, 13], [13, 14], [14, 10], [0, 2], [2, 4], [4, 6], [1, 7], [5, 8], [9, 12], [13, 10],
]; // prettier-ignore

function Opening({ onChoose }: { onChoose: (id: RoleId) => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  return (
    <main className="game-start">
      <div className="game-web" aria-hidden>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {THREADS.map(([a, b]) => (
            <path key={a + ' ' + b} d={`M${SPOTS[a].join(' ')}L${SPOTS[b].join(' ')}`} />
          ))}
        </svg>
        {TOPICS.map((t, i) => (
          <span key={t.id} style={{ left: SPOTS[i][0] + '%', top: SPOTS[i][1] + '%' }}>
            <TopicArt id={t.id} />
          </span>
        ))}
      </div>
      <div className="game-welcome">
        <p className="game-kicker">Operation Ortopedi · Inför nästa termin</p>
        <h1 ref={title} tabIndex={-1}>
          Ämneskartan
        </h1>
        <p className="game-lead">
          Vad vill du lyfta på nästa Journal Club? Rösta på 1–3 av 15 ämnen. Vi markerar artiklar som passar din yrkesroll.
        </p>
        <h2>Välj din yrkesroll för att börja</h2>
        <div className="game-roles">
          {ROLES.map((r) => {
            const Icon = glyphs[r.id];
            return (
              <button key={r.id} data-role={r.id} onClick={() => onChoose(r.id)}>
                <Icon weight="duotone" aria-hidden />
                {r.label}
              </button>
            );
          })}
        </div>
        <details>
          <summary>
            <ShieldCheck aria-hidden />
            <span>
              Inget namn eller konto behövs. <u>Det här sparar vi</u>
            </span>
          </summary>
          <p>
            Vi sparar yrkesroll, ämnesval och följdsvar med slumpat id och tidpunkt. Vad du tittar på i kartan
            sparas inte. Små grupper döljs offentligt. Administratören kan se antalet röster per yrkesroll även i
            små grupper.
          </p>
        </details>
      </div>
    </main>
  );
}

/** Ett ämne eller en artikel ovanpå frågorna, med samma innehåll som i kartan. */
function Reader({ start, role, onClose }: { start: string; role: RoleId; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [path, setPath] = useState([start]);
  const node = NODE.get(path[path.length - 1])!;
  useEffect(() => {
    if (!box.current!.open) box.current!.showModal();
    box.current!.scrollTop = 0;
    box.current!.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, [path]);
  return (
    <dialog className="game-reader map-panel" ref={box} aria-label={node.label} onClose={onClose}>
      <nav>
        {path.length > 1 && (
          <button onClick={() => setPath(path.slice(0, -1))}>
            <ArrowLeft size={18} aria-hidden />
            Tillbaka
          </button>
        )}
        <button className="close" onClick={() => box.current!.close()}>
          Stäng
          <X size={18} aria-hidden />
        </button>
      </nav>
      <ReadingRole.Provider value={role}>
        <Panel node={node} go={(id) => id && setPath([...path, id])} />
      </ReadingRole.Provider>
    </dialog>
  );
}

/** Ämneskartan som eget spel: välj roll, utforska, rösta. */
export default function Game() {
  const { submit } = useResponses(false);
  const [role, setRole] = useState<RoleId>();
  const [reading, setReading] = useState<string>();
  const clearRound = useCallback(() => {
    setReading(undefined);
    setRole(undefined);
    window.scrollTo(0, 0);
  }, []);
  const restart = () => {
    playTap();
    clearRound();
  };
  // The questions and the receipt use the dark stage from the survey.
  useEffect(() => {
    document.documentElement.dataset.tab = 'play';
  }, []);
  return (
    <div className="game">
      {REVIEW && <header className="review-note">Prototyp · inga svar skickas eller sparas</header>}
      {!role ? (
        <Opening
          onChoose={(id) => {
            playChoose();
            setRole(id);
          }}
        />
      ) : (
        <main>
          <MapRound
            role={role}
            submit={submit}
            exitLabel="Byt roll"
            onExit={restart}
            onReset={restart}
            onArticles={(topicId, pmid) => setReading(pmid ?? topicId)}
          />
        </main>
      )}
      {role && <IdleGuard onReset={clearRound} />}
      {role && reading && <Reader role={role} key={reading} start={reading} onClose={() => setReading(undefined)} />}
    </div>
  );
}
