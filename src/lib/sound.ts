import confetti from 'canvas-confetti';

const SOUND_KEY = 'oo_jc_sound_enabled_v1';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function isSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? '1' : '0');
  } catch {
    // noop
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function supportsFineHover(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function playTone(
  freq: number,
  durationSec: number,
  volume: number,
  delaySec = 0,
  type: OscillatorType = 'sine',
): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/** Soft tactile wooden tick for preview switches and UI toggles */
export function playTap(): void {
  playTone(520, 0.065, 0.028, 0, 'triangle');
}

/** Gentle two-note confirmation when picking a dialogue choice or swiping */
export function playChoose(): void {
  playTone(440, 0.09, 0.03, 0, 'sine');
  playTone(587.33, 0.11, 0.026, 0.045, 'sine');
}

/** Warm rising transition cue when moving to the next shift stop */
export function playTurn(): void {
  playTone(392, 0.12, 0.028, 0, 'sine');
  playTone(523.25, 0.15, 0.028, 0.07, 'sine');
}

/** Calm Scandinavian major triad chime when saving results to Insikter */
export function playComplete(): void {
  playTone(523.25, 0.18, 0.032, 0, 'sine');
  playTone(659.25, 0.2, 0.03, 0.08, 'sine');
  playTone(783.99, 0.28, 0.028, 0.16, 'sine');
}

/** Restrained Nordic-palette confetti burst on submission (respects reduced motion) */
export function fireCompletionConfetti(): void {
  if (prefersReducedMotion()) return;
  try {
    confetti({
      particleCount: 40,
      spread: 62,
      startVelocity: 26,
      gravity: 0.95,
      ticks: 160,
      scalar: 0.9,
      origin: { y: 0.68 },
      colors: ['#0F6B6E', '#1F5693', '#A85D16', '#2E7D4F', '#E8CDA9'],
      disableForReducedMotion: true,
    });
  } catch {
    // Ignore canvas errors in headless/restricted environments
  }
}
