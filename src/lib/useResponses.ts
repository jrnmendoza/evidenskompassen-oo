import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SYNC_CONFIG as config } from '../config';
import { REVIEW } from '../review';
import type { GameSubmission } from '../types';
import { pendingBallots, markPending, saveLocalSubmission } from './storage';
import { fetchReport, type Report, pushSubmissionRemote } from './sync';

export type Ballot = Pick<GameSubmission, 'role' | 'votes' | 'scenarios' | 'dialogue'>;
export type Receipt = {
  submission: GameSubmission;
  synced: boolean;
  stored: boolean;
};

function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // Also support phones previewing the app over a non-secure LAN connection.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(
    bytes,
    (b, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + b.toString(16).padStart(2, '0'),
  ).join('');
}

export function useResponses(loadReport = true) {
  const [unconfirmed, setUnconfirmed] = useState(() => pendingBallots().length);
  const [report, setReport] = useState<Report | null>(null);
  const [refreshing, setRefreshing] = useState(true);
  const [error, setError] = useState(false);
  const lastRequest = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++lastRequest.current;
    setRefreshing(true);
    const result = REVIEW ? null : await fetchReport(config);
    if (request !== lastRequest.current) return;
    setReport(result);
    setError(!result);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (loadReport && !lastRequest.current) void refresh();
  }, [loadReport, refresh]);

  const submit = async ({ role, votes, scenarios, dialogue }: Ballot, retryId?: string): Promise<Receipt> => {
    const submission: GameSubmission = {
      id: retryId ?? newId(),
      role,
      votes,
      scenarios,
      dialogue,
      createdAt: new Date().toISOString(),
      source: 'local',
    };
    if (REVIEW) return { submission, synced: true, stored: false };
    const result = await pushSubmissionRemote(submission, config);
    const synced = config.provider !== 'local' && result.ok;
    const stored = !synced && saveLocalSubmission(submission).some((s) => s.id === submission.id);
    if (stored) {
      markPending(submission, true);
      setUnconfirmed(pendingBallots().length);
    }
    if (synced) {
      if (retryId) {
        markPending(submission, false);
        setUnconfirmed(pendingBallots().length);
      }
      if (loadReport) void refresh();
    }
    return { submission, synced, stored };
  };
  return { report, unconfirmed, refreshing, error, refresh, submit };
}
