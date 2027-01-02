import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Phase } from '../shared/protocol.ts';
import { ODDITIES, type OddityId } from '../shared/sim/chaos/oddities.ts';
import { type ShowId, SHOWS } from '../shared/sim/chaos/shows.ts';
import { homeOf, Homing } from '../shared/sim/homes.ts';
import type { KillEvent, RoundEvent } from '../shared/sim/round.ts';
import { playCast, playEvent, buzz, sfx, unlock } from './audio.ts';
import { bindPad, pollPad, rumble } from './gamepad.ts';
import { face, gaze } from './gaze.ts';
import { bindControls, clearInput, holding, letMouseGo, pointer, readInput, view } from './input.ts';
import { boot, game, tape } from './net/connection.ts';
import { outFor } from '../shared/sim/ffa/rules.ts';
import { streetOf } from '../shared/sim/chaos/maps.ts';
import { KillCam, Reel, showing } from './reel.ts';
import { clampZoom } from './render3d/view.ts';
import type { Scene, StageLike, StageSource } from './stageTypes.ts';
import { callTime, listen } from './music/cue.ts';
import { app, isCalm, setSettings, toast, useApp } from './store.ts';
import { App } from './ui/App.tsx';
import { hudRung } from './ui/Fame.tsx';
import { hudBanner, hudCapture, hudFed, hudKill, hudStruck, hudTake } from './ui/Hud.tsx';
import { weapon, weaponFromCode } from '../shared/sim/chaos/weapons.ts';

function source(): StageSource {
  const { room, tv, you, settings, dressing } = app.get();
  const scene: Scene = !room ? 'title' : room.phase === 'lobby' ? 'lobby' : tv ? 'tv' : 'arena';
  const live: StageSource = { scene, calm: isCalm(), shake: settings.shake, gentle: settings.gentle, quality: settings.quality, zoom: settings.zoom, camera: gaze.on ? 'behind' : 'above', show: settings.show, shadows: settings.shadows, bloom: settings.bloom, room, you, dressing, world: () => game.view() };
  return showing.reel?.source(live) ?? showing.out?.source(live) ?? live;
}

/** Replayed events are drawn and heard, but they are not news: no banners, no feed, no rumble. */
let replayed: (e: RoundEvent[]) => void = () => {};
/** The three awards, if there are any and somebody wants to see them. */
function showReel(): boolean {
  const { room, settings } = app.get();
  const list = room?.results?.highlights ?? [];
  if (!room || !list.length || !settings.highlights) return false;
  showing.reel = new Reel(tape, streetOf(room.map, room.spare), room, list, isCalm(), {
    events: (e) => replayed(e),
    card: (card) => {
      const was = app.get().reel;
      app.set({ reel: card });
      if (!card) {
        showing.reel = null;
        if (app.get().room?.phase === 'results') verdict();
      } else if (card.i !== was?.i) sfx.thud(0.8, true);
      else if (card.paid && !was.paid) sfx.jackpot(false, true);
    },
  });
  return true;
}
/** The one about you. */
function knockedOut(e: KillEvent): void {
  const { room, tv } = app.get();
  if (!room || tv || room.phase !== 'playing') return;
  showing.out?.stop();
  showing.out = new KillCam(tape, streetOf(room.map, room.spare), e, isCalm(), {
    events: (list) => replayed(list),
    card: (out) => {
      app.set({ out });
      if (!out) showing.out = null;
    },
  }, outFor(room.settings.mode));
}
function verdict(): void {
  const { room, you } = app.get();
  (room?.results?.winners.includes(you ?? '') ? sfx.win : sfx.end)();
}

/** `?renderer=2d` picks the flat view for one visit, whatever the settings say. */
const asked = new URLSearchParams(location.search).get('renderer');

/**
 * The picture behind everything. Only the renderer in use is downloaded. If
 * 3D cannot start here, or the graphics card gives up, the flat view takes
 * over and the round carries on.
 */
function City() {
  const wanted = useApp((s) => s.settings.renderer);
  const [broken, setBroken] = useState(false);
  const flat = broken || (asked ?? wanted) === '2d';
  useEffect(() => app.set({ flat }), [flat]);
  return <Picture key={flat ? 'flat' : 'deep'} flat={flat} onFail={() => setBroken(true)} />;
}
function Picture({ flat, onFail }: { flat: boolean; onFail: () => void }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const homing = new Homing();
    /** Is the picture behind you at the moment? Only while you are playing, on your feet, and not watching something that has already happened. */
    const settle = () => {
      const { room, tv, settings, pad: onPad, loose } = app.get();
      const o = !flat && stage?.aimAhead && !tv && settings.camera === 'behind' && (room?.phase === 'playing' || room?.phase === 'countdown') && !showing.reel && !showing.out ? game.view().owls.find((v) => v.slot === game.slot) : undefined;
      const on = !!o && o.dead <= 0;
      // Wherever they have turned up, the rest of the street is that way.
      if (on && !gaze.on) face(Math.atan2(game.map.d / 2 - o.y, game.map.w / 2 - o.x));
      gaze.on = on;
      const busy = !!document.querySelector('dialog[open]');
      if (!on || busy) letMouseGo();
      const ask = on && !busy && !onPad && !holding() && matchMedia('(pointer: fine)').matches;
      if (ask !== loose) app.set({ loose: ask });
    };
    const tick = (dt: number) => {
      settle();
      pollPad();
      game.update(dt);
      showing.reel?.step(dt / 1000);
      if (showing.out) {
        const left = (game.combat.find((r) => r[0] === game.slot)?.[9] ?? 0) / 1000;
        showing.out.step(dt / 1000, left > 0 ? left : null);
      }
      listen(dt);
    };
    let stage: StageLike | null = null;
    let gone = false;
    let raf = 0;
    let last = performance.now();
    // The round does not wait for the scenery.
    const idle = (now: number) => {
      raf = requestAnimationFrame(idle);
      tick(Math.min(100, now - last));
      last = now;
    };
    raf = requestAnimationFrame(idle);
    const fail = (e?: unknown) => {
      if (gone) return;
      if (e) console.warn('3D could not start here, so this is the flat view.', e);
      toast('This browser could not run the 3D view, so here is the flat one.');
      onFail();
    };
    const open = async (): Promise<StageLike> => {
      if (flat) return new (await import('./render/stage.ts')).Stage(canvas, source, tick);
      return (await import('./render3d/stage3.ts')).Stage3.open(canvas, source, tick, () => fail());
    };
    open().then(
      (s) => {
        if (gone) return s.destroy();
        cancelAnimationFrame(raf);
        stage = s;
        view.slope = s.slope;
        canvas.dataset.renderer = flat ? '2d' : '3d';
        Object.assign(window, { afterHours: { stage: s, gaze } });
      },
      (e: unknown) => {
        cancelAnimationFrame(raf);
        fail(e);
      },
    );
    game.readInput = () => {
      const real = readInput(() => {
        const o = (gaze.on || pointer.at) && game.view().owls.find((v) => v.slot === game.slot);
        if (gaze.on && o && stage?.aimAhead) return stage.aimAhead(o);
        return o && stage && pointer.at ? stage.aimAt(pointer.at!.x, pointer.at!.y, o) : null;
      });
      const { room } = app.get();
      if (room?.phase !== 'lobby' || game.slot === null || app.get().dressing !== null) return real;
      return homing.steer(real, game.view().owls.find((v) => v.slot === game.slot) ?? null, homeOf(game.slot, room.players));
    };
    game.onEvents = (events) => {
      // The last few of the round, arriving after it. The picture is somewhere else by now.
      if (showing.reel) return;
      const view = source();
      if (!showing.out?.filming) stage?.onEvents(events, view);
      const voices = showing.out?.filming ? undefined : playCast(events, view.room?.players ?? [], game.slot ?? -1, false);
      for (const e of events) react(e, e.k === 'kill' && voices?.has(e.p), view.room?.map);
    };
    replayed = (events) => {
      const view = source();
      stage?.onEvents(events, view);
      const star = app.get().reel?.h.slot ?? game.slot ?? -1;
      const voices = playCast(events, view.room?.players ?? [], star, true);
      for (const e of events) playEvent(e, star, true, () => 0, e.k === 'kill' && voices?.has(e.p), view.room?.map);
    };
    const wheel = (e: WheelEvent) => {
      const { room, settings, tv } = app.get();
      if (flat || tv || (room?.phase !== 'playing' && room?.phase !== 'countdown')) return;
      if (e.target instanceof HTMLElement && e.target.closest('dialog, .board')) return;
      setSettings({ zoom: clampZoom(settings.zoom * Math.exp(Math.sign(e.deltaY) * Math.min(0.12, Math.abs(e.deltaY) * 0.0012))) });
    };
    window.addEventListener('wheel', wheel, { passive: true });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('wheel', wheel);
      stage?.destroy();
    };
  }, []);
  return <canvas ref={ref} className="city" aria-hidden="true" />;
}

/** A light has gone on. */
const UPSTAIRS = ['Some of us have work tomorrow', 'A light has gone on upstairs', 'The neighbours have had enough', 'Somebody upstairs is opening a window', 'Do you know what time it is'] as const;

/** Sounds and headlines for one event. The stage has already drawn it. */
function react(e: RoundEvent, voiced = false, map?: string): void {
  const me = game.slot;
  // Whatever is going on out there, you are somewhere else.
  if (!showing.out?.filming) playEvent(e, me ?? -1, app.get().tv, (slot) => game.latest.find((r) => r[0] === slot)?.[9] ?? 0, voiced, map);
  switch (e.k) {
    case 'bump':
      if (e.p === me || e.by === me) buzz(35);
      break;
    case 'taxi':
      if (e.p === me) buzz(120);
      break;
    case 'ate':
      if (e.p === me) hudFed(e.d);
      break;
    case 'hit':
      if (e.p === me) hudStruck(e);
      if (e.p === me) buzz(Math.min(120, e.d * 2));
      break;
    case 'act':
      if (e.s === 'toll') hudRung(e.p, e.n ?? 0);
      else if (e.s === 'last') hudRung(isCalm() ? -1 : -2, 0);
      else if (e.s === 'lapse' && weaponFromCode(e.w) === 'zerohour') {
        hudRung(-1, 0);
        hudBanner('Zero Hour stopped', 'gem');
      }
      break;
    case 'boom': {
      // Through the floor, before you hear it.
      const o = game.latest.find((r) => r[0] === me);
      const d = o ? Math.hypot(o[1] - e.x, o[2] - e.y) / 100 : 9;
      rumble(1.05 - d * 0.12, 260);
      break;
    }
    case 'pie':
      hudBanner('Purple chip! Worth 3');
      break;
    case 'prize':
      hudBanner(e.v >= 10 ? 'The golden feather. Worth 10' : 'Diamond! Hold the ring for 5', 'gem');
      break;
    case 'capture':
      hudCapture(e.p, e.v);
      break;
    case 'lastcall':
      callTime();
      hudBanner('Last call!');
      break;
    case 'kill':
      hudKill(e);
      if (e.p === me) knockedOut(e);
      break;
    case 'drop': {
      // The best of them are worth stopping a fight for. The rest have a beam.
      const id = weaponFromCode(e.w);
      if (id && weapon(id).rarity === 'legendary') hudBanner(`Legendary: ${weapon(id).name}`, 'legend');
      break;
    }
    case 'take': {
      const id = weaponFromCode(e.w);
      if (id && e.p === me) hudTake(id);
      break;
    }
    case 'window':
      if (!e.s) hudBanner(UPSTAIRS[Math.floor(Math.random() * UPSTAIRS.length)]!, 'news');
      break;
    case 'say': {
      // {v} and {k} are people, and only this side knows what they are called.
      const called = (slot?: number) => app.get().room?.players.find((p) => p.slot === slot)?.name ?? 'Somebody';
      hudBanner(e.line.replaceAll('{v}', called(e.v)).replaceAll('{k}', called(e.o)), 'news');
      break;
    }
    case 'gig':
      if (e.id === 'wild') hudBanner('The machines have had enough', 'siren');
      break;
    case 'show':
      if (e.s === 0) hudBanner(SHOWS[e.id as ShowId]?.title ?? 'Look up', 'siren');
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
    const { room } = app.get();
    const phase = room?.phase ?? null;
    if (phase !== was) {
      const over = phase === 'results' && was === 'playing';
      // First, because the rest of this sets things, and lands back here.
      was = phase;
      if (phase === 'playing' || phase === 'lobby') clearInput();
      if (phase === 'playing') sfx.go();
      showing.out?.stop();
      if (!over) showing.reel?.stop();
      else if (!showReel()) verdict();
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
bindPad();
watchPhases();
for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(ev, unlock, { passive: true });
boot();

createRoot(document.getElementById('root')!).render(
  <>
    <City />
    <App />
  </>,
);
