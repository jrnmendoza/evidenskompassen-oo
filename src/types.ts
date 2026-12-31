export type RoleId = 'op_ssk' | 'an_ssk' | 'usk';

export type VoteChoice = 'selected' | 'my_role' | 'whole_team' | 'skip';

export type TopicOrigin = 'omvardnadsrad' | 'both_forums' | 'apt_unit' | 'past_jc' | 'frontier';

export type PillarId =
  | 'team_culture'
  | 'vulnerable_patients'
  | 'ergonomics_recovery'
  | 'green_or'
  | 'clinical_safety'
  | 'learning_growth';

export interface RoleMeta {
  id: RoleId;
  label: string;
  shortLabel: string;
  color: string;
  tint: string;
  border: string;
}

export interface TopicCard {
  id: string;
  title: string;
  subtitle: string;
  /** Neutral background shown before voting. The same text for every role. */
  whyNow: string;
  pillar: PillarId;
  origin: TopicOrigin;
  /** Public journal article IDs that already touch this topic */
  relatedArticleIds: string[];
  /** Keywords used by the local client-side minutes scanner */
  keywords: string[];
  /** Optional flag for user-added local custom cards */
  isCustom?: boolean;
}

export interface PastArticle {
  id: string;
  title: string;
  authors: string;
  journal: string;
  year: number;
  discussedLabel: string;
  url: string;
  pillar: PillarId;
  topicIds: string[];
  swedishTakeaway: string;
  primaryRoles: RoleId[];
}

export interface CandidateArticle {
  id: string;
  pmid: string;
  title: string;
  authors: string;
  journal: string;
  year: number;
  doi?: string;
  pubmedUrl: string;
  focus?: string;
  studyType: string;
  isSwedish?: boolean;
  topicId: string;
  primaryRoles: RoleId[];
  swedishSummary: string;
  discussionPrompt: string;
}

export interface GameSubmission {
  id: string;
  role: RoleId;
  votes: Record<string, VoteChoice>;
  scenarios: Record<string, string>;
  dialogue?: string[];
  createdAt: string;
  source?: 'local' | 'remote' | 'sample';
}

export type SyncProvider = 'local' | 'sheets' | 'supabase';

export interface SyncConfig {
  provider: SyncProvider;
  sheetsEndpoint: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseTable: string;
}

export type AppTab = 'play' | 'insights' | 'archive' | 'admin';
