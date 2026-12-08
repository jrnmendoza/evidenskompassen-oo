import { useEffect, useState } from 'react';
import Tilt from 'react-parallax-tilt';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, Compass, Volume2, VolumeX } from 'lucide-react';
import { ROLE_MAP } from '../data/roles';
import {
  isSoundEnabled,
  playTap,
  prefersReducedMotion,
  setSoundEnabled,
  supportsFineHover,
} from '../lib/sound';
import type { RoleId } from '../types';

interface StageStop {
  id: string;
  time: string;
  room: string;
  characterName: string;
  characterRole: string;
  avatar: string;
  sceneImage: string;
  sceneAlt: string;
  quote: string;
  accent: string;
}

const STAGE_STOPS: StageStop[] = [
  {
    id: 'morning',
    time: '07:40',
    room: 'Sal 3 · Morgonstart',
    characterName: 'Astrid, 83 år',
    characterRole: 'Höftfraktur · Sträckbord',
    avatar: './characters/astrid.jpg',
    sceneImage: './scenes/act1-morning-or.jpg',
    sceneAlt: 'Morgonljus i modern ortopedisk operationssal med sträckbord',
    quote: '”Jag är så torr i munnen och lite rädd för det smala bordet. Kan vi ta det lugnt?”',
    accent: '#A85D16',
  },
  {
    id: 'pediatric',
    time: '10:15',
    room: 'Sal 2 · Barnortopedi',
    characterName: 'Leo, 7 år & pappa',
    characterRole: '1+1+1 på sal & ute-team',
    avatar: './characters/leo-parent.jpg',
    sceneImage: './scenes/act2-pediatric-or.jpg',
    sceneAlt: 'Varm och lugn pediatrisk förberedelse i nordisk operationssal',
    quote: '”Han skakar lite av kylan och masken — är ni tillräckligt många här inne?”',
    accent: '#0F6B6E',
  },
  {
    id: 'midday',
    time: '12:15',
    room: 'Sal 4 · Höftprotes',
    characterName: 'Sam',
    characterRole: 'Ny kollega · Lunchkedjan',
    avatar: './characters/colleague-new.jpg',
    sceneImage: './scenes/act3-midshift-or.jpg',
    sceneAlt: 'Ortopedisk operationssal mitt på dagen under höftprotes',
    quote: '”Axlarna värker redan och dörren öppnades igen… borde jag ha sagt ifrån?”',
    accent: '#1F5693',
  },
  {
    id: 'dusk',
    time: '15:35',
    room: 'Briefing · Kvällsjour',
    characterName: 'Ortopedjouren',
    characterRole: 'Akutfall vs. 11 h dygnsvila',
    avatar: './characters/surgeon.jpg',
    sceneImage: './scenes/act4-dusk-corridor.jpg',
    sceneAlt: 'Skymningsljus genom sjukhusfönster i Malmö över briefingbord',
    quote: '”Väntar vi till imorgon ligger hon en natt till i smärta. Kan vi köra ikväll?”',
    accent: '#12232B',
  },
];

interface ShiftStageHeroProps {
  previewRole: RoleId | null;
  soundOn: boolean;
  onToggleSound: () => void;
}

export function ShiftStageHero({
  previewRole,
  soundOn,
  onToggleSound,
}: ShiftStageHeroProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [canTilt, setCanTilt] = useState(false);

  useEffect(() => {
    setCanTilt(supportsFineHover() && !prefersReducedMotion());
  }, []);

  // Gentle auto-cycle between the 4 stops until user interacts (skipped if reduced motion)
  useEffect(() => {
    if (userPaused || prefersReducedMotion()) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % STAGE_STOPS.length);
    }, 6800);
    return () => window.clearInterval(id);
  }, [userPaused]);

  const stop = STAGE_STOPS[activeIdx];
  const roleMeta = previewRole ? ROLE_MAP[previewRole] : null;
  const activeAccent = roleMeta ? roleMeta.color : stop.accent;

  const handleSelectStop = (idx: number) => {
    setUserPaused(true);
    setActiveIdx(idx);
    playTap();
  };

  return (
    <div
      className="shift-hero-shell"
      onMouseEnter={() => setUserPaused(true)}
      style={{
        borderColor: roleMeta ? roleMeta.border : undefined,
      }}
    >
      <Tilt
        tiltEnable={canTilt}
        tiltMaxAngleX={3.5}
        tiltMaxAngleY={4.5}
        glareEnable={canTilt}
        glareMaxOpacity={0.12}
        glareColor="#ffffff"
        glarePosition="all"
        glareBorderRadius="14px"
        transitionSpeed={900}
        className="shift-hero-tilt"
      >
        <div className="shift-hero-stage" aria-live="polite">
          {/* Smoothly crossfading illustrated OR scene plates */}
          <AnimatePresence initial={false}>
            <motion.img
              key={stop.id}
              src={stop.sceneImage}
              alt={stop.sceneAlt}
              className="shift-hero-bg"
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
            />
          </AnimatePresence>

          <div className="shift-hero-scrim" aria-hidden="true" />

          {/* Top Bar: Time + Active Role Lens + Sound Toggle */}
          <div className="shift-hero-topbar">
            <div className="shift-hero-badges">
              <span className="shift-time-pill tabular">
                <Clock size={12} aria-hidden="true" />
                {stop.time} · {stop.room}
              </span>

              {roleMeta && (
                <motion.span
                  key={roleMeta.id}
                  className="shift-role-lens"
                  style={{ background: roleMeta.color }}
                  initial={{ opacity: 0, transform: 'translateY(-3px)' }}
                  animate={{ opacity: 1, transform: 'translateY(0px)' }}
                  transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                >
                  <Compass size={12} aria-hidden="true" />
                  Perspektiv: {roleMeta.shortLabel}
                </motion.span>
              )}
            </div>

            <button
              type="button"
              className="sound-toggle-btn"
              onClick={onToggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'Stäng av diskreta klickljud' : 'Slå på diskreta klickljud'}
              title={soundOn ? 'Ljud på — klicka för tyst läge' : 'Ljud av — klicka för ljud'}
            >
              {soundOn ? (
                <>
                  <Volume2 size={14} aria-hidden="true" />
                  <span>Ljud på</span>
                </>
              ) : (
                <>
                  <VolumeX size={14} aria-hidden="true" />
                  <span>Tyst</span>
                </>
              )}
            </button>
          </div>

          {/* Bottom Floating Character Preview Card */}
          <div className="shift-hero-overlay">
            <AnimatePresence mode="wait">
              <motion.div
                key={stop.id}
                className="shift-character-card"
                initial={{ opacity: 0, transform: 'translateY(8px)' }}
                animate={{ opacity: 1, transform: 'translateY(0px)' }}
                exit={{ opacity: 0, transform: 'translateY(-4px)' }}
                transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              >
                <img
                  src={stop.avatar}
                  alt={stop.characterName}
                  className="shift-character-avatar"
                  style={{ borderColor: activeAccent }}
                />
                <div className="shift-character-copy">
                  <div className="shift-character-head">
                    <strong>{stop.characterName}</strong>
                    <span>{stop.characterRole}</span>
                  </div>
                  <p>{stop.quote}</p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </Tilt>

      {/* Interactive 4-Stop Cast & Timeline Strip */}
      <div className="shift-stops-bar" role="tablist" aria-label="Förhandsvisa dagens fyra vägval">
        {STAGE_STOPS.map((item, idx) => {
          const isCurrent = idx === activeIdx;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              className={`shift-stop-btn ${isCurrent ? 'is-active' : ''}`}
              onClick={() => handleSelectStop(idx)}
            >
              <img src={item.avatar} alt="" className="shift-stop-thumb" aria-hidden="true" />
              <span className="shift-stop-meta">
                <span className="shift-stop-time tabular">{item.time}</span>
                <span className="shift-stop-name">{item.characterName.split(',')[0]}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Shared hook so PlayView & DialogueShiftView stay in sync on sound preference */
export function useSoundToggle(): [boolean, () => void] {
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const toggle = () => {
    setSoundOn((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      if (next) playTap();
      return next;
    });
  };
  return [soundOn, toggle];
}
