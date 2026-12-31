import { useEffect, useRef } from 'react';

const WARN = 3 * 60_000;
const RESET = WARN + 60_000;

/** The clock starts only after a role is chosen. No activity history leaves this component. */
export default function IdleGuard({ onReset }: { onReset: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const resume = useRef(() => {});
  useEffect(() => {
    const dialog = box.current!;
    let last = Date.now();
    let timer: number;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      onReset();
    };
    // Recheck the wall clock on wake. Hidden tabs and sleeping screens can delay timers.
    const check = () => {
      if (finished) return;
      window.clearTimeout(timer);
      const idle = Date.now() - last;
      if (idle >= RESET) return finish();
      if (idle >= WARN && !dialog.open) dialog.showModal();
      timer = window.setTimeout(check, (dialog.open ? RESET : WARN) - idle);
    };
    resume.current = () => {
      if (Date.now() - last >= RESET) return finish();
      last = Date.now();
      dialog.close();
      check();
    };
    const activity = (event: Event) => {
      if (finished || dialog.open || document.hidden) return;
      const now = Date.now();
      if (now - last >= WARN) {
        event.preventDefault();
        event.stopImmediatePropagation();
        check();
        return;
      }
      last = now;
    };
    const events = ['pointerdown', 'pointerup', 'keydown', 'wheel', 'input', 'click', 'touchmove'];
    for (const type of events) document.addEventListener(type, activity, true);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    check();
    return () => {
      finished = true;
      window.clearTimeout(timer);
      for (const type of events) document.removeEventListener(type, activity, true);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', check);
    };
  }, [onReset]);

  return (
    <dialog
      className="game-idle"
      ref={box}
      aria-labelledby="idle-title"
      aria-describedby="idle-note"
      onCancel={(event) => {
        event.preventDefault();
        resume.current();
      }}
    >
      <h2 id="idle-title">Är du kvar?</h2>
      <p id="idle-note">Om du inte fortsätter går vi snart tillbaka till starten. Inga nya svar skickas.</p>
      <button onClick={() => resume.current()}>Fortsätt där jag var</button>
      <button onClick={onReset}>Gå till starten</button>
    </dialog>
  );
}
