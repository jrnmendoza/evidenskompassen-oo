import { useLayoutEffect, useRef } from 'react';

// Move the reading cursor only on a deliberate step change, never on a sync update.
export function useStep<T extends HTMLElement = HTMLHeadingElement>(step: string | number = 0) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const target = ref.current;
    if (!target || !target.getClientRects().length) return;
    target.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);
  return ref;
}
