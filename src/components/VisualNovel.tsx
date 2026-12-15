import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, BookOpenText, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import {
  CHARACTERS,
  WORKDAY_SCENES,
  type CharacterId,
  type DialogueLine,
  type DialogueState,
  type Expression,
  type DialogueTurn1Choice,
  type DialogueTurn2Choice,
  type WorkdayScene,
} from '../data/dialogueCampaign';
import { ROLE_MAP } from '../data/roles';
import { playChoose, playTap } from '../lib/sound';
import { speechCues } from '../lib/speech';
import { shuffled } from '../lib/shuffle';
import { applyChoice } from '../lib/workday';
import { RoundBar } from './Round';
import { Balance, Choices, Outcome } from './Workday';
import type { RoundProps } from './PlayView';
import '../styles/novel.css';

type StoryProps = Pick<RoundProps, 'onArticles' | 'onExit'> & {
  scene: WorkdayScene;
  day: DialogueState;
  onFinish: (day: DialogueState) => void;
};

// All four expressions share one sheet per costume, so a line change needs no fetch.
const frames: Record<Expression, string> = {
  focused: '0% 0%',
  speaking: '100% 0%',
  concerned: '0% 100%',
  warm: '100% 100%',
};

// Mouth sheet columns match the three speaking expressions. Rows are lip poses.
const columns = { speaking: '0%', concerned: '50%', warm: '100%' };
const rows = { closed: '0%', parted: '50%', rounded: '100%' };

function Portrait({
  character,
  line,
  apron = false,
}: {
  character: CharacterId;
  line?: DialogueLine;
  apron?: boolean;
}) {
  const speech = line?.speaker === character ? line : undefined;
  const active = !line || !!speech;
  const expression = speech?.expression ?? line?.listeners?.[character] ?? 'focused';
  const sheet = './characters/expressions/' + (apron ? 'team-apron' : character);
  const art = useRef<HTMLDivElement>(null);
  const mouth = useRef<HTMLDivElement>(null);
  const text = speech?.text;
  const settlesTo = speech?.settlesTo;

  useLayoutEffect(() => {
    const lips = mouth.current;
    const face = art.current;
    if (!text || !lips || !face || expression === 'focused') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;
    const { cues, duration } = speechCues(text);
    const poses = cues.map(({ pose, start }) => ({
      backgroundPosition: columns[expression] + ' ' + rows[pose],
      offset: start / duration,
      easing: 'step-end',
      opacity: 1,
    }));
    const talking = lips.animate(poses, { duration });
    // Both layers finish together, even on a long line or a quick rewind.
    const reaction =
      expression === 'speaking'
        ? face.animate(
            [{ backgroundPosition: frames.speaking }, { backgroundPosition: frames[settlesTo ?? 'focused'] }],
            { duration, easing: 'step-end', fill: 'forwards' },
          )
        : undefined;
    function stop() {
      talking.cancel();
      reaction?.cancel();
    }
    reduced.addEventListener('change', stop);
    return () => {
      reduced.removeEventListener('change', stop);
      stop();
    };
  }, [text, expression, settlesTo]);

  return (
    <div
      aria-hidden
      className={'portrait ' + (active ? 'speaking' : 'listening')}
      data-person={character}
      data-expression={expression}
    >
      <div
        ref={art}
        className="portrait-art"
        style={
          {
            backgroundImage: `url("${sheet}.webp")`,
            '--face': frames[expression],
          } as CSSProperties
        }
      >
        <div className="portrait-head">
          {speech && (
            <div
              ref={mouth}
              className="portrait-mouth"
              style={{
                backgroundImage: `url("${sheet}-mouth.webp")`,
                backgroundPosition: columns[speech.expression] + ' 0%',
              }}
            />
          )}
          <div className="portrait-blink" style={{ backgroundImage: `url("${sheet}-blink.webp")` }} />
        </div>
      </div>
    </div>
  );
}

function Context({ scene, day }: Pick<StoryProps, 'scene' | 'day'>) {
  return (
    <div className="scene-copy">
      <p>{scene.getContext(day)}</p>
      {scene.contextNote && (
        <p className="context">
          <strong>{scene.contextNote.title}</strong> {scene.contextNote.text}
        </p>
      )}
    </div>
  );
}

type Beat = DialogueLine | { action: string };
function Transcript({ scene, day, lines }: Pick<StoryProps, 'scene' | 'day'> & { lines: Beat[] }) {
  const log = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="log-button"
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          log.current?.showModal();
          log.current?.scrollTo(0, 0);
        }}
      >
        <BookOpenText size={19} aria-hidden /> Samtal
      </button>
      <dialog className="scene-log" ref={log} aria-labelledby="log-title">
        <div className="row">
          <h2 id="log-title">Samtal · {scene.time}</h2>
          <button aria-label="Stäng samtalet" onClick={() => log.current?.close()}>
            <X size={21} aria-hidden />
          </button>
        </div>
        <h3>{scene.title}</h3>
        <Context scene={scene} day={day} />
        {lines.map((beat, i) =>
          'action' in beat ? (
            <div className="own" key={i}>
              <strong>Ditt val · {ROLE_MAP[day.role].label}</strong>
              <p>{beat.action}</p>
            </div>
          ) : (
            <div className="line" key={i}>
              <strong>{CHARACTERS[beat.speaker].name}</strong>
              <blockquote>”{beat.text}”</blockquote>
            </div>
          ),
        )}
        <h3>Så läser du balansen</h3>
        <p>
          Staplarna visar vad som får utrymme under passet. Plus och minus visar hur ditt senaste val påverkar
          balansen. Det finns inget givet facit.
        </p>
        <button className="btn primary" onClick={() => log.current?.close()}>
          Tillbaka till scenen
        </button>
      </dialog>
    </>
  );
}

// The full line is immediately available to assistive technology and never blocks input.
function Speech({ text }: { text: string }) {
  const words = ('”' + text + '”').split(' ');
  return (
    <blockquote id="spoken">
      <span className="sr">”{text}”</span>
      <span aria-hidden>
        {words.map((word, i) => (
          <span key={i} style={{ animationDelay: Math.min(42, 950 / words.length) * i + 'ms' }}>
            {word}{' '}
          </span>
        ))}
      </span>
    </blockquote>
  );
}

export function VisualNovel({ scene, day, onArticles, onFinish, onExit }: StoryProps) {
  // This component is keyed by scene. Undo and rereading keep the same order.
  const [openingChoices] = useState(() => shuffled(scene.getTurn1Choices(day)));
  const [first, setFirst] = useState<DialogueTurn1Choice>();
  const [second, setSecond] = useState<DialogueTurn2Choice>();
  // -1 opens the room. Each turn ends with a choice or the reflection.
  const [cursor, setCursor] = useState(-1);
  const stage = useRef<HTMLElement>(null);
  const opening = scene.getOpeningLines(day);
  const replies = second ? [second.closingReply] : first ? first.characterReactions : opening;
  const intro = cursor === -1;
  const reading = cursor < replies.length;
  const line = replies[cursor];
  const last = second ?? first;
  const next = WORKDAY_SCENES[scene.stepNumber];
  const afterFirst = first ? applyChoice(day, scene, first) : day;
  const current = second ? applyChoice(afterFirst, scene, second) : afterFirst;
  const turn = second ? 2 : first ? 1 : 0;
  const position = turn + '-' + cursor;
  const focusId = intro ? 'scene-title' : reading ? 'speaker' : second ? 'outcome-title' : 'prompt';
  const lead = opening[0].speaker;
  const history: Beat[] = [
    ...(first ? opening : []),
    ...(first ? [{ action: first.action }] : []),
    ...(first && second ? [...first.characterReactions, { action: second.action }] : []),
    ...replies.slice(0, cursor + 1),
  ];

  useLayoutEffect(() => {
    const target = stage.current?.querySelector<HTMLElement>('#' + focusId);
    if (!target?.getClientRects().length) return;
    target.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [position, focusId]);

  function forward() {
    playTap();
    setCursor(cursor + 1);
  }
  function undo() {
    playTap();
    if (second && first) {
      setSecond(undefined);
      setCursor(first.characterReactions.length);
    } else {
      setFirst(undefined);
      setCursor(opening.length);
    }
  }
  function back() {
    playTap();
    setCursor(cursor - 1);
  }
  const who = ROLE_MAP[day.role];
  const [room, occasion] = scene.location.split(' · ');
  return (
    <section
      className="novel scene"
      ref={stage}
      data-page={reading ? 'dialogue' : second ? 'reflection' : 'decision'}
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) return;
        const el = e.target as HTMLElement;
        if (el.closest('dialog')) return;
        if (e.key === 'ArrowLeft' && cursor > (first ? 0 : -1)) {
          e.preventDefault();
          back();
        } else if (
          reading &&
          (e.key === 'ArrowRight' || (el.id === focusId && [' ', 'Enter'].includes(e.key)))
        ) {
          e.preventDefault();
          forward();
        }
      }}
    >
      <div className="room" aria-hidden>
        <img src={scene.image} alt="" fetchPriority="high" />
      </div>
      <div className="scene-tools">
        <RoundBar
          role={day.role}
          onExit={onExit}
          label={'Vägval ' + scene.stepNumber + ' av ' + WORKDAY_SCENES.length}
        />
        <div className="when">
          <strong>{scene.time}</strong>
          <span>{room}</span>
          <div aria-hidden>
            {WORKDAY_SCENES.map((s) => (
              <i key={s.id} className={s.stepNumber <= scene.stepNumber ? 'elapsed' : ''} />
            ))}
          </div>
        </div>
        <Balance
          balance={current.balance}
          before={second ? afterFirst.balance : first ? day.balance : undefined}
        />
        <Transcript day={day} scene={scene} lines={history} />
      </div>
      <div className="cast" data-lead={lead} data-scene={scene.id} data-dialogue={!!line} aria-hidden>
        <Portrait character={lead} line={line} />
        <Portrait character="colleague_team" line={line} apron={scene.id === 'scene-midday'} />
        {lead === 'leo_parent' && <Portrait character="leo" line={line} />}
      </div>
      <div className="story-box">
        <div key={position} className="story-content">
          {!intro && (
            <h1 className="sr">
              {scene.time} · {scene.title}
            </h1>
          )}
          {reading ? (
            <div className="dialogue-page">
              {intro ? (
                <>
                  <span className="nameplate">
                    Vägval {scene.stepNumber} av {WORKDAY_SCENES.length} · {occasion}
                  </span>
                  <h1 id="scene-title" tabIndex={-1} aria-describedby="situation">
                    <span className="sr">
                      {scene.time} · {scene.location}.{' '}
                    </span>
                    {scene.title}
                  </h1>
                  <div id="situation">
                    <Context day={day} scene={scene} />
                  </div>
                </>
              ) : (
                <>
                  <h2
                    className="nameplate"
                    id="speaker"
                    tabIndex={-1}
                    aria-describedby={last && !cursor ? 'last-action spoken' : 'spoken'}
                  >
                    {CHARACTERS[line.speaker].name}
                  </h2>
                  {last && !cursor && (
                    <div id="last-action" className="own">
                      <strong>Ditt val · {who.label}</strong> {last.label}
                    </div>
                  )}
                  <Speech text={line.text} />
                </>
              )}
              <button onClick={forward} className="continue">
                {cursor < replies.length - 1 ? 'Fortsätt' : second ? 'Se följderna' : 'Visa vägval'}
                <ChevronRight size={20} aria-hidden />
              </button>
            </div>
          ) : !first ? (
            <Choices
              prompt="Vad vill du prioritera här?"
              choices={openingChoices}
              choose={(c) => {
                playChoose();
                setFirst(c);
                setCursor(0);
              }}
            />
          ) : !second ? (
            <Choices
              prompt="Vad gör du härnäst?"
              choices={first.followUpChoices()}
              choose={(c) => {
                playChoose();
                setSecond(c);
                setCursor(0);
              }}
            />
          ) : (
            <Outcome choice={second} onArticles={onArticles} />
          )}
        </div>
        <div className="row next-turn">
          {cursor > (first ? 0 : -1) && (
            <button className="text-button" onClick={back}>
              <ChevronLeft size={17} aria-hidden />
              Tillbaka
            </button>
          )}
          {first && (
            <button className="text-button" onClick={undo}>
              <RotateCcw size={15} aria-hidden />
              Ångra val
            </button>
          )}
          {!reading && second && (
            <button className="btn primary" onClick={() => onFinish(current)}>
              {next ? 'Nästa vägval · ' + next.time : 'Summera och rösta'}
              <ArrowRight size={17} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
