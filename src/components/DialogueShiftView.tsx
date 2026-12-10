import { useEffect, useMemo, useRef, useState } from 'react';
import Tilt from 'react-parallax-tilt';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  ExternalLink,
  Gauge,
  HeartPulse,
  Info,
  Leaf,
  MessageCircle,
  RefreshCw,
  Scale,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CANDIDATE_ARTICLES } from '../data/candidates';
import {
  buildWorkdayConsequences,
  CHARACTERS,
  clampBalance,
  INITIAL_WORKDAY_BALANCE,
  summarizeWorkdayStyle,
  WORKDAY_SCENES,
  type CharacterId,
  type DialogueLine,
  type DialogueState,
  type DialogueTurn1Choice,
  type DialogueTurn2Choice,
  type WorkdayBalance,
} from '../data/dialogueCampaign';
import { ROLE_MAP } from '../data/roles';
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

interface DialogueShiftViewProps {
  role: RoleId;
  topics: TopicCard[];
  soundOn: boolean;
  onToggleSound: () => void;
  onChangeRole: () => void;
  onSaveVotes: (
    role: RoleId,
    votes: Record<string, VoteChoice>,
    scenarios: Record<string, string>,
  ) => Promise<{ submission: GameSubmission; syncNote: string }>;
  onOpenInsights: () => void;
  onOpenCandidatesForTopic: (topicId: string) => void;
}

type ThreadItem =
  | { kind: 'character'; speaker: CharacterId; text: string; key: string }
  | { kind: 'player'; label: string; detail: string; key: string };

const BALANCE_META: Array<{
  key: keyof WorkdayBalance;
  label: string;
  color: string;
}> = [
  { key: 'patientCare', label: 'Patient i stunden', color: '#0F6B6E' },
  { key: 'flow', label: 'Flöde & akutlista', color: '#1F5693' },
  { key: 'teamWellbeing', label: 'Team & ork', color: '#A85D16' },
  { key: 'sustainability', label: 'Lärande & miljö', color: '#2E7D4F' },
];

function BalanceGlyph({ k }: { k: keyof WorkdayBalance }) {
  if (k === 'patientCare') return <Shield size={13} aria-hidden="true" />;
  if (k === 'flow') return <Gauge size={13} aria-hidden="true" />;
  if (k === 'teamWellbeing') return <HeartPulse size={13} aria-hidden="true" />;
  return <Leaf size={13} aria-hidden="true" />;
}

export function DialogueShiftView({
  role,
  topics,
  soundOn,
  onToggleSound,
  onChangeRole,
  onSaveVotes,
  onOpenInsights,
  onOpenCandidatesForTopic,
}: DialogueShiftViewProps) {
  const roleMeta = ROLE_MAP[role];
  const topAnchorRef = useRef<HTMLDivElement | null>(null);
  const [canTilt, setCanTilt] = useState(false);

  useEffect(() => {
    setCanTilt(supportsFineHover() && !prefersReducedMotion());
  }, []);

  const [sceneIndex, setSceneIndex] = useState(0);
  const [state, setState] = useState<DialogueState>({
    role,
    balance: { ...INITIAL_WORKDAY_BALANCE },
    flags: {},
    touchedTopics: [],
    topicTraces: {},
    topicSignal: {},
    scenarioSignal: {},
    sceneCandidates: {},
  });

  const [pickedTurn1, setPickedTurn1] = useState<DialogueTurn1Choice | null>(null);
  const [pickedTurn2, setPickedTurn2] = useState<DialogueTurn2Choice | null>(null);
  const [lastDeltas, setLastDeltas] = useState<Partial<WorkdayBalance> | null>(null);

  const MAX_TOKENS = 3;
  const [summaryVotes, setSummaryVotes] = useState<Record<string, 'my_role' | 'whole_team'>>({});
  const [showOtherTopics, setShowOtherTopics] = useState(false);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const candidateMap = useMemo(() => {
    const m = new Map<string, (typeof CANDIDATE_ARTICLES)[number]>();
    for (const c of CANDIDATE_ARTICLES) m.set(c.id, c);
    return m;
  }, []);

  const isFinished = sceneIndex >= WORKDAY_SCENES.length;
  const currentScene = WORKDAY_SCENES[sceneIndex];

  const applyDeltaAndTopics = (
    deltas: Partial<WorkdayBalance>,
    topicIds: string[],
    sceneTime: string,
    setFlags?: string[],
    scenarioVote?: { scenarioId: string; optionId: string },
    sceneCandidate?: { sceneId: string; candidateId?: string },
  ) => {
    setLastDeltas(deltas);
    setState((prev) => {
      const nextBalance: WorkdayBalance = {
        patientCare: clampBalance(prev.balance.patientCare + (deltas.patientCare ?? 0)),
        flow: clampBalance(prev.balance.flow + (deltas.flow ?? 0)),
        teamWellbeing: clampBalance(prev.balance.teamWellbeing + (deltas.teamWellbeing ?? 0)),
        sustainability: clampBalance(
          prev.balance.sustainability + (deltas.sustainability ?? 0),
        ),
      };

      const nextFlags = { ...prev.flags };
      for (const f of setFlags ?? []) nextFlags[f] = true;

      const nextTouched = [...prev.touchedTopics];
      const nextTraces = { ...prev.topicTraces };
      const nextSignal = { ...prev.topicSignal };

      topicIds.forEach((tid, idx) => {
        if (!nextTouched.includes(tid)) nextTouched.push(tid);
        const weight = idx === 0 ? 2 : 1;
        const existing = nextTraces[tid];
        const scenes = existing ? [...existing.scenes] : [];
        if (!scenes.includes(sceneTime)) scenes.push(sceneTime);
        const nextScore = (existing?.score ?? 0) + weight;
        nextTraces[tid] = { score: nextScore, scenes };
        // Pre-select directly extracted topics (score >= 2) as joint JC candidates,
        // while incidental once-mentioned topics (score === 1) default to "Kan vänta" unless promoted.
        nextSignal[tid] = nextScore >= 2 ? 'whole_team' : 'skip';
      });

      const nextScenarios = { ...prev.scenarioSignal };
      if (scenarioVote) {
        nextScenarios[scenarioVote.scenarioId] = scenarioVote.optionId;
      }

      const nextSceneCandidates = { ...prev.sceneCandidates };
      if (sceneCandidate) {
        nextSceneCandidates[sceneCandidate.sceneId] = sceneCandidate.candidateId;
      }

      return {
        ...prev,
        balance: nextBalance,
        flags: nextFlags,
        touchedTopics: nextTouched,
        topicTraces: nextTraces,
        topicSignal: nextSignal,
        scenarioSignal: nextScenarios,
        sceneCandidates: nextSceneCandidates,
      };
    });
  };

  const handlePickTurn1 = (choice: DialogueTurn1Choice) => {
    playChoose();
    setPickedTurn1(choice);
    applyDeltaAndTopics(choice.deltas, choice.topicIds, currentScene.time, choice.setFlags);
  };

  const handlePickTurn2 = (choice: DialogueTurn2Choice) => {
    playChoose();
    setPickedTurn2(choice);
    applyDeltaAndTopics(
      choice.deltas,
      choice.topicIds,
      currentScene.time,
      choice.setFlags,
      choice.scenarioVote,
      { sceneId: currentScene.id, candidateId: choice.candidateId },
    );
  };

  const handleNextScene = () => {
    playTurn();
    const nextIdx = sceneIndex + 1;
    setPickedTurn1(null);
    setPickedTurn2(null);
    setLastDeltas(null);
    if (nextIdx >= WORKDAY_SCENES.length) {
      // Start with 0 tokens placed (no pre-checked default bias)
      setSummaryVotes({});
      setShowOtherTopics(false);
    }
    setSceneIndex(nextIdx);
    topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleTokenToggle = (topicId: string, choice: 'my_role' | 'whole_team') => {
    setSummaryVotes((prev) => {
      const current = prev[topicId];
      // Clicking the active choice lifts the token
      if (current === choice) {
        playTap();
        const next = { ...prev };
        delete next[topicId];
        return next;
      }
      // Switching my_role <-> whole_team on an already-tokened topic keeps the same token
      if (current) {
        playTap();
        return { ...prev, [topicId]: choice };
      }
      // Adding a new token requires budget < MAX_TOKENS
      if (Object.keys(prev).length >= MAX_TOKENS) {
        return prev;
      }
      playChoose();
      return { ...prev, [topicId]: choice };
    });
  };

  const handleRemoveToken = (topicId: string) => {
    if (savedNote) return;
    playTap();
    setSummaryVotes((prev) => {
      const next = { ...prev };
      delete next[topicId];
      return next;
    });
  };

  const handleSubmitSummary = async () => {
    if (isSaving || savedNote) return;
    const tokenCount = Object.keys(summaryVotes).length;
    if (tokenCount === 0) return;

    // Every topic receives an explicit calibrated signal: 1-3 tokened topics + remaining 'skip'
    const fullVotes: Record<string, VoteChoice> = {};
    for (const topic of topics) {
      fullVotes[topic.id] = summaryVotes[topic.id] ?? 'skip';
    }

    setIsSaving(true);
    const res = await onSaveVotes(role, fullVotes, state.scenarioSignal);
    setIsSaving(false);
    setSavedNote(res.syncNote);
    playComplete();
    fireCompletionConfetti();
  };

  const handleRestart = () => {
    setSceneIndex(0);
    setState({
      role,
      balance: { ...INITIAL_WORKDAY_BALANCE },
      flags: {},
      touchedTopics: [],
      topicTraces: {},
      topicSignal: {},
      scenarioSignal: {},
      sceneCandidates: {},
    });
    setPickedTurn1(null);
    setPickedTurn2(null);
    setLastDeltas(null);
    setSummaryVotes({});
    setShowOtherTopics(false);
    setSavedNote(null);
  };

  // Neutral Workday Balance Bar (shows competing tensions, not "right/wrong" score)
  const balanceBar = (
    <div ref={topAnchorRef} className="rpg-hud">
      <div className="rpg-hud-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            className="role-chip"
            style={{
              background: roleMeta.tint,
              color: roleMeta.color,
              border: `1px solid ${roleMeta.border}`,
            }}
          >
            <span className="role-dot" style={{ background: roleMeta.color }} />
            {roleMeta.label}
          </span>
          <span className="pill pill-neutral tabular">
            <Clock size={12} aria-hidden="true" />
            {isFinished
              ? '16:15 · Dagen summerad'
              : `${currentScene.time} · Vägval ${currentScene.stepNumber} av ${WORKDAY_SCENES.length}`}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Stäng av ljud' : 'Slå på ljud'}
            title={soundOn ? 'Ljud på' : 'Ljud av'}
          >
            {soundOn ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onChangeRole}>
            Byt läge / roll
          </button>
        </div>
      </div>

      <div className="rpg-meters" aria-label="Balans mellan fyra konkurrerande värden">
        {BALANCE_META.map((m) => {
          const val = state.balance[m.key];
          const delta = lastDeltas?.[m.key];
          return (
            <div key={m.key} className="rpg-meter-item">
              <div className="rpg-meter-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <BalanceGlyph k={m.key} />
                  {m.label}
                </span>
                <span className="tabular" style={{ fontWeight: 700, color: m.color }}>
                  {delta !== undefined && delta !== 0 ? (
                    <span style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
                      {delta > 0 ? '↑' : '↓'}
                    </span>
                  ) : null}
                </span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    background: m.color,
                    transform: `scaleX(${val / 100})`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // Closing Summary View
  if (isFinished) {
    const styleSummary = summarizeWorkdayStyle(state.balance);
    const consequences = buildWorkdayConsequences(state);
    const encounteredTopics: TopicCard[] = [...state.touchedTopics]
      .sort((a, b) => (state.topicTraces[b]?.score ?? 0) - (state.topicTraces[a]?.score ?? 0))
      .map((id) => topics.find((t) => t.id === id))
      .filter((t): t is TopicCard => Boolean(t));

    const encounteredIds = new Set(encounteredTopics.map((t) => t.id));
    const otherTopics = topics.filter((t) => !encounteredIds.has(t.id));

    const placedIds = Object.keys(summaryVotes);
    const tokensUsed = placedIds.length;
    const tokensLeft = MAX_TOKENS - tokensUsed;
    const selectedRoleCount = placedIds.filter((id) => summaryVotes[id] === 'my_role').length;
    const selectedTeamCount = placedIds.filter((id) => summaryVotes[id] === 'whole_team').length;

    const renderTopicTokenRow = (topic: TopicCard, fromShift: boolean) => {
      const picked = summaryVotes[topic.id];
      const isCapped = !picked && tokensUsed >= MAX_TOKENS;
      const trace = state.topicTraces[topic.id];
      const score = trace?.score ?? 0;
      const sceneList = trace?.scenes.join(' · ') ?? '';
      const signalLabel = !fromShift
        ? 'Övrigt aktuellt OO-ämne (från APT / Omvårdnadsrådet)'
        : score >= 3
          ? `Stark träff i dina vägval (${sceneList})`
          : score >= 2
            ? `Fångat i dina vägval (${sceneList})`
            : `Berördes kort (${sceneList})`;

      return (
        <div
          key={topic.id}
          className={`epilogue-vote-row ${picked ? 'is-tokened' : ''} ${isCapped ? 'is-capped' : ''}`}
        >
          <div className="epilogue-vote-info">
            <div style={{ fontWeight: 700, fontSize: '0.93rem' }}>{topic.title}</div>
            <div className="epilogue-trace-meta">
              <span
                className={`epilogue-trace-dot ${
                  !fromShift
                    ? 'is-light'
                    : score >= 3
                      ? 'is-strong'
                      : score >= 2
                        ? 'is-medium'
                        : 'is-light'
                }`}
                aria-hidden="true"
              />
              {signalLabel}
            </div>
          </div>
          <div className="epilogue-vote-pills" role="group" aria-label={topic.title}>
            {(
              [
                ['my_role', `Särskilt för ${roleMeta.shortLabel}`],
                ['whole_team', 'Gemensamt i teamet'],
              ] as Array<['my_role' | 'whole_team', string]>
            ).map(([choiceKey, label]) => (
              <button
                key={choiceKey}
                type="button"
                disabled={Boolean(savedNote) || isCapped}
                className={`filter-pill ${picked === choiceKey ? 'is-active' : ''}`}
                onClick={() => handleTokenToggle(topic.id, choiceKey)}
              >
                {picked === choiceKey && (
                  <Check size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                )}
                {label}
              </button>
            ))}
          </div>
        </div>
      );
    };

    return (
      <section className="rpg-stage" aria-label="Summering av dagens avvägningar">
        {balanceBar}

        <motion.div
          className="summary-stack"
          initial={{ opacity: 0, transform: 'translateY(10px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
        >
          <div className="summary-hero">
            <span
              className="role-chip"
              style={{
                background: roleMeta.tint,
                color: roleMeta.color,
                border: `1px solid ${roleMeta.border}`,
              }}
            >
              <Scale size={14} aria-hidden="true" />
              Dagens avvägningar · {roleMeta.shortLabel}
            </span>
            <h2>{styleSummary.title}</h2>
            <p style={{ color: 'var(--ink-secondary)', maxWidth: '60ch' }}>
              {styleSummary.summary}
            </p>
          </div>

          <div className="panel">
            <h3 style={{ marginBottom: 12 }}>Vad dina val skyddade — och vad som sattes på prov</h3>
            <div className="chronicle-grid">
              {consequences.map((item) => {
                const cand = item.candidateId ? candidateMap.get(item.candidateId) : undefined;
                return (
                  <div key={item.title} className="chronicle-item">
                    <div style={{ fontWeight: 700, fontSize: '0.96rem', marginBottom: 4 }}>
                      {item.title}
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>{item.text}</p>
                    {cand && (
                      <a
                        href={cand.pubmedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="article-link"
                        style={{ marginTop: 8, fontSize: '0.82rem' }}
                      >
                        <BookOpen size={13} aria-hidden="true" />
                        {cand.authors.split(',')[0]} ({cand.year}) · PubMed
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel">
            <div className="token-header-row">
              <div>
                <h3 style={{ marginBottom: 4 }}>Lägg dina 3 JC-polletter för kommande termin</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                  Eftersom vi bara hinner <strong>2 Journal Club-träffar per termin</strong> får du
                  placera max <strong>3 polletter</strong> på de ämnen du helst vill prioritera —
                  antingen särskilt för din roll ({roleMeta.shortLabel}) eller gemensamt i hela
                  teamet.
                </p>
              </div>
              <span
                className={`pill tabular ${tokensUsed === MAX_TOKENS ? 'pill-past' : 'pill-pulse'}`}
                style={{ flexShrink: 0 }}
              >
                <Coins size={13} aria-hidden="true" />
                {tokensUsed} / {MAX_TOKENS} lagda
              </span>
            </div>

            {/* Visual 3-Token Budget Slots */}
            <div className="token-slots-bar" aria-label="Dina 3 polletter">
              {[0, 1, 2].map((slotIdx) => {
                const tid = placedIds[slotIdx];
                const t = tid ? topics.find((item) => item.id === tid) : undefined;
                const mode = tid ? summaryVotes[tid] : undefined;
                return (
                  <div
                    key={slotIdx}
                    className={`token-slot ${t ? 'is-filled' : ''}`}
                  >
                    <span className="token-slot-num tabular">{slotIdx + 1}</span>
                    {t ? (
                      <button
                        type="button"
                        className="token-slot-remove"
                        disabled={Boolean(savedNote)}
                        onClick={() => handleRemoveToken(t.id)}
                        title="Klicka för att lyfta bort polletten"
                      >
                        <span className="token-slot-title">{t.title}</span>
                        <span className="token-slot-tag">
                          {mode === 'my_role' ? roleMeta.shortLabel : 'Hela teamet'}
                          {!savedNote ? ' · Ta bort' : ''}
                        </span>
                      </button>
                    ) : (
                      <span className="token-slot-empty">Ledig pollett — välj ett ämne nedan</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="vote-legend vote-legend-2" aria-label="Förklaring av valen">
              <div className="vote-legend-item">
                <strong>Särskilt för {roleMeta.shortLabel}</strong>
                <span>Viktigt ur just din yrkesrolls perspektiv</span>
              </div>
              <div className="vote-legend-item">
                <strong>Gemensamt i teamet</strong>
                <span>Bör diskuteras ihop mellan Op-ssk, An-ssk &amp; USK på JC</span>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              {encounteredTopics.map((topic) => renderTopicTokenRow(topic, true))}
            </div>

            {otherTopics.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    playTap();
                    setShowOtherTopics((prev) => !prev);
                  }}
                >
                  {showOtherTopics ? (
                    <ChevronUp size={15} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={15} aria-hidden="true" />
                  )}
                  {showOtherTopics
                    ? 'Dölj övriga ämnen'
                    : `Visa även ${otherTopics.length} övriga OO-ämnen som inte dök upp i passet`}
                </button>

                {showOtherTopics && (
                  <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                    {otherTopics.map((topic) => renderTopicTokenRow(topic, false))}
                  </div>
                )}
              </div>
            )}

            <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: 14 }}>
              {tokensUsed === 0 ? (
                <span>Välj 1–3 ämnen ovan för att aktivera Spara.</span>
              ) : (
                <>
                  Lagt:{' '}
                  <strong style={{ color: 'var(--ink)' }}>
                    {tokensUsed} av {MAX_TOKENS} polletter
                  </strong>{' '}
                  ({selectedRoleCount} särskilt för {roleMeta.shortLabel} · {selectedTeamCount}{' '}
                  gemensamt i teamet)
                  {tokensLeft > 0 ? ` — du har ${tokensLeft} pollett${tokensLeft > 1 ? 'er' : ''} kvar om du vill.` : ' — redo att spara!'}
                </>
              )}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14, alignItems: 'center' }}>
              {!savedNote ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSubmitSummary}
                  disabled={isSaving || tokensUsed === 0}
                >
                  <BarChart3 size={17} aria-hidden="true" />
                  {isSaving
                    ? 'Sparar...'
                    : tokensUsed > 0
                      ? `Spara ${tokensUsed} ${tokensUsed === 1 ? 'pollett' : 'polletter'} till Insikter`
                      : 'Välj minst 1 pollett ovan'}
                </button>
              ) : (
                <>
                  <span className="pill pill-past">
                    <Check size={13} aria-hidden="true" />
                    Inskickat! ({savedNote})
                  </span>
                  <button type="button" className="btn btn-primary" onClick={onOpenInsights}>
                    <BarChart3 size={16} aria-hidden="true" />
                    Öppna Insikter
                  </button>
                </>
              )}

              <button type="button" className="btn btn-secondary" onClick={handleRestart}>
                <RefreshCw size={15} aria-hidden="true" />
                Prova andra vägval
              </button>
            </div>
          </div>
        </motion.div>
      </section>
    );
  }

  // Build live conversation thread
  const openingLines: DialogueLine[] = currentScene.getOpeningLines(state);
  const thread: ThreadItem[] = openingLines.map((line, i) => ({
    kind: 'character',
    speaker: line.speaker,
    text: line.text,
    key: `${currentScene.id}-open-${i}`,
  }));

  if (pickedTurn1) {
    thread.push({
      kind: 'player',
      label: pickedTurn1.label,
      detail: pickedTurn1.spokenReply,
      key: `${currentScene.id}-p1`,
    });
    pickedTurn1.characterReactions.forEach((line, i) => {
      thread.push({
        kind: 'character',
        speaker: line.speaker,
        text: line.text,
        key: `${currentScene.id}-react-${i}`,
      });
    });
  }

  if (pickedTurn2) {
    thread.push({
      kind: 'player',
      label: pickedTurn2.label,
      detail: pickedTurn2.spokenReply,
      key: `${currentScene.id}-p2`,
    });
    thread.push({
      kind: 'character',
      speaker: pickedTurn2.closingReply.speaker,
      text: pickedTurn2.closingReply.text,
      key: `${currentScene.id}-close`,
    });
  }

  const turn1Choices = currentScene.getTurn1Choices(state);
  const turn2Choices = pickedTurn1 ? pickedTurn1.followUpChoices() : [];
  const nextScene = WORKDAY_SCENES[sceneIndex + 1];
  const matchedCandidate = pickedTurn2?.candidateId
    ? candidateMap.get(pickedTurn2.candidateId)
    : undefined;

  return (
    <section className="rpg-stage" aria-label={`${currentScene.time}: ${currentScene.title}`}>
      {balanceBar}

      <motion.article
        key={currentScene.id}
        className="rpg-scene-card"
        initial={{ opacity: 0, transform: 'translateY(8px)' }}
        animate={{ opacity: 1, transform: 'translateY(0px)' }}
        transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
      >
        <Tilt
          tiltEnable={canTilt}
          tiltMaxAngleX={2.5}
          tiltMaxAngleY={3}
          glareEnable={canTilt}
          glareMaxOpacity={0.08}
          transitionSpeed={900}
        >
          <div className="rpg-scene-plate">
            <img src={currentScene.image} alt={currentScene.imageAlt} />
            <div className="rpg-scene-plate-meta">
              <span className="pill" style={{ background: 'rgba(18, 35, 43, 0.85)', color: '#F6F5F1' }}>
                {currentScene.time} · {currentScene.location}
              </span>
            </div>
          </div>
        </Tilt>

        <div className="rpg-scene-body">
          <h2>{currentScene.title}</h2>
          <p className="dialogue-context">{currentScene.getContext(state)}</p>

          {currentScene.contextNote && (
            <div className="scene-info-note" role="note">
              <Info
                size={16}
                style={{ flexShrink: 0, marginTop: 2, color: 'var(--role-op)' }}
                aria-hidden="true"
              />
              <div>
                <strong>{currentScene.contextNote.title}</strong>
                <p>{currentScene.contextNote.text}</p>
              </div>
            </div>
          )}

          {/* Interactive Character Conversation Thread */}
          <div className="dialogue-thread" aria-live="polite">
            {thread.map((item) => {
              if (item.kind === 'player') {
                return (
                  <motion.div
                    key={item.key}
                    className="dialogue-row is-player"
                    initial={{ opacity: 0, transform: 'translateY(6px)' }}
                    animate={{ opacity: 1, transform: 'translateY(0px)' }}
                    transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  >
                    <div
                      className="dialogue-bubble is-player"
                      style={{
                        background: roleMeta.tint,
                        borderColor: roleMeta.border,
                      }}
                    >
                      <div className="dialogue-speaker" style={{ color: roleMeta.color }}>
                        Ditt val · {roleMeta.label}
                      </div>
                      <p className="dialogue-choice-title">{item.label}</p>
                      <p className="dialogue-choice-detail">{item.detail}</p>
                    </div>
                  </motion.div>
                );
              }

              const char = CHARACTERS[item.speaker];
              return (
                <motion.div
                  key={item.key}
                  className="dialogue-row is-character"
                  initial={{ opacity: 0, transform: 'translateY(6px)' }}
                  animate={{ opacity: 1, transform: 'translateY(0px)' }}
                  transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                >
                  <img src={char.avatar} alt={char.name} className="dialogue-avatar" />
                  <div
                    className="dialogue-bubble is-character"
                    style={{ background: char.bubbleBg }}
                  >
                    <div className="dialogue-speaker">
                      <strong style={{ color: char.accentColor }}>{char.name}</strong>
                      <span className="dialogue-role-meta">{char.roleTitle}</span>
                    </div>
                    <p className="dialogue-text">”{item.text}”</p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Turn 1 Unbiased Choices — All Identically Styled, Zero Leading Clues */}
          {!pickedTurn1 && (
            <div className="dialogue-prompt-area">
              <div className="dialogue-prompt-label">
                Det finns inget givet facit — hur väljer du att prioritera i läget?
              </div>
              <div className="rpg-choices" role="group" aria-label="Välj hur du prioriterar i situationen">
                {turn1Choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    className="rpg-choice-btn"
                    onClick={() => handlePickTurn1(choice)}
                  >
                    <span className="rpg-choice-label">{choice.label}</span>
                    <span className="rpg-choice-detail">{choice.spokenReply}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Turn 2 Reactive Follow-up Dilemma */}
          {pickedTurn1 && !pickedTurn2 && (
            <motion.div
              className="dialogue-prompt-area"
              initial={{ opacity: 0, transform: 'translateY(8px)' }}
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            >
              <div className="dialogue-prompt-label">Hur väljer du att agera i nästa steg?</div>
              <div className="rpg-choices" role="group" aria-label="Välj nästa åtgärd">
                {turn2Choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    className="rpg-choice-btn"
                    onClick={() => handlePickTurn2(choice)}
                  >
                    <span className="rpg-choice-label">{choice.label}</span>
                    <span className="rpg-choice-detail">{choice.spokenReply}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Neutral Tradeoff Reflection + PubMed Evidence */}
          {pickedTurn2 && (
            <motion.div
              className="rpg-outcome-box"
              style={{ marginTop: 18 }}
              initial={{ opacity: 0, transform: 'translateY(8px)' }}
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            >
              <span className="pill pill-neutral" style={{ marginBottom: 8 }}>
                <Scale size={12} aria-hidden="true" />
                Avvägningen i rummet
              </span>
              <h3>{pickedTurn2.takeawayHeading}</h3>

              <div className="tradeoff-pair">
                <div className="tradeoff-cell">
                  <div className="tradeoff-label" style={{ color: 'var(--role-op)' }}>
                    Vad ditt val skyddade
                  </div>
                  <p>{pickedTurn2.protectedNote}</p>
                </div>
                <div className="tradeoff-cell">
                  <div className="tradeoff-label" style={{ color: 'var(--role-usk)' }}>
                    Vad som sattes under press
                  </div>
                  <p>{pickedTurn2.tradeoffNote}</p>
                </div>
              </div>

              {pickedTurn2.evidenceNote && (
                <div className="rpg-evidence-strip">
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                    {matchedCandidate ? (
                      <BookOpen
                        size={16}
                        style={{ flexShrink: 0, marginTop: 2, color: 'var(--role-op)' }}
                        aria-hidden="true"
                      />
                    ) : (
                      <Scale
                        size={16}
                        style={{ flexShrink: 0, marginTop: 2, color: 'var(--ink-secondary)' }}
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--ink)' }}>
                        {matchedCandidate
                          ? 'Relaterad forskning att diskutera'
                          : 'Klinisk reflektion · inget enkelt forskningsfacit'}
                      </div>
                      <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                        {pickedTurn2.evidenceNote}
                      </p>
                      {matchedCandidate ? (
                        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 6 }}>
                          <a
                            href={matchedCandidate.pubmedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="article-link"
                            style={{ fontSize: '0.82rem' }}
                          >
                            {matchedCandidate.authors.split(',')[0]} ({matchedCandidate.year}) · PubMed{' '}
                            <ExternalLink size={12} aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            className="inline-link-btn"
                            onClick={() => onOpenCandidatesForTopic(matchedCandidate.topicId)}
                          >
                            Fler kandidater i ämnet
                          </button>
                        </div>
                      ) : pickedTurn2.evidenceTopicId ? (
                        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 6 }}>
                          <button
                            type="button"
                            className="inline-link-btn"
                            onClick={() => onOpenCandidatesForTopic(pickedTurn2.evidenceTopicId!)}
                          >
                            Se artiklar i närliggande ämne
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              )}

              <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-primary" onClick={handleNextScene}>
                  <MessageCircle size={15} aria-hidden="true" />
                  {nextScene
                    ? `Nästa vägval · ${nextScene.time}`
                    : 'Summera dagen & se dina ämnen'}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </motion.article>
    </section>
  );
}
