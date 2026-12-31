import { useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ROLE_MAP } from '../data/roles';
import { playComplete } from '../lib/sound';
import { completeVotes, MAX_TOKENS, type Selection } from '../lib/voting';
import type { Receipt } from '../lib/useResponses';
import type { RoundProps } from './PlayView';
import '../styles/round.css';
import '../styles/play-stage.css';

export function useRound({ role, submit }: RoundProps, dialogue?: string[]) {
  const [picks, setPicks] = useState<Selection>({});
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<Receipt>();
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const save = async (scenarios: Record<string, string>) => {
    const count = Object.keys(picks).length;
    if (savingRef.current || count < 1 || count > MAX_TOKENS) return;
    savingRef.current = true;
    setSaving(true);
    const result = await submit({ role, votes: completeVotes(picks), scenarios, dialogue });
    setReceipt(result);
    setSaving(false);
    if (result.synced || result.stored) {
      playComplete();
    }
  };
  return { picks, setPicks, answers, setAnswers, receipt, saving, save };
}

export function RoundBar({
  role,
  onExit,
  exitLabel = 'Byt läge',
  label,
  disabled,
}: Pick<RoundProps, 'role' | 'onExit' | 'exitLabel'> & {
  label: string;
  disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <div className="row round-bar">
      <button className="text-button" disabled={disabled} onClick={() => dialog.current?.showModal()}>
        <ArrowLeft size={17} aria-hidden />
        <span>{exitLabel}</span>
      </button>
      <span className="role-label" data-role={role}>
        {ROLE_MAP[role].shortLabel} · {label}
      </span>
      <dialog ref={dialog} aria-labelledby="leave-title">
        <h2 id="leave-title">Avsluta rundan?</h2>
        <p>Dina val i den här rundan försvinner om du {exitLabel.toLowerCase().replace('byt', 'byter')}.</p>
        <div className="actions">
          <button className="btn primary" onClick={() => dialog.current?.close()}>
            Fortsätt rundan
          </button>
          <button className="btn" onClick={onExit}>
            Avsluta
          </button>
        </div>
      </dialog>
    </div>
  );
}
