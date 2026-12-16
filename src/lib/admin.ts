import { DEFAULT_SYNC_CONFIG as config } from '../config';
import { ROLES } from '../data/roles';
import { DEFAULT_TOPICS } from '../data/topics';
import type { RoleId } from '../types';
import type { GroupTotals, Report } from './sync';

type Cell = { total: number; votes: number; mine: number };
export interface AdminReport extends Pick<Report, 'start' | 'end' | 'total' | 'angles' | 'dialogue'> {
  counts: GroupTotals;
  direct: number;
  topics: Record<string, { total: number; votes: number; roles: Record<RoleId, Cell> }>;
}
export type Scope = 'all' | 'mine' | 'team';
export function amount(cell: Cell, scope: Scope) {
  if (scope === 'mine') return cell.mine;
  return scope === 'team' ? cell.votes - cell.mine : cell.votes;
}

function count(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

// Fail closed if a protected, partial or outdated report arrives. Missing is never zero.
function complete(data: AdminReport) {
  return (
    data &&
    data.start &&
    data.end &&
    data.angles &&
    count(data.total) &&
    count(data.direct) &&
    data.direct <= data.total &&
    ROLES.every(({ id }) => count(data.counts?.[id])) &&
    ROLES.reduce((n, r) => n + data.counts[r.id], 0) === data.total &&
    DEFAULT_TOPICS.every(({ id }) => {
      const t = data.topics?.[id];
      return (
        t &&
        ROLES.every((r) => {
          const cell = t.roles?.[r.id];
          return (
            cell &&
            count(cell.total) &&
            count(cell.votes) &&
            count(cell.mine) &&
            cell.mine <= cell.votes &&
            cell.votes <= cell.total &&
            cell.total <= data.counts[r.id]
          );
        }) &&
        ROLES.reduce((n, r) => n + t.roles[r.id].votes, 0) === t.votes &&
        ROLES.reduce((n, r) => n + t.roles[r.id].total, 0) === t.total
      );
    })
  );
}
export async function fetchAdminReport(
  key: string,
  previous: boolean,
  signal: AbortSignal,
): Promise<AdminReport | null> {
  const res = await fetch(config.supabaseUrl + '/rest/v1/rpc/jc_admin_summary', {
    method: 'POST',
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal,
    headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ access_key: key, previous_term: previous }),
  });
  if (res.status === 403) return null;
  if (!res.ok) throw new Error('Report unavailable');
  const data = await res.json();
  if (!complete(data)) throw new Error('Incomplete report');
  return data;
}
