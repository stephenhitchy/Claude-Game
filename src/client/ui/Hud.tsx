import { useEffect, useRef, useState } from 'react';
import { colorHex } from '../../shared/looks.ts';
import type { RoomView } from '../../shared/protocol.ts';
import { LAST_CALL_SECONDS } from '../../shared/sim/lastSlice.ts';
import { sfx, unlock } from '../audio.ts';
import { clearInput, queueDash, stick } from '../input.ts';
import { game } from '../net/connection.ts';
import { useApp } from '../store.ts';

const STICK_RADIUS = 52;

/** Runs fn every animation frame while mounted. */
function useFrame(fn: () => void): void {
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

export function Hud({ room, tv }: { room: RoomView; tv: boolean }) {
  const banner = useBanner(room);
  return (
    <main className={`hud${tv ? ' hud-tv' : ''}`}>
      {tv ? null : <Touch />}
      <Clock room={room} />
      <Scores room={room} />
      {room.phase === 'countdown' ? <Countdown room={room} tv={tv} /> : null}
      {banner ? (
        <p key={banner.id} className="banner" role="status">
          {banner.text}
        </p>
      ) : null}
    </main>
  );
}

/** Short announcements driven by round events. */
let announce: (text: string) => void = () => {};
export const hudBanner = (text: string) => announce(text);
function useBanner(room: RoomView) {
  const [banner, set] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => {
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    announce = (text) => {
      set({ id: ++n, text });
      clearTimeout(timer);
      timer = setTimeout(() => set(null), 1900);
    };
    return () => {
      clearTimeout(timer);
      announce = () => {};
    };
  }, []);
  return room.phase === 'playing' ? banner : null;
}

function Clock({ room }: { room: RoomView }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const shown = useRef('');
  useFrame(() => {
    const el = ref.current;
    if (!el || room.endsAt === null || room.startsAt === null) return;
    const now = game.clock.now();
    const left = Math.max(0, room.endsAt - Math.max(now, room.startsAt));
    const s = Math.ceil(left / 1000);
    const text = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (text === shown.current) return;
    shown.current = text;
    el.textContent = text;
    const late = room.phase === 'playing' && s <= LAST_CALL_SECONDS;
    el.classList.toggle('late', late);
    if (late && s <= 5 && s > 0) sfx.tick();
  });
  return <div ref={ref} className="clock" role="timer" />;
}

function Scores({ room }: { room: RoomView }) {
  const you = useApp((s) => s.you);
  const [scores, set] = useState<Record<number, number>>({});
  useEffect(() => {
    const t = setInterval(() => {
      set((old) => {
        const next = Object.fromEntries(game.latest.map((r) => [r[0], r[9]]));
        return JSON.stringify(old) === JSON.stringify(next) ? old : next;
      });
    }, 120);
    return () => clearInterval(t);
  }, []);
  const rows = room.players.map((p) => ({ p, score: scores[p.slot] ?? 0 })).sort((a, b) => b.score - a.score || a.p.slot - b.p.slot);
  return (
    <ol className="scores" aria-label="Slices held">
      {rows.map(({ p, score }) => (
        <li key={p.id} className={p.id === you ? 'mine' : ''}>
          <span className="dot" style={{ '--c': colorHex(p.look.color) }} />
          <span className="who">{p.name}</span>
          <strong>{score}</strong>
        </li>
      ))}
    </ol>
  );
}

function Countdown({ room, tv }: { room: RoomView; tv: boolean }) {
  const [n, set] = useState(3);
  const seen = useRef(0);
  useFrame(() => {
    const left = Math.min(3, Math.max(1, Math.ceil(((room.startsAt ?? 0) - game.clock.now()) / 1000)));
    if (left !== seen.current) {
      seen.current = left;
      set(left);
      sfx.tick();
    }
  });
  return (
    <div className="countdown">
      <strong key={n} aria-live="assertive">
        {n}
      </strong>
      <p>Hold the most slices when time runs out.</p>
      {tv ? null : (
        <>
          <p className="touch-only">Drag on one side to run. Tap the other side to dash.</p>
          <p className="keys-only">Run with WASD or the arrow keys. Dash with Space.</p>
          <p className="touch-only tall-only">Turn your phone sideways to see more of the street.</p>
        </>
      )}
    </div>
  );
}

/** Left half steers from wherever the thumb lands; right half dashes. */
function Touch() {
  const lefty = useApp((s) => s.settings.leftHanded);
  const zone = useRef<HTMLDivElement | null>(null);
  const base = useRef<HTMLDivElement | null>(null);
  const knob = useRef<HTMLDivElement | null>(null);
  const dash = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = zone.current!;
    let id: number | null = null;
    let ox = 0;
    let oy = 0;
    const steer = (x: number, y: number) => {
      let dx = x - ox;
      let dy = y - oy;
      const d = Math.hypot(dx, dy);
      if (d > STICK_RADIUS) {
        // The base trails the thumb, so reversing direction is always quick.
        ox += dx * (1 - STICK_RADIUS / d);
        oy += dy * (1 - STICK_RADIUS / d);
        dx *= STICK_RADIUS / d;
        dy *= STICK_RADIUS / d;
      }
      const m = Math.min(1, d / STICK_RADIUS);
      // Small dead zone, then full speed by two thirds of the way out.
      const k = m < 0.14 ? 0 : Math.min(1, m / 0.66) / (m * STICK_RADIUS);
      stick.x = dx * k;
      stick.y = dy * k;
      base.current!.style.transform = `translate(${ox}px, ${oy}px)`;
      knob.current!.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    const down = (e: PointerEvent) => {
      e.preventDefault();
      unlock();
      const r = el.getBoundingClientRect();
      const steering = (e.clientX - r.left < r.width * 0.55) !== lefty;
      if (steering && id === null) {
        id = e.pointerId;
        try {
          el.setPointerCapture(id);
        } catch {
          /* the pointer may already be gone */
        }
        ox = e.clientX;
        oy = e.clientY;
        stick.active = true;
        base.current!.classList.add('on');
        steer(e.clientX, e.clientY);
      } else if (!steering) queueDash();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId === id) steer(e.clientX, e.clientY);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = null;
      stick.x = stick.y = 0;
      stick.active = false;
      const b = base.current;
      if (b) {
        b.classList.remove('on');
        b.style.transform = '';
      }
      if (knob.current) knob.current.style.transform = '';
    };
    const block = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    // iPhone Safari ignores touch-action for some gestures, so stop them here too.
    el.addEventListener('touchstart', block, { passive: false });
    el.addEventListener('gesturestart', block);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('touchstart', block);
      el.removeEventListener('gesturestart', block);
      clearInput();
    };
  }, [lefty]);

  useFrame(() => {
    const me = game.latest.length ? game.view().owls.find((o) => o.slot === game.slot) : undefined;
    const cool = me ? Math.max(0, Math.min(1, me.cool)) : 0;
    dash.current?.style.setProperty('--cool', cool.toFixed(2));
    dash.current?.classList.toggle('wait', cool > 0.02);
  });

  return (
    <div ref={zone} className={`touch${lefty ? ' lefty' : ''}`} data-testid="touch">
      <div ref={base} className="stick">
        <div ref={knob} className="knob" />
      </div>
      <div ref={dash} className="dash" data-testid="dash">
        <span>Dash</span>
      </div>
    </div>
  );
}
