import {
  Baby,
  Bed,
  Brain,
  ChatsCircle,
  Compass,
  Drop,
  GraduationCap,
  MoonStars,
  PersonArmsSpread,
  Pill,
  Pulse,
  Recycle,
  ShieldCheck,
  ShieldPlus,
  ThermometerCold,
  UsersThree,
} from '@phosphor-icons/react';
import type { PillarId, TopicCard } from '../types';

export interface PillarVisualTheme {
  accent: string;
  bgStart: string;
  bgEnd: string;
  border: string;
}

export const PILLAR_THEMES: Record<PillarId, PillarVisualTheme> = {
  clinical_safety: {
    accent: '#0F6B6E',
    bgStart: '#E2F2F2',
    bgEnd: '#F2F9F9',
    border: '#B6DCDE',
  },
  vulnerable_patients: {
    accent: '#A85D16',
    bgStart: '#FAECD9',
    bgEnd: '#FDF7EE',
    border: '#E8CDA9',
  },
  team_culture: {
    accent: '#1F5693',
    bgStart: '#E3EEF9',
    bgEnd: '#F3F8FD',
    border: '#BBD3EE',
  },
  green_or: {
    accent: '#2E7D4F',
    bgStart: '#E1F3E8',
    bgEnd: '#F2FAF5',
    border: '#B6DFC6',
  },
  ergonomics_recovery: {
    accent: '#3B4C73',
    bgStart: '#E7EBF5',
    bgEnd: '#F4F6FA',
    border: '#C5CEE3',
  },
  learning_growth: {
    accent: '#6E3F6B',
    bgStart: '#F3E7F2',
    bgEnd: '#FAF4F9',
    border: '#DEC2DC',
  },
};

export function TopicIcon({
  topicId,
  size = 28,
  color,
}: {
  topicId: string;
  size?: number;
  color?: string;
}) {
  const props = { size, weight: 'duotone' as const, color, 'aria-hidden': true as const };

  switch (topicId) {
    case 'fasting-thirst-prep':
      return <Drop {...props} />;
    case 'positioning-safety':
      return <Bed {...props} />;
    case 'amputation-gabapentin':
      return <Pill {...props} />;
    case 'perioperative-hypothermia':
      return <ThermometerCold {...props} />;
    case 'catheter-bladder-safety':
      return <Pulse {...props} />;
    case 'safe-surgery-handover':
      return <ShieldCheck {...props} />;
    case 'pediatric-ortho':
      return <Baby {...props} />;
    case 'infection-implants':
      return <ShieldPlus {...props} />;
    case 'workflow-roles':
      return <UsersThree {...props} />;
    case 'psych-safety':
      return <ChatsCircle {...props} />;
    case 'green-or-materials':
      return <Recycle {...props} />;
    case 'ergonomics-radiation':
      return <PersonArmsSpread {...props} />;
    case 'supervision-rotation':
      return <GraduationCap {...props} />;
    case 'recovery-oncall':
      return <MoonStars {...props} />;
    case 'geriatric-delirium':
      return <Brain {...props} />;
    default:
      return <Compass {...props} />;
  }
}

/** Subtle Nordic geometric SVG background motif tailored to each clinical pillar */
function PillarPattern({ pillar, color }: { pillar: PillarId; color: string }) {
  if (pillar === 'clinical_safety') {
    return (
      <svg className="duel-art-pattern" viewBox="0 0 200 100" fill="none" aria-hidden="true">
        <circle cx="165" cy="50" r="46" stroke={color} strokeWidth="1.2" strokeOpacity="0.22" />
        <circle cx="165" cy="50" r="30" stroke={color} strokeWidth="1.2" strokeOpacity="0.28" />
        <circle cx="165" cy="50" r="14" stroke={color} strokeWidth="1.2" strokeOpacity="0.34" />
        <path d="M96 52 H122 L130 34 L140 68 L148 52 H178" stroke={color} strokeWidth="1.4" strokeOpacity="0.24" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (pillar === 'vulnerable_patients') {
    return (
      <svg className="duel-art-pattern" viewBox="0 0 200 100" fill="none" aria-hidden="true">
        <path d="M90 88 C120 40, 155 40, 196 72" stroke={color} strokeWidth="1.4" strokeOpacity="0.25" />
        <path d="M104 96 C134 52, 166 52, 200 84" stroke={color} strokeWidth="1.2" strokeOpacity="0.2" />
        <circle cx="158" cy="34" r="18" stroke={color} strokeWidth="1.2" strokeOpacity="0.24" />
      </svg>
    );
  }
  if (pillar === 'team_culture') {
    return (
      <svg className="duel-art-pattern" viewBox="0 0 200 100" fill="none" aria-hidden="true">
        <circle cx="142" cy="54" r="24" stroke={color} strokeWidth="1.3" strokeOpacity="0.22" />
        <circle cx="168" cy="44" r="24" stroke={color} strokeWidth="1.3" strokeOpacity="0.26" />
        <circle cx="158" cy="68" r="20" stroke={color} strokeWidth="1.2" strokeOpacity="0.2" />
      </svg>
    );
  }
  if (pillar === 'green_or') {
    return (
      <svg className="duel-art-pattern" viewBox="0 0 200 100" fill="none" aria-hidden="true">
        <path d="M128 84 C132 42, 160 22, 192 22 C190 54, 168 80, 128 84 Z" stroke={color} strokeWidth="1.3" strokeOpacity="0.26" />
        <path d="M128 84 C150 62, 170 44, 192 22" stroke={color} strokeWidth="1.2" strokeOpacity="0.2" />
      </svg>
    );
  }
  if (pillar === 'ergonomics_recovery') {
    return (
      <svg className="duel-art-pattern" viewBox="0 0 200 100" fill="none" aria-hidden="true">
        <path d="M104 72 Q148 24 196 58" stroke={color} strokeWidth="1.4" strokeOpacity="0.24" />
        <path d="M114 86 Q156 42 198 72" stroke={color} strokeWidth="1.2" strokeOpacity="0.18" />
        <circle cx="164" cy="30" r="11" stroke={color} strokeWidth="1.3" strokeOpacity="0.26" />
      </svg>
    );
  }
  return (
    <svg className="duel-art-pattern" viewBox="0 0 200 100" fill="none" aria-hidden="true">
      <rect x="122" y="58" width="18" height="28" rx="4" stroke={color} strokeWidth="1.2" strokeOpacity="0.22" />
      <rect x="146" y="42" width="18" height="44" rx="4" stroke={color} strokeWidth="1.2" strokeOpacity="0.26" />
      <rect x="170" y="24" width="18" height="62" rx="4" stroke={color} strokeWidth="1.2" strokeOpacity="0.3" />
    </svg>
  );
}

export function TopicCardArtHeader({
  topic,
  originLabel,
  originClass,
  pillarLabel,
}: {
  topic: TopicCard;
  originLabel: string;
  originClass: string;
  pillarLabel: string;
}) {
  const theme = PILLAR_THEMES[topic.pillar] ?? PILLAR_THEMES.clinical_safety;

  return (
    <div
      className="duel-card-art"
      style={{
        background: `linear-gradient(135deg, ${theme.bgStart} 0%, ${theme.bgEnd} 100%)`,
        borderBottomColor: theme.border,
      }}
    >
      <PillarPattern pillar={topic.pillar} color={theme.accent} />

      <div
        className="duel-emblem-badge"
        style={{
          borderColor: theme.border,
          color: theme.accent,
        }}
      >
        <TopicIcon topicId={topic.id} size={30} color={theme.accent} />
      </div>

      <div className="duel-art-tags">
        <span className={`pill ${originClass}`}>{originLabel}</span>
        <span className="duel-art-pillar" style={{ color: theme.accent }}>
          {pillarLabel}
        </span>
      </div>
    </div>
  );
}
