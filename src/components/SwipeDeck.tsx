import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Info,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { PILLAR_LABELS, ROLE_MAP } from '../data/roles';
import { playChoose } from '../lib/sound';
import type { RoleId, TopicCard, VoteChoice } from '../types';

interface SwipeDeckProps {
  role: RoleId;
  topics: TopicCard[];
  currentIndex: number;
  onVote: (topicId: string, choice: VoteChoice) => void;
  onUndo: () => void;
  canUndo: boolean;
  onChangeRole: () => void;
}

const SWIPE_X_THRESHOLD = 88;
const SWIPE_Y_THRESHOLD = 76;
const VELOCITY_THRESHOLD = 0.42;

export function SwipeDeck({
  role,
  topics,
  currentIndex,
  onVote,
  onUndo,
  canUndo,
  onChangeRole,
}: SwipeDeckProps) {
  const roleMeta = ROLE_MAP[role];
  const activeTopic = topics[currentIndex];
  const nextTopic = topics[currentIndex + 1];

  const cardRef = useRef<HTMLDivElement | null>(null);
  const stampRightRef = useRef<HTMLDivElement | null>(null);
  const stampLeftRef = useRef<HTMLDivElement | null>(null);
  const stampUpRef = useRef<HTMLDivElement | null>(null);

  const dragState = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    startTime: number;
    dx: number;
    dy: number;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    dx: 0,
    dy: 0,
  });

  const [isFlyingOut, setIsFlyingOut] = useState(false);

  const resetCardStyles = useCallback(() => {
    const el = cardRef.current;
    if (el) {
      el.style.transition = '';
      el.style.transform = '';
      el.style.opacity = '';
    }
    if (stampRightRef.current) stampRightRef.current.style.opacity = '0';
    if (stampLeftRef.current) stampLeftRef.current.style.opacity = '0';
    if (stampUpRef.current) stampUpRef.current.style.opacity = '0';
  }, []);

  useEffect(() => {
    resetCardStyles();
    setIsFlyingOut(false);
  }, [currentIndex, resetCardStyles]);

  const commitChoice = useCallback(
    (choice: VoteChoice) => {
      if (!activeTopic || isFlyingOut) return;
      playChoose();
      setIsFlyingOut(true);

      const el = cardRef.current;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (el && !reduced) {
        if (choice === 'my_role' && stampRightRef.current) {
          stampRightRef.current.style.opacity = '1';
        } else if (choice === 'skip' && stampLeftRef.current) {
          stampLeftRef.current.style.opacity = '1';
        } else if (choice === 'whole_team' && stampUpRef.current) {
          stampUpRef.current.style.opacity = '1';
        }

        el.style.transition =
          'transform 210ms cubic-bezier(0.23, 1, 0.32, 1), opacity 190ms ease-out';

        if (choice === 'my_role') {
          el.style.transform = 'translate3d(118%, -14px, 0) rotate(12deg)';
        } else if (choice === 'skip') {
          el.style.transform = 'translate3d(-118%, -14px, 0) rotate(-12deg)';
        } else {
          el.style.transform = 'translate3d(0, -108%, 0) scale(0.95)';
        }
        el.style.opacity = '0';

        window.setTimeout(() => {
          onVote(activeTopic.id, choice);
        }, 185);
      } else {
        onVote(activeTopic.id, choice);
      }
    },
    [activeTopic, isFlyingOut, onVote],
  );

  // Instant keyboard shortcuts (no decorative delay on keyboard triggers)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        commitChoice('my_role');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        commitChoice('whole_team');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        commitChoice('skip');
      } else if ((e.key === 'Backspace' || e.key.toLowerCase() === 'z') && canUndo) {
        e.preventDefault();
        onUndo();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commitChoice, canUndo, onUndo]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isFlyingOut) return;
    if (dragState.current.pointerId !== null) return; // Multi-touch guard
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    dragState.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      dx: 0,
      dy: 0,
    };

    e.currentTarget.setPointerCapture(e.pointerId);
    if (cardRef.current) {
      cardRef.current.style.transition = 'none';
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current.pointerId !== e.pointerId || isFlyingOut) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    dragState.current.dx = dx;
    dragState.current.dy = dy;

    // Gentle damping when pulling downward (not a valid vote direction)
    const dampedDy = dy > 0 ? dy * 0.28 : dy;
    const rotate = Math.max(-14, Math.min(14, dx * 0.048));

    if (cardRef.current) {
      cardRef.current.style.transform = `translate3d(${dx}px, ${dampedDy}px, 0) rotate(${rotate}deg)`;
    }

    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const upDominant = dy < -24 && absY > absX * 0.95;

    if (stampRightRef.current) {
      stampRightRef.current.style.opacity =
        !upDominant && dx > 14 ? String(Math.min(1, (dx - 14) / 72)) : '0';
    }
    if (stampLeftRef.current) {
      stampLeftRef.current.style.opacity =
        !upDominant && dx < -14 ? String(Math.min(1, (-dx - 14) / 72)) : '0';
    }
    if (stampUpRef.current) {
      stampUpRef.current.style.opacity = upDominant
        ? String(Math.min(1, (-dy - 24) / 64))
        : '0';
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current.pointerId !== e.pointerId) return;
    const { dx, dy, startTime } = dragState.current;
    dragState.current.pointerId = null;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Already released
    }

    const elapsed = Math.max(performance.now() - startTime, 16);
    const vx = dx / elapsed;
    const vy = dy / elapsed;

    const upDominant = dy < -28 && Math.abs(dy) > Math.abs(dx) * 0.9;

    if (upDominant && (dy <= -SWIPE_Y_THRESHOLD || vy <= -VELOCITY_THRESHOLD)) {
      commitChoice('whole_team');
      return;
    }
    if (dx >= SWIPE_X_THRESHOLD || (vx >= VELOCITY_THRESHOLD && dx > 28)) {
      commitChoice('my_role');
      return;
    }
    if (dx <= -SWIPE_X_THRESHOLD || (vx <= -VELOCITY_THRESHOLD && dx < -28)) {
      commitChoice('skip');
      return;
    }

    // Snap back cleanly
    if (cardRef.current) {
      cardRef.current.style.transition =
        'transform 240ms cubic-bezier(0.23, 1, 0.32, 1)';
      cardRef.current.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
    }
    if (stampRightRef.current) stampRightRef.current.style.opacity = '0';
    if (stampLeftRef.current) stampLeftRef.current.style.opacity = '0';
    if (stampUpRef.current) stampUpRef.current.style.opacity = '0';
  };

  if (!activeTopic) return null;

  const originBadge =
    activeTopic.origin === 'omvardnadsrad'
      ? { label: 'Omvårdnadsråd / SBAR', cls: 'pill-council' }
      : activeTopic.origin === 'both_forums'
        ? { label: 'Omvårdnadsråd + APT', cls: 'pill-both' }
        : activeTopic.origin === 'apt_unit'
          ? { label: 'APT & Arbetsmiljö', cls: 'pill-pulse' }
          : activeTopic.origin === 'past_jc'
            ? { label: 'Tidigare i JC', cls: 'pill-past' }
            : { label: 'Nytt framtidsspår', cls: 'pill-frontier' };

  const progress = Math.min(1, currentIndex / topics.length);

  return (
    <section className="play-stage" aria-label="Ämneskortlek">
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
          {roleMeta.label}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="tabular" style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
            Kort {currentIndex + 1} av {topics.length}
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onChangeRole}>
            Byt roll
          </button>
        </div>
      </div>

      <div className="progress-track" role="progressbar" aria-valuenow={currentIndex + 1} aria-valuemax={topics.length}>
        <div
          className="progress-fill"
          style={{
            transform: `scaleX(${Math.max(0.06, progress)})`,
            background: roleMeta.color,
          }}
        />
      </div>

      <div className="deck-arena">
        {nextTopic && (
          <div className="deck-card-back" aria-hidden="true">
            <div className="deck-card-top">
              <span className="pill pill-neutral">{PILLAR_LABELS[nextTopic.pillar]}</span>
            </div>
            <div className="deck-card-body" style={{ marginTop: 18 }}>
              <h2>{nextTopic.title}</h2>
            </div>
          </div>
        )}

        <div
          ref={cardRef}
          className="deck-card-active"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <div ref={stampRightRef} className="swipe-stamp swipe-stamp-right" aria-hidden="true">
            Särskilt för {roleMeta.shortLabel}
          </div>
          <div ref={stampLeftRef} className="swipe-stamp swipe-stamp-left" aria-hidden="true">
            Kan vänta
          </div>
          <div ref={stampUpRef} className="swipe-stamp swipe-stamp-up" aria-hidden="true">
            Gemensamt i teamet
          </div>

          <div>
            <div className="deck-card-top">
              <span className={`pill ${originBadge.cls}`}>{originBadge.label}</span>
              <span className="deck-card-pillar">{PILLAR_LABELS[activeTopic.pillar]}</span>
            </div>

            <div className="deck-card-body" style={{ marginTop: 18 }}>
              <h2>{activeTopic.title}</h2>
              <p className="deck-card-subtitle">{activeTopic.subtitle}</p>
            </div>
          </div>

          <div>
            <div className="deck-card-why">
              <Info size={16} aria-hidden="true" />
              <span>{activeTopic.whyNow}</span>
            </div>

            <div className="deck-card-footer" style={{ marginTop: 14 }}>
              <span>Svep kortet eller välj knapp nedan</span>
              {activeTopic.relatedArticleIds.length > 0 && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--role-op)', fontWeight: 600 }}>
                  <BookOpen size={14} aria-hidden="true" />
                  {activeTopic.relatedArticleIds.length} tidig. artikel
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="vote-dock" role="group" aria-label="Bedöm ämnets relevans">
        <button
          type="button"
          className="vote-btn vote-btn-skip"
          onClick={() => commitChoice('skip')}
          disabled={isFlyingOut}
        >
          <X size={20} aria-hidden="true" />
          <span>Kan vänta</span>
          <span className="vote-btn-hint">Ej prio nu · Vänster</span>
        </button>

        <button
          type="button"
          className="vote-btn vote-btn-team"
          onClick={() => commitChoice('whole_team')}
          disabled={isFlyingOut}
        >
          <Users size={20} aria-hidden="true" />
          <span>Gemensamt</span>
          <span className="vote-btn-hint">Hela teamet · Upp</span>
        </button>

        <button
          type="button"
          className="vote-btn vote-btn-role"
          onClick={() => commitChoice('my_role')}
          disabled={isFlyingOut}
        >
          <ArrowRight size={20} aria-hidden="true" />
          <span>För {roleMeta.shortLabel}</span>
          <span className="vote-btn-hint">Min roll · Höger</span>
        </button>
      </div>

      <div className="deck-helper-row">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onUndo}
          disabled={!canUndo || isFlyingOut}
        >
          <RotateCcw size={15} aria-hidden="true" />
          Ångra föregående
        </button>

        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <ArrowLeft size={13} aria-hidden="true" />
          <ArrowUp size={13} aria-hidden="true" />
          <ArrowRight size={13} aria-hidden="true" />
          <span>Tangentbord fungerar också</span>
        </span>
      </div>
    </section>
  );
}
