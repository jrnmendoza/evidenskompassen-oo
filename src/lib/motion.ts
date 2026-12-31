import { useLayoutEffect, useRef } from 'react';
import { prefersReducedMotion } from './sound';

export const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

// A moving element passes over others. It must not catch a tap meant for what is underneath.
export function animate(el: HTMLElement, frames: Keyframe[], duration: number) {
  if (prefersReducedMotion()) return;
  el.style.pointerEvents = 'none';
  const land = () => el.style.removeProperty('pointer-events');
  el.animate(frames, { duration, easing: EASE }).finished.then(land, land);
}

// The dialogue box changes height between lines. Glide from the old position so nobody jumps.
export function useGlide<T extends HTMLElement>(step: string) {
  const ref = useRef<T>(null);
  const bottom = useRef<number>(undefined);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el?.getClientRects().length) return;
    const now = el.offsetTop + el.offsetHeight;
    const shift = (bottom.current ?? now) - now;
    bottom.current = now;
    if (Math.abs(shift) > 2)
      animate(el, [{ transform: 'translateY(' + shift + 'px)' }, { transform: 'none' }], 320);
  }, [step]);
  return ref;
}
