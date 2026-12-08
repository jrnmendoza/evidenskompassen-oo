import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { prefersReducedMotion } from '../lib/sound';
import { TopicIcon } from './TopicGraphic';

const DIALOG_STOPS = [
  {
    id: 'astrid',
    time: '07:40',
    name: 'Astrid',
    scene: './scenes/act1-morning-or.jpg',
    avatar: './characters/astrid.jpg',
    teaser: '”Jag är så torr i munnen och rädd för bordet…”',
  },
  {
    id: 'leo',
    time: '10:15',
    name: 'Leo, 7 år',
    scene: './scenes/act2-pediatric-or.jpg',
    avatar: './characters/leo-parent.jpg',
    teaser: '”Han skakar av kylan — räcker 1+1+1 på sal?”',
  },
  {
    id: 'sam',
    time: '12:15',
    name: 'Sam',
    scene: './scenes/act3-midshift-or.jpg',
    avatar: './characters/colleague-new.jpg',
    teaser: '”Dörren öppnades igen… borde jag sagt ifrån?”',
  },
  {
    id: 'surgeon',
    time: '15:35',
    name: 'Jouren',
    scene: './scenes/act4-dusk-corridor.jpg',
    avatar: './characters/surgeon.jpg',
    teaser: '”Kan vi operera höftfrakturen ikväll?”',
  },
];

const DUEL_MATCHUPS = [
  {
    id: 'm1',
    leftId: 'positioning-safety',
    leftColor: '#0F6B6E',
    leftBg: '#E2F2F2',
    leftTitle: 'Positionering',
    leftSub: 'Tryck & nerver',
    rightId: 'recovery-oncall',
    rightColor: '#3B4C73',
    rightBg: '#E7EBF5',
    rightTitle: '11 h dygnsvila',
    rightSub: 'Jour & ork',
  },
  {
    id: 'm2',
    leftId: 'pediatric-ortho',
    leftColor: '#A85D16',
    leftBg: '#FAECD9',
    leftTitle: 'Barnortopedi',
    leftSub: 'Hypotermi & lugn',
    rightId: 'green-or-materials',
    rightColor: '#2E7D4F',
    rightBg: '#E1F3E8',
    rightTitle: 'Grön OP',
    rightSub: 'Svinn & material',
  },
  {
    id: 'm3',
    leftId: 'fasting-thirst-prep',
    leftColor: '#0F6B6E',
    leftBg: '#E2F2F2',
    leftTitle: 'Fasta & törst',
    leftSub: 'Muntorrhet (PPM)',
    rightId: 'workflow-roles',
    rightColor: '#1F5693',
    rightBg: '#E3EEF9',
    rightTitle: '1+1+1 & ute-team',
    rightSub: 'Roller & lunch',
  },
  {
    id: 'm4',
    leftId: 'amputation-gabapentin',
    leftColor: '#A85D16',
    leftBg: '#FAECD9',
    leftTitle: 'Gabapentin-SBAR',
    leftSub: 'Fantomsmärta',
    rightId: 'psych-safety',
    rightColor: '#1F5693',
    rightBg: '#E3EEF9',
    rightTitle: 'Trygghet på sal',
    rightSub: 'Säga ifrån',
  },
];

export function DialogPortalVisual() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % DIALOG_STOPS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, []);

  const current = DIALOG_STOPS[idx];

  return (
    <div className="portal-visual portal-visual-story">
      <AnimatePresence initial={false}>
        <motion.img
          key={current.id}
          src={current.scene}
          alt=""
          className="portal-visual-bg"
          aria-hidden="true"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
        />
      </AnimatePresence>
      <div className="portal-visual-scrim" aria-hidden="true" />

      <div className="portal-visual-top">
        <span className="pill pill-past" style={{ background: 'rgba(255,255,255,0.92)' }}>
          <Sparkles size={12} aria-hidden="true" />
          Rekommenderad
        </span>
        <span className="portal-time-chip tabular">~3 min · 4 vägval</span>
      </div>

      <div className="portal-story-bottom" aria-hidden="true">
        <div className="portal-cast-row">
          {DIALOG_STOPS.map((stop, i) => (
            <img
              key={stop.id}
              src={stop.avatar}
              alt=""
              className={`portal-cast-avatar ${i === idx ? 'is-speaking' : ''}`}
            />
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            className="portal-live-quote"
            initial={{ opacity: 0, transform: 'translateY(4px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            exit={{ opacity: 0, transform: 'translateY(-3px)' }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          >
            <strong className="tabular">{current.time} · {current.name}:</strong> {current.teaser}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export function DuelPortalVisual({ topicCount }: { topicCount: number }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % DUEL_MATCHUPS.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, []);

  const pair = DUEL_MATCHUPS[idx];

  return (
    <div className="portal-visual portal-visual-deck">
      <div className="portal-visual-top">
        <span className="pill pill-neutral" style={{ background: 'rgba(255,255,255,0.92)' }}>
          Snabbvariant · {topicCount} ämnen
        </span>
        <span className="portal-time-chip tabular">~60 sek · 8 dueller</span>
      </div>

      <div className="mini-duel-stage" aria-hidden="true">
        <AnimatePresence mode="wait">
          <motion.div
            key={pair.id}
            className="mini-duel-preview"
            initial={{ opacity: 0, transform: 'translateY(5px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            exit={{ opacity: 0, transform: 'translateY(-4px)' }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
          >
            <span className="mini-duel-card is-left">
              <span className="mini-duel-icon" style={{ background: pair.leftBg }}>
                <TopicIcon topicId={pair.leftId} size={18} color={pair.leftColor} />
              </span>
              <span>
                <strong>{pair.leftTitle}</strong>
                <small>{pair.leftSub}</small>
              </span>
            </span>
            <span className="mini-duel-vs">eller</span>
            <span className="mini-duel-card is-right">
              <span className="mini-duel-icon" style={{ background: pair.rightBg }}>
                <TopicIcon topicId={pair.rightId} size={18} color={pair.rightColor} />
              </span>
              <span>
                <strong>{pair.rightTitle}</strong>
                <small>{pair.rightSub}</small>
              </span>
            </span>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
