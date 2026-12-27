import { useEffect, useRef } from 'react';
import type { OwlView } from '../net/game.ts';
import { game } from '../net/connection.ts';

/** Runs fn every animation frame while mounted. */
export function useFrame(fn: () => void): void {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      ref.current();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
}
/** You, as drawn. */
export const me = (): OwlView | undefined => (game.latest.length ? game.view().owls.find((o) => o.slot === game.slot) : undefined);
