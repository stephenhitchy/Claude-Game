import { useEffect, useRef, useState } from 'react';
import { colorHex } from '../../shared/looks.ts';
import type { RoomView } from '../../shared/protocol.ts';
import type { KillEvent } from '../../shared/sim/round.ts';
import { phrase } from '../../shared/sim/chaos/words.ts';
import { weapon, WEAPONS, type WeaponId } from '../../shared/sim/chaos/weapons.ts';
import { LAST_CALL_SECONDS } from '../../shared/sim/lastSlice.ts';
import { sfx, unlock } from '../audio.ts';
import { clearInput, keyName, keysFor, queueDash, setTouchAttack, stick } from '../input.ts';
import type { OwlView } from '../net/game.ts';
import { game } from '../net/connection.ts';
import { useApp } from '../store.ts';
import { Gear } from './parts.tsx';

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

export function Hud({ room, tv, board }: { room: RoomView; tv: boolean; board: boolean }) {
  const { banner, feed } = useNews(room);
  const mayhem = room.settings.mode === 'mayhem';
  return (
    <main className={`hud${tv ? ' hud-tv' : ''}`}>
      {tv ? null : <Touch mayhem={mayhem} />}
      <Clock room={room} />
      <Scores room={room} />
      {mayhem ? <Feed room={room} feed={feed} /> : null}
      {mayhem && !tv ? <Kit room={room} feed={feed} /> : null}
      {board && room.phase === 'playing' ? <Board room={room} /> : null}
      {room.phase === 'countdown' ? <Countdown room={room} tv={tv} mayhem={mayhem} /> : null}
      {banner && room.phase === 'playing' ? (
        <p key={banner.id} className={`banner ${banner.tone}`} role="status">
          {banner.text}
        </p>
      ) : null}
    </main>
  );
}

/* ---------- announcements ---------- */

interface FeedItem {
  id: number;
  e: KillEvent;
  /** Whether the joke is shown, or just who did what. */
  told: boolean;
}
type Tone = 'plain' | 'odd' | 'news';
let announce: (text: string, tone?: Tone) => void = () => {};
let report: (e: KillEvent) => void = () => {};
export const hudBanner = (text: string, tone: Tone = 'plain') => announce(text, tone);
export const hudKill = (e: KillEvent) => report(e);

function useNews(room: RoomView) {
  const [banner, setBanner] = useState<{ id: number; text: string; tone: Tone } | null>(null);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  useEffect(() => {
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    let lastJoke = 0;
    let busyUntil = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    announce = (text, tone = 'plain') => {
      // One headline at a time. News that has to wait is not news.
      if (performance.now() < busyUntil && tone === 'news') return;
      busyUntil = performance.now() + 1500;
      setBanner({ id: ++n, text, tone });
      clearTimeout(timer);
      timer = setTimeout(() => setBanner(null), 2100);
    };
    report = (e) => {
      const now = performance.now();
      const told = now - lastJoke > 900;
      if (told) lastJoke = now;
      const id = ++n;
      setFeed((f) => [...f.slice(-2), { id, e, told }]);
      const t = setTimeout(() => {
        timers.delete(t);
        setFeed((f) => f.filter((x) => x.id !== id));
      }, 5200);
      timers.add(t);
    };
    return () => {
      clearTimeout(timer);
      timers.forEach(clearTimeout);
      announce = () => {};
      report = () => {};
    };
  }, [room.round]);
  return { banner, feed };
}

const nameOf = (room: RoomView, slot: number) => room.players.find((p) => p.slot === slot)?.name ?? 'Somebody';
const colorOf = (room: RoomView, slot: number) => colorHex(room.players.find((p) => p.slot === slot)?.look.color ?? 'slate');
export function fill(line: string, room: RoomView, e: { p: number; by: number; what: string }): string {
  const text = line.replaceAll('{v}', nameOf(room, e.p)).replaceAll('{k}', nameOf(room, e.by)).replaceAll('{w}', phrase(e.what));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function Feed({ room, feed }: { room: RoomView; feed: FeedItem[] }) {
  return (
    <ol className="feed" aria-live="polite">
      {feed.map(({ id, e, told }) => (
        <li key={id}>
          <p className="feed-who">
            {e.by >= 0 && e.by !== e.p ? <strong style={{ '--c': colorOf(room, e.by) }}>{nameOf(room, e.by)}</strong> : null}
            <span>{e.what in WEAPONS ? weapon(e.what as WeaponId).name : phrase(e.what).replace(/^(a|an|the) /, '')}</span>
            <strong style={{ '--c': colorOf(room, e.p) }}>{nameOf(room, e.p)}</strong>
            {e.n >= 4 ? <em>{e.n} links</em> : null}
          </p>
          {told && e.line ? <p className="feed-joke">{fill(e.line, room, e)}</p> : null}
        </li>
      ))}
    </ol>
  );
}

/* ---------- your owl ---------- */

const me = (): OwlView | undefined => (game.latest.length ? game.view().owls.find((o) => o.slot === game.slot) : undefined);

function Kit({ room, feed }: { room: RoomView; feed: FeedItem[] }) {
  const bar = useRef<HTMLDivElement | null>(null);
  const hp = useRef<HTMLSpanElement | null>(null);
  const dash = useRef<HTMLDivElement | null>(null);
  const [kit, setKit] = useState<{ weapon: WeaponId | null; charges: number; item: WeaponId | null; itemCharges: number; dead: number }>({ weapon: null, charges: 0, item: null, itemCharges: 0, dead: 0 });
  const [last, setLast] = useState<FeedItem | null>(null);
  const keys = useApp((s) => s.settings.keys);
  useEffect(() => {
    const mine = feed.findLast((f) => f.e.p === game.slot);
    if (mine) setLast(mine);
  }, [feed]);
  useFrame(() => {
    const o = me();
    if (!o || o.hp === null) return;
    bar.current?.style.setProperty('--hp', `${o.hp}%`);
    bar.current?.classList.toggle('low', o.hp <= 30);
    if (hp.current && hp.current.textContent !== String(o.hp)) hp.current.textContent = String(o.hp);
    dash.current?.style.setProperty('--cool', Math.max(0, Math.min(1, o.cool)).toFixed(2));
    const dead = Math.ceil(o.dead);
    if (o.weapon !== kit.weapon || o.charges !== kit.charges || o.item !== kit.item || o.itemCharges !== kit.itemCharges || dead !== kit.dead) {
      setKit({ weapon: o.weapon, charges: o.charges, item: o.item, itemCharges: o.itemCharges, dead });
    }
  });
  const hand: WeaponId = kit.weapon ?? 'wing';
  const w = weapon(hand);
  if (room.phase !== 'playing') return null;
  return (
    <>
      {kit.dead > 0 ? (
        <div className="dead" role="status">
          <strong>{last?.e.line ? fill(last.e.line, room, last.e) : 'You are out.'}</strong>
          <span>Back in {kit.dead}</span>
        </div>
      ) : null}
      <div className="kit">
        <div ref={bar} className="hp" role="img" aria-label="Health">
          <span ref={hp}>100</span>
        </div>
        <div className="slots">
          <div className="slot">
            {hand === 'wing' ? <span className="bare">Bare wing</span> : <Gear id={hand} size={52} charges={kit.charges} />}
            <span className="slot-name">
              <strong>{hand === 'wing' ? 'Nothing' : w.name}</strong>
              <span>
                <kbd>{keyName(keysFor('attack', keys)[0])}</kbd> {w.primary === 'lob' ? 'throw' : 'swing'}
                {w.secondary ? (
                  <>
                    {' '}
                    <kbd>{keyName(keysFor('alt', keys)[0])}</kbd> {w.secondary === 'waddle' ? 'set down' : 'throw'}
                  </>
                ) : null}
              </span>
            </span>
            {hand !== 'wing' ? <em>{kit.charges}</em> : null}
          </div>
          {kit.item ? (
            <div className="slot slot-odd">
              <Gear id={kit.item} size={52} />
              <span className="slot-name">
                <strong>{weapon(kit.item).name}</strong>
                <span>
                  <kbd>{keyName(keysFor('item', keys)[0])}</kbd> press it
                </span>
              </span>
              <em>{kit.itemCharges}</em>
            </div>
          ) : null}
          <div ref={dash} className="slot slot-dash">
            <kbd>{keyName(keysFor('dash', keys)[0])}</kbd>
            <span>Dash</span>
          </div>
        </div>
      </div>
    </>
  );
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

/** Re-reads fast-moving numbers a few times a second, only when they change. */
function useLive<T>(read: () => T, ms = 120): T {
  const [v, set] = useState<T>(read);
  useEffect(() => {
    const t = setInterval(() => {
      set((old) => {
        const next = read();
        return JSON.stringify(old) === JSON.stringify(next) ? old : next;
      });
    }, ms);
    return () => clearInterval(t);
  }, []);
  return v;
}

function Scores({ room }: { room: RoomView }) {
  const you = useApp((s) => s.you);
  const scores = useLive(() => Object.fromEntries(game.latest.map((r) => [r[0], r[9]])) as Record<number, number>);
  const rows = room.players.map((p) => ({ p, score: scores[p.slot] ?? 0 })).sort((a, b) => b.score - a.score || a.p.slot - b.p.slot);
  return (
    <ol className="scores" aria-label="Hoot Loot held">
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

/** Held open with Tab. */
function Board({ room }: { room: RoomView }) {
  const you = useApp((s) => s.you);
  const live = useLive(() => ({ s: game.latest.map((r) => [r[0], r[9]] as const), k: game.tallies }));
  const mayhem = room.settings.mode === 'mayhem';
  const rows = room.players
    .map((p) => ({ p, score: live.s.find((r) => r[0] === p.slot)?.[1] ?? 0, k: live.k.find((r) => r[0] === p.slot) }))
    .sort((a, b) => b.score - a.score);
  return (
    <section className="board" aria-label="Scoreboard">
      <table>
        <thead>
          <tr>
            <th>Owl</th>
            <th>Loot</th>
            {mayhem ? <th>Knockouts</th> : null}
            {mayhem ? <th>Deaths</th> : null}
            <th>Nights won</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ p, score, k }) => (
            <tr key={p.id} className={p.id === you ? 'mine' : ''}>
              <td>
                <span className="dot" style={{ '--c': colorHex(p.look.color) }} />
                {p.name}
                {p.online ? '' : ' (away)'}
              </td>
              <td>{score}</td>
              {mayhem ? <td>{k?.[1] ?? 0}</td> : null}
              {mayhem ? <td>{k?.[2] ?? 0}</td> : null}
              <td>{p.wins}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Countdown({ room, tv, mayhem }: { room: RoomView; tv: boolean; mayhem: boolean }) {
  const [n, set] = useState(3);
  const seen = useRef(0);
  const k = useApp((s) => s.settings.keys);
  useFrame(() => {
    const left = Math.min(3, Math.max(1, Math.ceil(((room.startsAt ?? 0) - game.clock.now()) / 1000)));
    if (left !== seen.current) {
      seen.current = left;
      set(left);
      sfx.tick();
    }
  });
  const key = (a: Parameters<typeof keysFor>[0]) => <kbd>{keyName(keysFor(a, k)[0])}</kbd>;
  return (
    <div className="countdown">
      <strong key={n} aria-live="assertive">
        {n}
      </strong>
      <p>Hold the most Hoot Loot when time runs out.</p>
      {tv ? null : (
        <>
          <p className="touch-only">Drag on one side to run. Tap the other side to {mayhem ? 'attack or dash' : 'dash'}.</p>
          <p className="keys-only">
            {key('up')} {key('left')} {key('down')} {key('right')} run, {key('dash')} dash
            {mayhem ? (
              <>
                , mouse aims, {key('attack')} attack, {key('alt')} throw, {key('item')} use item
              </>
            ) : null}
          </p>
          <p className="touch-only tall-only">Turn your phone sideways to see more of the street.</p>
        </>
      )}
    </div>
  );
}

/** Left half steers from wherever the thumb lands; the right half acts. */
function Touch({ mayhem }: { mayhem: boolean }) {
  const lefty = useApp((s) => s.settings.leftHanded);
  const zone = useRef<HTMLDivElement | null>(null);
  const base = useRef<HTMLDivElement | null>(null);
  const knob = useRef<HTMLDivElement | null>(null);
  const dash = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = zone.current!;
    let id: number | null = null;
    let hitId: number | null = null;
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
      // A mouse has its own bindings; this layer is for fingers.
      if (e.pointerType === 'mouse') return;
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
      } else if (!steering) {
        const b = dash.current!.getBoundingClientRect();
        const onDash = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < b.width * 0.62;
        if (!mayhem || onDash) queueDash();
        else {
          hitId = e.pointerId;
          setTouchAttack(true);
        }
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId === id) steer(e.clientX, e.clientY);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId === hitId) {
        hitId = null;
        setTouchAttack(false);
      }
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
  }, [lefty, mayhem]);

  useFrame(() => {
    const o = me();
    const cool = o ? Math.max(0, Math.min(1, o.cool)) : 0;
    dash.current?.style.setProperty('--cool', cool.toFixed(2));
    dash.current?.classList.toggle('wait', cool > 0.02);
  });

  return (
    <div ref={zone} className={`touch${lefty ? ' lefty' : ''}${mayhem ? ' touch-mayhem' : ''}`} data-testid="touch">
      <div ref={base} className="stick">
        <div ref={knob} className="knob" />
      </div>
      {mayhem ? (
        <div className="dash hit">
          <span>Hit</span>
        </div>
      ) : null}
      <div ref={dash} className="dash" data-testid="dash">
        <span>Dash</span>
      </div>
    </div>
  );
}
