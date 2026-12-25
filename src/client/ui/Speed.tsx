import { useEffect, useState } from 'react';
import type { Stage3 } from '../render3d/stage3.ts';
import { pace } from '../pace.ts';
import { app } from '../store.ts';

/** The last few seconds, for the number that moves. */
const RECENT = 240;
/** A gap this long is a tab in the background, not a slow frame. */
const AWAY = 1000;

/**
 * How fast it is running, for anybody asked "how fast is it running?".
 * Counts a whole round as well, because nobody reads numbers during one.
 */
export function Speed() {
  const [now, show] = useState<{ fps: number; low: number; eased: boolean } | null>(null);
  const [round, sum] = useState<{ fps: number; low: number } | null>(null);
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let told = 0;
    let playing = false;
    const recent: number[] = [];
    let whole: number[] = [];
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const gap = t - last;
      last = t;
      if (gap <= 0 || gap > AWAY) return;
      recent.push(gap);
      if (recent.length > RECENT) recent.shift();
      const on = app.get().room?.phase === 'playing';
      if (on && !playing) whole = [];
      if (on) whole.push(gap);
      if (!on && playing) sum(pace(whole));
      playing = on;
      if (t - told < 500) return;
      told = t;
      const p = pace(recent);
      const stage = (window as unknown as { afterHours?: { stage?: Partial<Stage3> } }).afterHours?.stage;
      show(p && { ...p, eased: (stage?.stats?.relief ?? 0) > 0 });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  if (!now) return null;
  return (
    <p className="speed" aria-hidden="true">
      <strong>{now.fps} fps</strong> slowest 1%: {now.low}
      {now.eased ? <em>Picture eased to keep up</em> : null}
      {round ? <span>Last round: {round.fps} fps, slowest 1%: {round.low}</span> : null}
    </p>
  );
}
