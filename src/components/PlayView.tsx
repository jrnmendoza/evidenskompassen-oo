import { useEffect, useState } from 'react';
import Tilt from 'react-parallax-tilt';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  HeartHandshake,
  MessageCircle,
  Scissors,
  ShieldCheck,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CANDIDATE_ARTICLES } from '../data/candidates';
import { ROLES, ROLE_MAP } from '../data/roles';
import { SCENARIOS } from '../data/scenarios';
import {
  fireCompletionConfetti,
  isSoundEnabled,
  playChoose,
  playComplete,
  playTap,
  playTurn,
  prefersReducedMotion,
  setSoundEnabled,
  supportsFineHover,
} from '../lib/sound';
import type { GameSubmission, RoleId, TopicCard, VoteChoice } from '../types';
import { DialogueShiftView } from './DialogueShiftView';
import { PlaySummary } from './PlaySummary';
import { DialogPortalVisual, DuelPortalVisual } from './PortalPreviews';
import { ScenarioRound } from './ScenarioRound';
import { TopicDuel } from './TopicDuel';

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

type GameMode = 'dialogue' | 'duel';
type Phase = 'pick_role' | 'pick_mode' | 'dialogue' | 'duel' | 'scenarios' | 'summary';

const ROLE_LENS_COPY: Record<RoleId, string> = {
  op_ssk:
    'Operationssjuksköterska — ditt perspektiv på sterilitet, positionering, material, ergonomi och samarbete på sal.',
  an_ssk:
    'Anestesisjuksköterska — ditt perspektiv på fasta, luftväg, hypotermi, smärtlindring och trygg övervakning.',
  usk:
    'Undersköterska — ditt perspektiv på patientnära omvårdnad, positionering, logistik, förflyttning och ute-team.',
};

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
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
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

  const toggleSound = () => {
    setSoundOn((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      if (next) playTap();
      return next;
    });
  };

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
    setScenarioIndex(0);
    setCompleted(null);
    setPhase(mode === 'dialogue' ? 'dialogue' : 'duel');
  };

  const handleDuelComplete = (duelVotes: Record<string, VoteChoice>) => {
    setVotes(duelVotes);
    setScenarioIndex(0);
    setPhase('scenarios');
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
      setPhase('duel');
    }
  };

  const handleReturnToModeOrRole = () => {
    playTap();
    setVotes({});
    setScenarioAnswers({});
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

  if (phase === 'duel' && role) {
    return (
      <TopicDuel
        role={role}
        topics={topics}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        onComplete={handleDuelComplete}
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
  const hoverRoleMeta = previewRole ? ROLE_MAP[previewRole] : null;

  return (
    <section className="play-stage" aria-label="Starta din runda i Evidenskompassen">
      {/* Compact Game Opening Stepper + Sound Toggle */}
      <div className="opening-topbar">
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

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={toggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? 'Stäng av diskreta klickljud' : 'Slå på diskreta klickljud'}
          title={soundOn ? 'Ljud på — klicka för tyst läge' : 'Tyst — klicka för ljud'}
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

      <AnimatePresence mode="wait">
        {phase === 'pick_role' ? (
          <motion.div
            key="step-pick-role"
            initial={{ opacity: 0, transform: 'translateY(8px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            exit={{ opacity: 0, transform: 'translateY(-6px)' }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          >
            {/* Unified Unit-Wide Atmospheric Banner (represents all of Operation Ortopedi, both modes) */}
            <div
              className="unit-opening-banner"
              style={{
                ['--banner-accent' as string]: hoverRoleMeta?.color ?? '#0F6B6E',
              }}
            >
              <img
                src="./scenes/act1-morning-or.jpg"
                alt=""
                className="unit-opening-bg"
                aria-hidden="true"
              />
              <div className="unit-opening-scrim" aria-hidden="true" />

              <div className="unit-opening-content">
                <div className="unit-opening-eyebrow">
                  <Compass size={14} aria-hidden="true" />
                  <span>Operation Ortopedi · Malmö · Journal Club</span>
                </div>

                <h1>Vem kliver in på passet idag?</h1>

                <p className="unit-opening-sub" aria-live="polite">
                  {previewRole
                    ? ROLE_LENS_COPY[previewRole]
                    : 'Välj din yrkesroll först — i nästa steg väljer du mellan ett kort dialogpass eller snabba dueller.'}
                </p>

                <div className="unit-pulse-chips">
                  <span className="unit-pulse-chip tabular">
                    {topics.length} aktuella OO-ämnen
                  </span>
                  <span className="unit-pulse-chip tabular">
                    <BookOpen size={12} aria-hidden="true" />
                    {CANDIDATE_ARTICLES.length} PubMed-studier
                  </span>
                  <span className="unit-pulse-chip">
                    <ShieldCheck size={12} aria-hidden="true" />
                    100 % anonymt
                  </span>
                </div>
              </div>
            </div>

            {/* Step 1 Hero Action: 3 Tactile Profession Character Cards (immediately above the fold) */}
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
            initial={{ opacity: 0, transform: 'translateY(8px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            exit={{ opacity: 0, transform: 'translateY(-6px)' }}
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

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleBackToRole}
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  Byt roll
                </button>
              </div>
            )}

            <div className="opening-prompt-head">
              <h1>Hur vill du spela idag?</h1>
              <p className="entry-lead">
                Båda lägena avslutas med <strong>3 JC-polletter</strong> och skickar samma
                anonyma, rollindelade signal direkt till <strong>Insikter</strong>.
              </p>
            </div>

            {/* Step 2: Each Game Portal Owns Its Own Bespoke Live Visual Preview */}
            <div className="portal-grid" role="group" aria-label="Välj vilket spel du vill spela">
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
                  <DialogPortalVisual />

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
                  onClick={() => handleLaunchMode('duel')}
                >
                  <DuelPortalVisual topicCount={topics.length} />

                  <div className="portal-body">
                    <div className="portal-title-row">
                      <span className="mode-icon">
                        <Swords size={18} aria-hidden="true" />
                      </span>
                      <h3>Snabbduellen</h3>
                    </div>
                    <p>
                      Kort fikarast? Alla {topics.length} OO-ämnen möts i 8 rappa ett-mot-ett-val —
                      sedan lägger du dina 3 JC-polletter på dina starkaste vinnare.
                    </p>
                    <div className="portal-cta portal-cta-secondary">
                      <span>Starta Snabbduellen</span>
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
