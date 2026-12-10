import { useCallback, useEffect, useMemo, useState } from 'react';
import Tilt from 'react-parallax-tilt';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Info,
  ListChecks,
  RotateCcw,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PILLAR_LABELS, ROLE_MAP } from '../data/roles';
import {
  playChoose,
  playTap,
  playTurn,
  prefersReducedMotion,
  supportsFineHover,
} from '../lib/sound';
import type { RoleId, TopicCard, VoteChoice } from '../types';
import { PILLAR_THEMES, TopicCardArtHeader, TopicIcon } from './TopicGraphic';

interface TopicDuelProps {
  role: RoleId;
  topics: TopicCard[];
  soundOn: boolean;
  onToggleSound: () => void;
  onComplete: (votes: Record<string, VoteChoice>) => void;
  onChangeRole: () => void;
}

const ORIGIN_BADGE: Record<TopicCard['origin'], { label: string; cls: string }> = {
  omvardnadsrad: { label: 'Omvårdnadsrådet', cls: 'pill-council' },
  both_forums: { label: 'APT & Omv.råd', cls: 'pill-council' },
  apt_unit: { label: 'APT / enheten', cls: 'pill-pulse' },
  past_jc: { label: 'Tidigare JC', cls: 'pill-past' },
  frontier: { label: 'Framtidsämne', cls: 'pill-neutral' },
};

const MAX_TOKENS = 3;

function shuffleTopics(items: TopicCard[]): TopicCard[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function TopicDuel({
  role,
  topics,
  soundOn,
  onToggleSound,
  onComplete,
  onChangeRole,
}: TopicDuelProps) {
  const roleMeta = ROLE_MAP[role];
  const [canTilt, setCanTilt] = useState(false);

  // Shuffle topics once per session so all 15 topics get unbiased randomized matchups
  const shuffled = useMemo(() => shuffleTopics(topics), [topics]);

  // First 7 rounds pair items [0..13]; if there is a 15th item (odd count), Round 8 pairs it against Round 1's winner
  const basePairCount = Math.floor(shuffled.length / 2);
  const hasOddExtra = shuffled.length % 2 === 1;
  const totalRounds = basePairCount + (hasOddExtra ? 1 : 0);

  const [roundIdx, setRoundIdx] = useState(0);
  // Winner topic ID for each completed round
  const [roundWinners, setRoundWinners] = useState<string[]>([]);
  const [pickedInRound, setPickedInRound] = useState<string | null>(null);

  // Phase B: place 1-3 JC tokens among the duel winners
  const [tokenPicks, setTokenPicks] = useState<Record<string, 'my_role' | 'whole_team'>>({});

  useEffect(() => {
    setCanTilt(supportsFineHover() && !prefersReducedMotion());
  }, []);

  const isDuelDone = roundIdx >= totalRounds;

  const currentPair: [TopicCard, TopicCard] | null = useMemo(() => {
    if (isDuelDone) return null;
    if (roundIdx < basePairCount) {
      const a = shuffled[roundIdx * 2];
      const b = shuffled[roundIdx * 2 + 1];
      return a && b ? [a, b] : null;
    }
    // Final odd-topic round: pair the remaining topic with Round 1's winner so every topic gets tested
    const extraTopic = shuffled[shuffled.length - 1];
    const challengerId = roundWinners[0];
    const challenger = topics.find((t) => t.id === challengerId) ?? shuffled[0];
    return extraTopic && challenger ? [extraTopic, challenger] : null;
  }, [isDuelDone, roundIdx, basePairCount, shuffled, roundWinners, topics]);

  const handlePickWinner = useCallback(
    (winnerId: string) => {
      if (pickedInRound || isDuelDone) return;
      playChoose();
      setPickedInRound(winnerId);

      const delay = prefersReducedMotion() ? 60 : 170;
      window.setTimeout(() => {
        setRoundWinners((prev) => [...prev, winnerId]);
        setRoundIdx((prev) => prev + 1);
        setPickedInRound(null);
      }, delay);
    },
    [pickedInRound, isDuelDone],
  );

  const handleUndoDuel = () => {
    if (roundIdx === 0 || pickedInRound) return;
    playTap();
    setRoundWinners((prev) => prev.slice(0, -1));
    setRoundIdx((prev) => prev - 1);
  };

  // Keyboard shortcuts (ArrowLeft / ArrowRight) during pairwise duels
  useEffect(() => {
    if (isDuelDone || !currentPair) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePickWinner(currentPair[0].id);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handlePickWinner(currentPair[1].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDuelDone, currentPair, handlePickWinner]);

  // Unique winning topics from the duel (ordered by win count desc, preserving discovery order)
  const finalistTopics: TopicCard[] = useMemo(() => {
    if (!isDuelDone) return [];
    const winCounts = new Map<string, number>();
    for (const id of roundWinners) {
      winCounts.set(id, (winCounts.get(id) ?? 0) + 1);
    }
    const uniqueIds = Array.from(winCounts.keys());
    uniqueIds.sort((a, b) => (winCounts.get(b) ?? 0) - (winCounts.get(a) ?? 0));
    return uniqueIds
      .map((id) => topics.find((t) => t.id === id))
      .filter((t): t is TopicCard => Boolean(t));
  }, [isDuelDone, roundWinners, topics]);

  const handleTokenToggle = (topicId: string, choice: 'my_role' | 'whole_team') => {
    setTokenPicks((prev) => {
      const current = prev[topicId];
      if (current === choice) {
        playTap();
        const next = { ...prev };
        delete next[topicId];
        return next;
      }
      if (current) {
        playTap();
        return { ...prev, [topicId]: choice };
      }
      if (Object.keys(prev).length >= MAX_TOKENS) {
        return prev;
      }
      playChoose();
      return { ...prev, [topicId]: choice };
    });
  };

  const handleRemoveToken = (topicId: string) => {
    playTap();
    setTokenPicks((prev) => {
      const next = { ...prev };
      delete next[topicId];
      return next;
    });
  };

  const handleFinishDuel = () => {
    const placedCount = Object.keys(tokenPicks).length;
    if (placedCount === 0) return;
    playTurn();
    const fullVotes: Record<string, VoteChoice> = {};
    for (const topic of topics) {
      fullVotes[topic.id] = tokenPicks[topic.id] ?? 'skip';
    }
    onComplete(fullVotes);
  };

  const progress = isDuelDone ? 1 : (roundIdx + 1) / totalRounds;

  // Phase B: Final 3-Token Allocation among the Duel Winners
  if (isDuelDone) {
    const placedIds = Object.keys(tokenPicks);
    const tokensUsed = placedIds.length;
    const tokensLeft = MAX_TOKENS - tokensUsed;

    return (
      <section className="play-stage" aria-label="Välj dina 3 viktigaste ämnen bland dina duellvinnare">
        <div className="session-bar">
          <span
            className="role-chip"
            style={{
              background: roleMeta.tint,
              color: roleMeta.color,
              border: `1px solid ${roleMeta.border}`,
            }}
          >
            <span className="role-dot" style={{ background: roleMeta.color }} />
            {roleMeta.shortLabel} · Slutval
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onToggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'Stäng av ljud' : 'Slå på ljud'}
            >
              {soundOn ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onChangeRole}>
              Byt läge / roll
            </button>
          </div>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ transform: 'scaleX(1)', background: roleMeta.color }}
          />
        </div>

        <motion.div
          className="panel"
          initial={{ opacity: 0, transform: 'translateY(8px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        >
          <div className="token-header-row">
            <div>
              <h2 style={{ fontSize: '1.35rem', marginBottom: 4 }}>
                Dina {finalistTopics.length} duellvinnare — välj dina 3 toppval
              </h2>
              <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                Du har vaskat fram dina starkaste ämnen bland alla {topics.length}. Välj upp till{' '}
                <strong>3 finalister</strong> till terminens Journal Club och ange om de främst rör
                din roll eller hela teamet.
              </p>
            </div>
            <span
              className={`pill tabular ${tokensUsed === MAX_TOKENS ? 'pill-past' : 'pill-pulse'}`}
              style={{ flexShrink: 0 }}
            >
              <ListChecks size={13} aria-hidden="true" />
              {tokensUsed} / {MAX_TOKENS} valda
            </span>
          </div>

          <div className="token-slots-bar" aria-label="Dina 3 val">
            {[0, 1, 2].map((slotIdx) => {
              const tid = placedIds[slotIdx];
              const t = tid ? topics.find((item) => item.id === tid) : undefined;
              const mode = tid ? tokenPicks[tid] : undefined;
              return (
                <div key={slotIdx} className={`token-slot ${t ? 'is-filled' : ''}`}>
                  <span className="token-slot-num tabular">{slotIdx + 1}</span>
                  {t ? (
                    <button
                      type="button"
                      className="token-slot-remove"
                      onClick={() => handleRemoveToken(t.id)}
                      title="Klicka för att ta bort valet"
                    >
                      <span className="token-slot-title">{t.title}</span>
                      <span className="token-slot-tag">
                        {mode === 'my_role' ? roleMeta.shortLabel : 'Hela teamet'} · Ta bort
                      </span>
                    </button>
                  ) : (
                    <span className="token-slot-empty">Val {slotIdx + 1} — välj nedan</span>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            {finalistTopics.map((topic) => {
              const picked = tokenPicks[topic.id];
              const isCapped = !picked && tokensUsed >= MAX_TOKENS;
              const originBadge = ORIGIN_BADGE[topic.origin];
              const theme = PILLAR_THEMES[topic.pillar] ?? PILLAR_THEMES.clinical_safety;
              return (
                <div
                  key={topic.id}
                  className={`epilogue-vote-row ${picked ? 'is-tokened' : ''} ${isCapped ? 'is-capped' : ''}`}
                >
                  <div className="finalist-row-lead">
                    <span
                      className="finalist-emblem"
                      style={{
                        background: theme.bgStart,
                        borderColor: theme.border,
                      }}
                    >
                      <TopicIcon topicId={topic.id} size={22} color={theme.accent} />
                    </span>
                    <div className="epilogue-vote-info">
                      <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{topic.title}</div>
                      <div className="epilogue-trace-meta">
                        <span className={`pill ${originBadge.cls}`} style={{ fontSize: '0.7rem', padding: '2px 7px' }}>
                          {originBadge.label}
                        </span>
                        <span>{PILLAR_LABELS[topic.pillar]}</span>
                      </div>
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
                        disabled={isCapped}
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
            })}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginTop: 18,
            }}
          >
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleUndoDuel}>
              <RotateCcw size={15} aria-hidden="true" />
              Tillbaka till sista duellen
            </button>

            <button
              type="button"
              className="btn btn-primary"
              disabled={tokensUsed === 0}
              onClick={handleFinishDuel}
            >
              {tokensUsed === 0
                ? 'Välj minst 1 ämne ovan'
                : tokensLeft > 0
                  ? `Gå vidare med ${tokensUsed} val`
                  : 'Gå vidare till 3 kliniska vinklar'}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      </section>
    );
  }

  if (!currentPair) return null;
  const [topicA, topicB] = currentPair;

  const renderDuelCard = (topic: TopicCard, side: 'A' | 'B') => {
    const originBadge = ORIGIN_BADGE[topic.origin];
    const isChosen = pickedInRound === topic.id;
    const isOtherChosen = Boolean(pickedInRound && pickedInRound !== topic.id);

    return (
      <Tilt
        key={`${roundIdx}-${topic.id}`}
        tiltEnable={canTilt}
        tiltMaxAngleX={4}
        tiltMaxAngleY={4.5}
        glareEnable={canTilt}
        glareMaxOpacity={0.1}
        glareBorderRadius="16px"
        transitionSpeed={700}
        className="tilt-card-wrap"
      >
        <button
          type="button"
          className={`duel-card ${isChosen ? 'is-chosen' : ''} ${isOtherChosen ? 'is-dimmed' : ''}`}
          disabled={Boolean(pickedInRound)}
          onClick={() => handlePickWinner(topic.id)}
        >
          <TopicCardArtHeader
            topic={topic}
            originLabel={originBadge.label}
            originClass={originBadge.cls}
            pillarLabel={PILLAR_LABELS[topic.pillar]}
          />

          <div className="duel-card-inner">
            <div className="duel-card-body">
              <h3>{topic.title}</h3>
              <p className="duel-card-subtitle">{topic.subtitle}</p>
            </div>

            <div className="duel-card-why">
              <Info size={14} aria-hidden="true" />
              <span>{topic.whyNow}</span>
            </div>

            <div className="duel-card-footer">
              <span className="duel-card-status">
                {topic.relatedArticleIds.length > 0 ? (
                  <>
                    <BookOpen size={13} aria-hidden="true" />
                    Tidigare berört ({topic.relatedArticleIds.length})
                  </>
                ) : (
                  'Obeskriven lucka i JC'
                )}
              </span>
              <span className="duel-pick-cta" style={{ color: roleMeta.color }}>
                {isChosen ? (
                  <>
                    <Check size={14} aria-hidden="true" />
                    Vald
                  </>
                ) : (
                  <>
                    Välj ({side === 'A' ? '←' : '→'})
                    <ArrowRight size={14} className="duel-pick-arrow" aria-hidden="true" />
                  </>
                )}
              </span>
            </div>
          </div>
        </button>
      </Tilt>
    );
  };

  return (
    <section className="play-stage" aria-label="Snabbduellen mellan två ämnen">
      <div className="session-bar">
        <span
          className="role-chip"
          style={{
            background: roleMeta.tint,
            color: roleMeta.color,
            border: `1px solid ${roleMeta.border}`,
          }}
        >
          <span className="role-dot" style={{ background: roleMeta.color }} />
          {roleMeta.shortLabel} · Snabbduellen
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span
            className="tabular"
            style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--ink-secondary)' }}
          >
            Duell {roundIdx + 1} av {totalRounds}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Stäng av ljud' : 'Slå på ljud'}
          >
            {soundOn ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onChangeRole}>
            Byt läge
          </button>
        </div>
      </div>

      <div className="progress-track">
        <div
          className="progress-fill"
          style={{
            transform: `scaleX(${progress})`,
            background: roleMeta.color,
          }}
        />
      </div>

      <div className="duel-rounds-strip" aria-label={`Duell ${roundIdx + 1} av ${totalRounds}`}>
        {Array.from({ length: totalRounds }, (_, i) => {
          const isDone = i < roundIdx;
          const isCurrent = i === roundIdx;
          return (
            <span
              key={i}
              className={`duel-round-dot tabular ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}`}
              style={
                isDone || isCurrent
                  ? {
                      borderColor: roleMeta.color,
                      background: isDone ? roleMeta.color : roleMeta.tint,
                      color: isDone ? '#F6F5F1' : roleMeta.color,
                    }
                  : undefined
              }
            >
              {isDone ? <Check size={11} aria-hidden="true" /> : i + 1}
            </span>
          );
        })}
      </div>

      <div className="duel-prompt-box">
        <h2>Om vi bara hinner ETT på nästa Journal Club — vilket väljer du?</h2>
        <p>
          Alla {topics.length} ämnen möts i {totalRounds} snabba dueller. Efteråt väljer du dina 3
          viktigaste vinnare till nästa Journal Club.
        </p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`duel-round-${roundIdx}`}
          className="duel-arena"
          initial={{ opacity: 0, transform: 'translateY(8px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          exit={{ opacity: 0, transform: 'translateY(-6px)' }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        >
          {renderDuelCard(topicA, 'A')}

          <div className="duel-vs-divider" aria-hidden="true">
            <span className="duel-vs-badge">
              <Swords size={14} />
              eller
            </span>
          </div>

          {renderDuelCard(topicB, 'B')}
        </motion.div>
      </AnimatePresence>

      <div className="deck-helper-row" style={{ marginTop: 14 }}>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={handleUndoDuel}
          disabled={roundIdx === 0 || Boolean(pickedInRound)}
        >
          <RotateCcw size={15} aria-hidden="true" />
          Ångra föregående duell
        </button>
        <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          Tips: du kan även använda piltangenterna ← och →
        </span>
      </div>
    </section>
  );
}
