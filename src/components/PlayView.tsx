import { useEffect, useState } from 'react';
import Tilt from 'react-parallax-tilt';
import {
  Activity,
  ChevronRight,
  Clock,
  HeartHandshake,
  Layers,
  MessageCircle,
  Scissors,
  ShieldCheck,
} from 'lucide-react';
import { ROLES } from '../data/roles';
import { SCENARIOS } from '../data/scenarios';
import {
  fireCompletionConfetti,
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
type Phase = 'pick_role' | 'dialogue' | 'deck' | 'scenarios' | 'summary';

function RoleGlyph({ id }: { id: RoleId }) {
  if (id === 'op_ssk') return <Scissors size={21} aria-hidden="true" />;
  if (id === 'an_ssk') return <Activity size={21} aria-hidden="true" />;
  return <HeartHandshake size={21} aria-hidden="true" />;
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
  const [gameMode, setGameMode] = useState<GameMode>('dialogue');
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

  const startWithRole = (picked: RoleId) => {
    playTurn();
    setRole(picked);
    setVotes({});
    setScenarioAnswers({});
    setCardIndex(0);
    setScenarioIndex(0);
    setCompleted(null);
    setPhase(gameMode === 'dialogue' ? 'dialogue' : 'deck');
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

  const handleReset = () => {
    setRole(null);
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
        onChangeRole={handleReset}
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
        onChangeRole={handleReset}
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
        onStartNextPlayer={handleReset}
      />
    );
  }

  return (
    <section className="play-stage" aria-label="Välj läge och yrkesroll">
      <div className="entry-header">
        <h1>Vad vill du diskutera på nästa Journal Club?</h1>
        <p className="entry-lead">
          Kliv in i 4 vardagliga vägval på Operation Ortopedi där olika behov krockar och inget
          svar är givet — eller svep snabbt genom ämneskorten på fikarasten.
        </p>
      </div>

      {/* Interactive Illustrated Shift-Preview Stage */}
      <ShiftStageHero
        previewRole={previewRole}
        soundOn={soundOn}
        onToggleSound={toggleSound}
      />

      {/* Mode Selector: En dag på OO (Dialog) vs Snabbkortlek */}
      <div className="mode-grid" role="radiogroup" aria-label="Välj hur du vill delta">
        <Tilt
          tiltEnable={canTilt}
          tiltMaxAngleX={4}
          tiltMaxAngleY={4}
          glareEnable={canTilt}
          glareMaxOpacity={0.09}
          glareBorderRadius="14px"
          transitionSpeed={700}
          className="tilt-card-wrap"
        >
          <button
            type="button"
            role="radio"
            aria-checked={gameMode === 'dialogue'}
            className={`mode-card ${gameMode === 'dialogue' ? 'is-selected' : ''}`}
            onClick={() => {
              playTap();
              setGameMode('dialogue');
            }}
          >
            <div className="mode-card-head">
              <span className="mode-icon">
                <MessageCircle size={18} aria-hidden="true" />
              </span>
              <span className="pill pill-past">~3 min · 4 vägval</span>
            </div>
            <div className="mode-card-title">En dag på OO · Dialog</div>
            <p className="mode-card-desc">
              Samtala med patienter, anhöriga, kollegor och ortopedjouren i situationer utan enkelt
              facit — varje val skyddar något men sätter annat under press.
            </p>
          </button>
        </Tilt>

        <Tilt
          tiltEnable={canTilt}
          tiltMaxAngleX={4}
          tiltMaxAngleY={4}
          glareEnable={canTilt}
          glareMaxOpacity={0.09}
          glareBorderRadius="14px"
          transitionSpeed={700}
          className="tilt-card-wrap"
        >
          <button
            type="button"
            role="radio"
            aria-checked={gameMode === 'deck'}
            className={`mode-card ${gameMode === 'deck' ? 'is-selected' : ''}`}
            onClick={() => {
              playTap();
              setGameMode('deck');
            }}
          >
            <div className="mode-card-head">
              <span className="mode-icon">
                <Layers size={18} aria-hidden="true" />
              </span>
              <span className="pill pill-neutral">~60 sek · {topics.length} kort</span>
            </div>
            <div className="mode-card-title">Snabbkortlek</div>
            <p className="mode-card-desc">
              Svep snabbt igenom alla {topics.length} ämneskort och välj din vinkel på 3 kliniska
              situationer — perfekt när du har ont om tid.
            </p>
          </button>
        </Tilt>
      </div>

      <h2 style={{ fontSize: '1.12rem', marginBottom: 10 }}>
        Välj din yrkesroll för att börja {gameMode === 'dialogue' ? 'dagens samtal' : 'Snabbkortleken'}
      </h2>

      <div className="role-list" role="list">
        {ROLES.map((item) => (
          <Tilt
            key={item.id}
            tiltEnable={canTilt}
            tiltMaxAngleX={3}
            tiltMaxAngleY={3.5}
            glareEnable={canTilt}
            glareMaxOpacity={0.08}
            glareBorderRadius="14px"
            transitionSpeed={700}
            className="tilt-card-wrap"
          >
            <button
              type="button"
              className="role-option"
              onMouseEnter={() => setPreviewRole(item.id)}
              onFocus={() => setPreviewRole(item.id)}
              onMouseLeave={() => setPreviewRole((cur) => (cur === item.id ? null : cur))}
              onBlur={() => setPreviewRole((cur) => (cur === item.id ? null : cur))}
              onClick={() => startWithRole(item.id)}
            >
              <span className="role-option-main">
                <span
                  className="role-icon-badge"
                  style={{
                    background: item.tint,
                    color: item.color,
                    border: `1px solid ${item.border}`,
                  }}
                >
                  <RoleGlyph id={item.id} />
                </span>
                <span>
                  <span className="role-option-title" style={{ display: 'block' }}>
                    {item.label}
                  </span>
                  <span className="role-option-desc" style={{ display: 'block' }}>
                    {item.summary}
                  </span>
                </span>
              </span>
              <ChevronRight size={20} className="role-arrow" aria-hidden="true" />
            </button>
          </Tilt>
        ))}
      </div>

      <div className="entry-meta-strip">
        <div className="entry-meta-items">
          <span className="entry-meta-item">
            <Clock size={15} aria-hidden="true" />
            {gameMode === 'dialogue' ? 'Ca 3 min · 4 korta samtal' : 'Ca 60–90 sek'}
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
