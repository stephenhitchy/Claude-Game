import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import type { Phase } from '../shared/protocol.ts';
import { ODDITIES, type OddityId } from '../shared/sim/chaos/oddities.ts';
import type { RoundEvent } from '../shared/sim/round.ts';
import { playEvent, buzz, sfx, unlock } from './audio.ts';
import { bindControls, clearInput, pointer, readInput } from './input.ts';
import { boot, game } from './net/connection.ts';
import { type Scene, Stage, type StageSource } from './render/stage.ts';
import { app, isCalm } from './store.ts';
import { App } from './ui/App.tsx';
import { hudBanner, hudKill } from './ui/Hud.tsx';

function source(): StageSource {
  const { room, tv, you, settings } = app.get();
  const scene: Scene = !room ? 'title' : room.phase === 'lobby' ? 'lobby' : tv ? 'tv' : 'arena';
  return { scene, calm: isCalm(), shake: settings.shake, quality: settings.quality, room, you, world: () => game.view() };
}

function City() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const stage = new Stage(ref.current!, source, (dt) => game.update(dt));
    game.readInput = () =>
      readInput(() => {
        const o = pointer.at && game.view().owls.find((v) => v.slot === game.slot);
        return o ? stage.aimAt(pointer.at!.x, pointer.at!.y, o) : null;
      });
    game.onEvents = (events) => {
      stage.onEvents(events, source());
      events.forEach(react);
    };
    return () => stage.destroy();
  }, []);
  return <canvas ref={ref} className="city" aria-hidden="true" />;
}

/** Sounds and headlines for one event. The stage has already drawn it. */
function react(e: RoundEvent): void {
  const me = game.slot;
  playEvent(e, me ?? -1, app.get().tv, (slot) => game.latest.find((r) => r[0] === slot)?.[9] ?? 0);
  switch (e.k) {
    case 'bump':
      if (e.p === me || e.by === me) buzz(35);
      break;
    case 'taxi':
      if (e.p === me) buzz(120);
      break;
    case 'hit':
      if (e.p === me) buzz(Math.min(120, e.d * 2));
      break;
    case 'pie':
      hudBanner('Whole pie! Worth 3');
      break;
    case 'lastcall':
      hudBanner('Last call!');
      break;
    case 'kill':
      hudKill(e);
      break;
    case 'say':
      hudBanner(e.line, 'news');
      break;
    case 'odd':
      hudBanner(ODDITIES[e.id as OddityId]?.title ?? 'Something happened', 'odd');
      break;
    default:
  }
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

bindControls();
watchPhases();
for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(ev, unlock, { passive: true });
boot();

createRoot(document.getElementById('root')!).render(
  <>
    <City />
    <App />
  </>,
);
