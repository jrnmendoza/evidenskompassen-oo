import { normalizeRows } from './sync';
import { DEFAULT_SYNC_CONFIG } from '../config';
import type { GameSubmission, SyncConfig, TopicCard } from '../types';

const SUBMISSIONS_KEY = 'oo_jc_submissions_v1';
const CUSTOM_TOPICS_KEY = 'oo_jc_custom_topics_v1';
const SYNC_CONFIG_KEY = 'oo_jc_sync_config_v1';

export function loadLocalSubmissions(): GameSubmission[] {
  try {
    const raw = localStorage.getItem(SUBMISSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? normalizeRows(parsed, 'local') : [];
  } catch {
    return [];
  }
}

export function saveLocalSubmission(submission: GameSubmission): GameSubmission[] {
  const existing = loadLocalSubmissions();
  const next = [submission, ...existing.filter((item) => item.id !== submission.id)];
  try {
    localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return existing;
  }
}

export function clearLocalSubmissions(): void {
  try {
    localStorage.removeItem(SUBMISSIONS_KEY);
  } catch {
    // noop
  }
}

export function loadCustomTopics(): TopicCard[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TOPICS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomTopics(topics: TopicCard[]): void {
  try {
    localStorage.setItem(CUSTOM_TOPICS_KEY, JSON.stringify(topics));
  } catch {
    // noop
  }
}

export function loadSyncConfig(): SyncConfig {
  try {
    // Allow optional URL hash/query config for QR sharing (only non-secret endpoint URL)
    const params = new URLSearchParams(window.location.search);
    const sheetsParam = params.get('sheets');
    if (sheetsParam && sheetsParam.startsWith('https://script.google.com/')) {
      return {
        ...DEFAULT_SYNC_CONFIG,
        provider: 'sheets',
        sheetsEndpoint: sheetsParam,
      };
    }

    const raw = localStorage.getItem(SYNC_CONFIG_KEY);
    if (!raw) return DEFAULT_SYNC_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SyncConfig>;
    return {
      ...DEFAULT_SYNC_CONFIG,
      ...parsed,
      supabaseUrl: parsed.supabaseUrl || DEFAULT_SYNC_CONFIG.supabaseUrl,
      supabaseAnonKey: parsed.supabaseAnonKey || DEFAULT_SYNC_CONFIG.supabaseAnonKey,
      supabaseTable: parsed.supabaseTable || DEFAULT_SYNC_CONFIG.supabaseTable,
    };
  } catch {
    return DEFAULT_SYNC_CONFIG;
  }
}

export function saveSyncConfig(config: SyncConfig): void {
  try {
    localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // noop
  }
}
