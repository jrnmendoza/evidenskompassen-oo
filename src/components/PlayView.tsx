import { useEffect, useState } from 'react';
import Tilt from 'react-parallax-tilt';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Clock,
  HeartHandshake,
  Layers,
  MessageCircle,
  Scissors,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ROLES, ROLE_MAP } from '../data/roles';
import { SCENARIOS } from '../data/scenarios';
import {
  fireCompletionConfetti,
  playChoose,
  playComplete,
  playTap,
  playTurn,
  prefersReducedMotion,
  supportsFineHover,
} from '../lib/sound';
import type { GameSubmission, RoleId, TopicCard, VoteChoice } from '../types';
import { DialogueShiftView } from './DialogueShiftView';
import { PlaySummary } from './PlaySummary';
import { ScenarioRound } from './ScenarioRound';
import { ShiftStageHero, useSoundToggle } from './ShiftStageHero';
import { SwipeDeck } from './SwipeDeck';

interface PlayViewProps {
  topics: TopicCard[];
  allSubmissions: GameSubmission[];
  realCount: number;
  showingSampleData: boolean;
  onCompleteSubmission: (
    role: RoleId,
    votes: Record<string, VoteChoice>,
    scenarios: Record<string, string>,
  ) => Promise<{ submission: GameSubmission; syncNote: string }>;
  onOpenInsights: () => void;
  onOpenCandidates: () => void;
  onOpenCandidatesForTopic: (topicId: string) => void;
}

type GameMode = 'dialogue' | 'deck';
type Phase = 'pick_role' | 'pick_mode' | 'dialogue' | 'deck' | 'scenarios' | 'summary';

const CAST_AVATARS = [
  { src: './characters/astrid.jpg', alt: 'Astrid' },
  { src: './characters/leo-parent.jpg', alt: 'Leo och pappa' },
  { src: './characters/colleague-new.jpg', alt: 'Sam' },
  { src: './characters/surgeon.jpg', alt: 'Ortopedjouren' },
];

function RoleGlyph({ id, size = 22 }: { id: RoleId; size?: number }) {
  if (id === 'op_ssk') return <Scissors size={size} aria-hidden="true" />;
  if (id === 'an_ssk') return <Activity size={size} aria-hidden="true" />;
  return <HeartHandshake size={size} aria-hidden="true" />;
}

export function PlayView({
  topics,
  allSubmissions,
  realCount,
  showingSampleData,
  onCompleteSubmission,
  onOpenInsights,
  onOpenCandidates,
  onOpenCandidatesForTopic,
}: PlayViewProps) {
  const [phase, setPhase] = useState<Phase>('pick_role');
  const [role, setRole] = useState<RoleId | null>(null);
  const [previewRole, setPreviewRole] = useState<RoleId | null>(null);
  const [canTilt, setCanTilt] = useState(false);
  const [soundOn, toggleSound] = useSoundToggle();
  const [cardIndex, setCardIndex] = useState(0);
  const [votes, setVotes] = useState<Record<string, VoteChoice>>({});
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [scenarioAnswers, setScenarioAnswers] = useState<Record<string, string>>({});
  const [completed, setCompleted] = useState<{
    submission: GameSubmission;
    syncNote: string;
  } | null>(null);

  useEffect(() => {
    setCanTilt(supportsFineHover() && !prefersReducedMotion());
  }, []);

  const handleSelectRole = (picked: RoleId) => {
    playChoose();
    setRole(picked);
    setPreviewRole(picked);
    setPhase('pick_mode');
  };

  const handleBackToRole = () => {
    playTap();
    setPhase('pick_role');
  };

  const handleLaunchMode = (mode: GameMode) => {
    if (!role) return;
    playTurn();
    setVotes({});
    setScenarioAnswers({});
    setCardIndex(0);
    setScenarioIndex(0);
    setCompleted(null);
    setPhase(mode === 'dialogue' ? 'dialogue' : 'deck');
  };

  const handleVote = (topicId: string, choice: VoteChoice) => {
    const nextVotes = { ...votes, [topicId]: choice };
    setVotes(nextVotes);

    if (cardIndex + 1 < topics.length) {
      setCardIndex((prev) => prev + 1);
    } else {
      setScenarioIndex(0);
      setPhase('scenarios');
    }
  };

  const handleUndoCard = () => {
    if (cardIndex <= 0) return;
    const prevIdx = cardIndex - 1;
    const prevTopic = topics[prevIdx];
    const nextVotes = { ...votes };
    if (prevTopic) delete nextVotes[prevTopic.id];
    setVotes(nextVotes);
    setCardIndex(prevIdx);
  };

  const handleSelectScenario = async (scenarioId: string, optionId: string) => {
    const nextScenarios = { ...scenarioAnswers, [scenarioId]: optionId };
    setScenarioAnswers(nextScenarios);

    if (scenarioIndex + 1 < SCENARIOS.length) {
      playTap();
      setScenarioIndex((prev) => prev + 1);
    } else if (role) {
      const result = await onCompleteSubmission(role, votes, nextScenarios);
      setCompleted(result);
      playComplete();
      fireCompletionConfetti();
      setPhase('summary');
    }
  };

  const handleScenarioBack = () => {
    if (scenarioIndex > 0) {
      setScenarioIndex((prev) => prev - 1);
    } else {
      setCardIndex(topics.length - 1);
      setPhase('deck');
    }
  };

  const handleReturnToModeOrRole = () => {
    playTap();
    setVotes({});
    setScenarioAnswers({});
    setCardIndex(0);
    setScenarioIndex(0);
    setCompleted(null);
    setPhase(role ? 'pick_mode' : 'pick_role');
  };

  const handleResetAll = () => {
    playTap();
    setRole(null);
    setPreviewRole(null);
    setVotes({});
    setScenarioAnswers({});
    setCardIndex(0);
    setScenarioIndex(0);
    setCompleted(null);
    setPhase('pick_role');
  };

  if (phase === 'dialogue' && role) {
    return (
      <DialogueShiftView
        role={role}
        topics={topics}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        onChangeRole={handleReturnToModeOrRole}
        onSaveVotes={onCompleteSubmission}
        onOpenInsights={onOpenInsights}
        onOpenCandidatesForTopic={onOpenCandidatesForTopic}
      />
    );
  }

  if (phase === 'deck' && role) {
    return (
      <SwipeDeck
        role={role}
        topics={topics}
        currentIndex={cardIndex}
        onVote={handleVote}
        onUndo={handleUndoCard}
        canUndo={cardIndex > 0}
        onChangeRole={handleReturnToModeOrRole}
      />
    );
  }

  if (phase === 'scenarios' && role) {
    return (
      <ScenarioRound
        role={role}
        scenarios={SCENARIOS}
        index={scenarioIndex}
        selectedOptionId={scenarioAnswers[SCENARIOS[scenarioIndex]?.id]}
        onSelectOption={handleSelectScenario}
        onBack={handleScenarioBack}
      />
    );
  }

  if (phase === 'summary' && completed) {
    return (
      <PlaySummary
        submission={completed.submission}
        allSubmissions={allSubmissions}
        topics={topics}
        syncNote={completed.syncNote}
        showingSampleData={showingSampleData}
        onExploreInsights={onOpenInsights}
        onExploreCandidates={onOpenCandidates}
        onStartNextPlayer={handleResetAll}
      />
    );
  }

  const activeRoleMeta = role ? ROLE_MAP[role] : null;

  return (
    <section className="play-stage" aria-label="Starta din runda i Evidenskompassen">
      {/* Compact Game Opening Stepper */}
      <div className="opening-stepper" aria-label="Steg inför start">
        <span className={`opening-step-pill ${phase === 'pick_role' ? 'is-current' : 'is-done'}`}>
          <span className="opening-step-num tabular">1</span>
          Välj din roll
        </span>
        <span className="opening-step-line" aria-hidden="true" />
        <span className={`opening-step-pill ${phase === 'pick_mode' ? 'is-current' : ''}`}>
          <span className="opening-step-num tabular">2</span>
          Välj spelläge
        </span>
      </div>

      <AnimatePresence mode="wait">
        {phase === 'pick_role' ? (
          <motion.div
            key="step-pick-role"
            initial={{ opacity: 0, transform: 'translateY(10px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            exit={{ opacity: 0, transform: 'translateY(-8px)' }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          >
            {/* Interactive Illustrated Shift-Preview Stage on Step 1 */}
            <ShiftStageHero
              previewRole={previewRole}
              soundOn={soundOn}
              onToggleSound={toggleSound}
            />

            <div className="opening-prompt-head">
              <h1>Vem kliver in på passet idag?</h1>
              <p className="entry-lead">
                Välj din yrkesroll på Operation Ortopedi — dina svar hjälper oss forma nästa
                Journal Club helt anonymt.
              </p>
            </div>

            <div className="role-select-grid" role="list" aria-label="Välj din yrkesroll">
              {ROLES.map((item) => (
                <Tilt
                  key={item.id}
                  tiltEnable={canTilt}
                  tiltMaxAngleX={5}
                  tiltMaxAngleY={5}
                  glareEnable={canTilt}
                  glareMaxOpacity={0.11}
                  glareBorderRadius="16px"
                  transitionSpeed={700}
                  className="tilt-card-wrap"
                >
                  <button
                    type="button"
                    className="role-select-card"
                    style={{
                      ['--card-accent' as string]: item.color,
                      ['--card-tint' as string]: item.tint,
                      ['--card-border' as string]: item.border,
                    }}
                    onMouseEnter={() => setPreviewRole(item.id)}
                    onFocus={() => setPreviewRole(item.id)}
                    onMouseLeave={() => setPreviewRole((cur) => (cur === item.id ? null : cur))}
                    onBlur={() => setPreviewRole((cur) => (cur === item.id ? null : cur))}
                    onClick={() => handleSelectRole(item.id)}
                  >
                    <div className="role-select-top">
                      <span
                        className="role-select-emblem"
                        style={{
                          background: item.tint,
                          color: item.color,
                          border: `1px solid ${item.border}`,
                        }}
                      >
                        <RoleGlyph id={item.id} size={24} />
                      </span>
                      <span
                        className="role-select-tag"
                        style={{ color: item.color, background: item.tint }}
                      >
                        {item.shortLabel}
                      </span>
                    </div>

                    <div className="role-select-body">
                      <span className="role-select-title">{item.label}</span>
                      <span className="role-select-desc">{item.summary}</span>
                    </div>

                    <div className="role-select-cta" style={{ color: item.color }}>
                      <span>Välj roll</span>
                      <ArrowRight size={16} className="role-select-arrow" aria-hidden="true" />
                    </div>
                  </button>
                </Tilt>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="step-pick-mode"
            initial={{ opacity: 0, transform: 'translateY(10px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            exit={{ opacity: 0, transform: 'translateY(-8px)' }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
          >
            {/* Locked-in Role Identity Banner */}
            {activeRoleMeta && (
              <div
                className="picked-role-banner"
                style={{
                  background: activeRoleMeta.tint,
                  borderColor: activeRoleMeta.border,
                }}
              >
                <div className="picked-role-left">
                  <span
                    className="role-icon-badge"
                    style={{
                      background: '#FFFFFF',
                      color: activeRoleMeta.color,
                      border: `1px solid ${activeRoleMeta.border}`,
                    }}
                  >
                    <RoleGlyph id={activeRoleMeta.id} size={20} />
                  </span>
                  <div>
                    <div className="picked-role-label" style={{ color: activeRoleMeta.color }}>
                      Redo för passet · {activeRoleMeta.label}
                    </div>
                    <div className="picked-role-sub">
                      Välj hur du vill utforska dagens frågor och påverka nästa Journal Club
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={toggleSound}
                    aria-pressed={soundOn}
                    aria-label={soundOn ? 'Stäng av ljud' : 'Slå på ljud'}
                    title={soundOn ? 'Ljud på' : 'Ljud av'}
                  >
                    {soundOn ? (
                      <Volume2 size={14} aria-hidden="true" />
                    ) : (
                      <VolumeX size={14} aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleBackToRole}
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    Byt roll
                  </button>
                </div>
              </div>
            )}

            <div className="opening-prompt-head">
              <h1>Hur vill du spela idag?</h1>
              <p className="entry-lead">
                Båda lägena är helt anonyma och skickar samma rollindelade signal till{' '}
                <strong>Insikter</strong> för nästa Journal Club.
              </p>
            </div>

            <div className="portal-grid" role="group" aria-label="Välj vilket spel du vill spela">
              {/* Portal 1: En dag på OO · Dialog */}
              <Tilt
                tiltEnable={canTilt}
                tiltMaxAngleX={4.5}
                tiltMaxAngleY={4.5}
                glareEnable={canTilt}
                glareMaxOpacity={0.12}
                glareBorderRadius="16px"
                transitionSpeed={700}
                className="tilt-card-wrap"
              >
                <button
                  type="button"
                  className="game-portal-card is-featured"
                  onClick={() => handleLaunchMode('dialogue')}
                >
                  <div className="portal-visual portal-visual-story">
                    <img
                      src="./scenes/act1-morning-or.jpg"
                      alt=""
                      className="portal-visual-bg"
                      aria-hidden="true"
                    />
                    <div className="portal-visual-scrim" aria-hidden="true" />
                    <div className="portal-visual-top">
                      <span className="pill pill-past" style={{ background: 'rgba(255,255,255,0.92)' }}>
                        <Sparkles size={12} aria-hidden="true" />
                        Rekommenderad
                      </span>
                      <span className="portal-time-chip tabular">~3 min · 4 vägval</span>
                    </div>
                    <div className="portal-cast-row" aria-hidden="true">
                      {CAST_AVATARS.map((c) => (
                        <img key={c.src} src={c.src} alt="" className="portal-cast-avatar" />
                      ))}
                    </div>
                  </div>

                  <div className="portal-body">
                    <div className="portal-title-row">
                      <span className="mode-icon">
                        <MessageCircle size={18} aria-hidden="true" />
                      </span>
                      <h3>En dag på OO · Dialog</h3>
                    </div>
                    <p>
                      Samtala med Astrid, Leo, Sam och ortopedjouren i fyra verklighetsnära vägval
                      utan enkelt facit — se vad forskningen visar efter varje val.
                    </p>
                    <div
                      className="portal-cta"
                      style={{
                        background: activeRoleMeta?.color ?? 'var(--ink)',
                        color: '#F6F5F1',
                      }}
                    >
                      <span>Starta dagens samtal</span>
                      <ArrowRight size={16} className="portal-cta-arrow" aria-hidden="true" />
                    </div>
                  </div>
                </button>
              </Tilt>

              {/* Portal 2: Snabbkortlek */}
              <Tilt
                tiltEnable={canTilt}
                tiltMaxAngleX={4.5}
                tiltMaxAngleY={4.5}
                glareEnable={canTilt}
                glareMaxOpacity={0.12}
                glareBorderRadius="16px"
                transitionSpeed={700}
                className="tilt-card-wrap"
              >
                <button
                  type="button"
                  className="game-portal-card"
                  onClick={() => handleLaunchMode('deck')}
                >
                  <div className="portal-visual portal-visual-deck">
                    <div className="portal-visual-top">
                      <span className="pill pill-neutral" style={{ background: 'rgba(255,255,255,0.92)' }}>
                        Snabbvariant
                      </span>
                      <span className="portal-time-chip tabular">~60 sek · {topics.length} kort</span>
                    </div>

                    {/* Interactive CSS fanned card stack */}
                    <div className="mini-card-fan" aria-hidden="true">
                      <span className="mini-fan-card is-left">Positionering</span>
                      <span className="mini-fan-card is-right">1+1+1 &amp; ute-team</span>
                      <span className="mini-fan-card is-front">
                        <strong>Fasta &amp; törst</strong>
                        <small>Svep vänster · upp · höger</small>
                      </span>
                    </div>
                  </div>

                  <div className="portal-body">
                    <div className="portal-title-row">
                      <span className="mode-icon">
                        <Layers size={18} aria-hidden="true" />
                      </span>
                      <h3>Snabbkortlek</h3>
                    </div>
                    <p>
                      Kort om tid på fikarasten? Svep snabbt igenom alla {topics.length} ämneskort
                      och välj din vinkel på 3 kliniska situationer.
                    </p>
                    <div className="portal-cta portal-cta-secondary">
                      <span>Starta Snabbkortleken</span>
                      <ArrowRight size={16} className="portal-cta-arrow" aria-hidden="true" />
                    </div>
                  </div>
                </button>
              </Tilt>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="entry-meta-strip" style={{ marginTop: 18 }}>
        <div className="entry-meta-items">
          <span className="entry-meta-item">
            <Clock size={15} aria-hidden="true" />
            {phase === 'pick_role' ? 'Steg 1 av 2 · Välj roll' : 'Steg 2 av 2 · Välj spel'}
          </span>
          <span className="entry-meta-item">
            <ShieldCheck size={15} aria-hidden="true" />
            100 % anonymt — ingen inloggning
          </span>
        </div>
        <span className="tabular" style={{ fontWeight: 700, color: 'var(--ink)' }}>
          {realCount > 0 ? `${realCount} riktiga svar insamlade` : 'Redo för första kollegan'}
        </span>
      </div>
    </section>
  );
}
