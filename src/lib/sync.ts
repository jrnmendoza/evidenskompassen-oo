import type { GameSubmission, SyncConfig } from '../types';

export interface SyncStatusResult {
  ok: boolean;
  message: string;
}

export async function pushSubmissionRemote(
  submission: GameSubmission,
  config: SyncConfig,
): Promise<SyncStatusResult> {
  if (config.provider === 'local') {
    return { ok: true, message: 'Sparat lokalt i webbläsaren.' };
  }

  const payload = {
    id: submission.id,
    role: submission.role,
    votes: submission.votes,
    scenarios: submission.scenarios,
    dialogue: submission.dialogue,
    created_at: submission.createdAt,
  };

  try {
    if (config.provider === 'sheets') {
      if (!config.sheetsEndpoint) {
        return { ok: false, message: 'Google Sheets Web App-URL saknas.' };
      }
      const res = await fetch(config.sheetsEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        return { ok: false, message: `Sheets svarade med status ${res.status}.` };
      }
      return { ok: true, message: 'Synkat till Google Sheets.' };
    }

    if (config.provider === 'supabase') {
      if (!config.supabaseUrl || !config.supabaseAnonKey) {
        return { ok: false, message: 'Supabase URL eller Anon Key saknas.' };
      }
      const endpoint = `${config.supabaseUrl.replace(/\/$/, '')}/rest/v1/${config.supabaseTable || 'jc_responses'}`;
      const res = await fetch(endpoint, {
        signal: AbortSignal.timeout?.(10000),
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${config.supabaseAnonKey}`,
          Prefer: 'return=minimal',
          'x-client-info': Object.keys(submission.scenarios).some(id => id.startsWith('angle-'))
            ? 'evidenskompassen/3' : 'evidenskompassen/2',
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        return { ok: false, message: `Supabase svarade med status ${res.status}.` };
      }
      return { ok: true, message: 'Synkat till Supabase.' };
    }
  } catch {
    return {
      ok: false,
      message: 'Kunde inte bekräfta att svaret nådde servern.',
    };
  }

  return { ok: true, message: 'Sparat lokalt.' };
}

export type GroupTotals = Record<GameSubmission['role'], number>;
export interface Report {
  start: string;
  end: string;
  total: number;
  counts: GroupTotals | null;
  hasLegacy: boolean;
  dialogue?: Record<string, { chosen: number; total: number }>;
  topics: Record<
    string,
    {
      total: number;
      votes: number;
      roles: Record<GameSubmission['role'], { total: number; votes: number; mine: number | null }> | null;
    }
  >;
  angles: Record<string, Record<string, number>>;
}
export async function fetchReport(config: SyncConfig): Promise<Report | null> {
  if (config.provider !== 'supabase') return null;
  try {
    const res = await fetch(config.supabaseUrl + '/rest/v1/rpc/jc_summary', {
      cache: 'no-store',
      signal: AbortSignal.timeout?.(10000),
      headers: { apikey: config.supabaseAnonKey, Authorization: 'Bearer ' + config.supabaseAnonKey },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Number.isSafeInteger(data?.total) || !data.topics || !data.angles || !data.start || !data.end)
      return null;
    return data;
  } catch {
    return null;
  }
}

export function normalizeRows(rows: unknown[], source: 'remote' | 'local' = 'remote'): GameSubmission[] {
  const validRoles = new Set(['op_ssk', 'an_ssk', 'usk']);
  const results: GameSubmission[] = [];

  for (const raw of rows) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const role = String(item.role ?? '');
    if (!validRoles.has(role) || !item.id || item.source === 'sample') continue;

    let votes = item.votes;
    if (typeof votes === 'string') {
      try {
        votes = JSON.parse(votes);
      } catch {
        votes = {};
      }
    }

    let scenarios = item.scenarios;
    if (typeof scenarios === 'string') {
      try {
        scenarios = JSON.parse(scenarios);
      } catch {
        scenarios = {};
      }
    }

    results.push({
      id: String(item.id),
      dialogue: Array.isArray(item.dialogue) ? item.dialogue : undefined,
      role: role as GameSubmission['role'],
      votes:
        votes && typeof votes === 'object' && !Array.isArray(votes) ? (votes as GameSubmission['votes']) : {},
      scenarios:
        scenarios && typeof scenarios === 'object' && !Array.isArray(scenarios)
          ? (scenarios as GameSubmission['scenarios'])
          : {},
      createdAt: String(item.created_at ?? item.createdAt ?? new Date().toISOString()),
      source,
    });
  }

  return results;
}

export function mergeSubmissions(local: GameSubmission[], remote: GameSubmission[]): GameSubmission[] {
  const map = new Map<string, GameSubmission>();
  for (const r of remote) map.set(r.id, r);
  for (const l of local) {
    if (!map.has(l.id)) map.set(l.id, l);
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}
