import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import type { Phase } from '../shared/protocol.ts';
import { buzz, sfx, unlock } from './audio.ts';
import { bindKeyboard, clearInput, readInput } from './input.ts';
import { boot, game } from './net/connection.ts';
import { type Scene, Stage, type StageSource } from './render/stage.ts';
import { app, isCalm } from './store.ts';
import { App } from './ui/App.tsx';
import { hudBanner } from './ui/Hud.tsx';

function source(): StageSource {
  const { room, tv, you } = app.get();
  const scene: Scene = !room ? 'title' : room.phase === 'lobby' ? 'lobby' : tv ? 'tv' : 'arena';
  return { scene, calm: isCalm(), room, you, world: () => game.view() };
}

function City() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const stage = new Stage(ref.current!, source, (dt) => game.update(dt));
    game.onEvents = (events) => {
      stage.onEvents(events, source());
      const me = game.slot;
      for (const e of events) {
        if (e.k === 'grab') {
          if (e.v > 1) sfx.pie();
          else if (e.p === me || app.get().tv) sfx.grab(game.latest.find((r) => r[0] === e.p)?.[9] ?? 0);
        } else if (e.k === 'bump') {
          sfx.bump();
          if (e.p === me || e.by === me) buzz(35);
          if (e.p === me && e.lost) sfx.lose();
        } else if (e.k === 'taxi') {
          sfx.bump();
          if (e.p === me) {
            sfx.lose();
            buzz(120);
          }
        } else if (e.k === 'horn') sfx.horn();
        else if (e.k === 'pie') hudBanner('Whole pie! Worth 3');
        else if (e.k === 'lastcall') {
          sfx.lastCall();
          hudBanner('Last call!');
        }
      }
    };
    return () => stage.destroy();
  }, []);
  return <canvas ref={ref} className="city" aria-hidden="true" />;
}

/** Sounds and housekeeping when the room moves from one phase to the next. */
function watchPhases(): void {
  let was: Phase | null = null;
  let heads = 0;
  let lock: WakeLockSentinel | null = null;
  app.subscribe(() => {
    const { room, you } = app.get();
    const phase = room?.phase ?? null;
    if (phase !== was) {
      if (phase === 'playing') {
        clearInput();
        sfx.go();
      }
      if (phase === 'results' && was === 'playing') (room?.results?.winners.includes(you ?? '') ? sfx.win : sfx.end)();
      was = phase;
    }
    const n = room?.players.length ?? 0;
    if (n > heads && heads > 0) sfx.join();
    heads = n;
    // Keep the screen awake while in a room, where the browser allows it.
    if (room && !lock && document.visibilityState === 'visible') {
      navigator.wakeLock
        ?.request('screen')
        .then((l) => {
          lock = l;
          l.addEventListener('release', () => (lock = null));
        })
        .catch(() => {});
    } else if (!room && lock) void lock.release();
  });
}

game.readInput = readInput;
bindKeyboard();
watchPhases();
for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(ev, unlock, { passive: true });
boot();

createRoot(document.getElementById('root')!).render(
  <>
    <City />
    <App />
  </>,
);
