import { useEffect, useRef, useState } from 'react';
import type { RoomView } from '../../shared/protocol.ts';
import { LEGENDS } from '../../shared/sim/chaos/legends.ts';
import { aimed, weapon } from '../../shared/sim/chaos/weapons.ts';
import { gaze } from '../gaze.ts';
import { prompt } from '../input.ts';
import { game } from '../net/connection.ts';
import { useApp } from '../store.ts';
import { me, useFrame } from './frame.ts';

let landed: (big: boolean) => void = () => {};
/** Something you pointed at somebody has got there. */
export const hudLanded = (big: boolean) => landed(big);
let rung: (by: number, left: number) => void = () => {};
/** The bell: whose it is, and how long everybody has. Nobody, if it has been stopped. */
export const hudRung = (by: number, left: number) => rung(by, left);

/** What you are pointing at, for things that are pointed: a mark in the middle, a lens in front of your face, or the view out of a helicopter. */
export function Sights({ room }: { room: RoomView }) {
  const root = useRef<HTMLDivElement | null>(null);
  const tag = useRef<HTMLParagraphElement | null>(null);
  const clock = useRef<HTMLElement | null>(null);
  const heat = useRef({ n: 0, of: 0, at: 0, aim: 0, live: 0 });
  const [mode, setMode] = useState<'' | 'cross' | 'lens' | 'live'>('');
  const pad = useApp((s) => s.pad);
  useEffect(() => {
    landed = (big) => {
      const el = root.current;
      if (!el) return;
      el.classList.remove('landed', 'landed-big');
      void el.offsetWidth;
      el.classList.add(big ? 'landed-big' : 'landed');
    };
    return () => void (landed = () => {});
  }, []);
  useFrame(() => {
    const o = me();
    const now = performance.now();
    const h = heat.current;
    const dt = Math.min(0.1, (now - h.at) / 1000);
    h.at = now;
    const w = o?.weapon ? weapon(o.weapon) : null;
    const busy = !o || o.dead > 0 || (o.carry ?? -1) >= 0;
    h.aim = o?.aiming ? h.aim + dt : 0;
    h.live = o?.calling ? h.live + dt : 0;
    const next = busy ? '' : o.calling ? 'live' : !gaze.on || !w || !aimed(w.id) ? '' : o.aiming && (w.gun?.zoom ?? 0) > 2 && h.aim > 0.09 ? 'lens' : 'cross';
    if (next !== mode) setMode(next);
    if (!o || !root.current) return;
    if (next === 'live') return void clock.current?.style.setProperty('--left', Math.max(0, 1 - h.live / LEGENDS.news.lasts).toFixed(3));
    if (!next || !w) return;
    // It opens up as you go on, and closes when you stop.
    if (o.charges < h.n) h.of = Math.min(1, h.of + (w.gun?.heats ?? 0.35));
    h.n = o.charges;
    h.of = Math.max(0, h.of - dt / 0.42);
    const steady = o.aiming && w.gun?.steady !== undefined;
    const open = ((steady ? w.gun!.steady! : (w.gun?.spread ?? 0)) + (w.gun?.bloom ?? 0.03) * h.of) * 260;
    root.current.style.setProperty('--gap', `${(5 + open).toFixed(1)}px`);
    root.current.style.setProperty('--k', w.primary === 'charge' || w.primary === 'draw' ? Math.min(1, h.aim / w.windup).toFixed(3) : '0');
    if (next !== 'lens' || !tag.current) return;
    // Field notes.
    let [near, who, far] = [0.05, -1, 0];
    for (const q of game.view().owls) {
      if (q.slot === o.slot || q.dead > 0 || q.unseen) continue;
      const d = Math.hypot(q.x - o.x, q.y - o.y);
      const off = Math.abs(Math.atan2(Math.sin(Math.atan2(q.y - o.y, q.x - o.x) - gaze.yaw), Math.cos(Math.atan2(q.y - o.y, q.x - o.x) - gaze.yaw)));
      if (off < near) [near, who, far] = [off, q.slot, d];
    }
    const text = who < 0 ? 'Nothing yet' : `${room.players.find((p) => p.slot === who)?.name ?? 'Somebody'}, ${Math.round(far)} m`;
    if (tag.current.textContent !== text) tag.current.textContent = text;
  });
  return (
    <div ref={root} className={`sights sights-${mode || 'none'}`} aria-hidden="true">
      {mode === 'cross' ? (
        <>
          <i className="tick n" />
          <i className="tick e" />
          <i className="tick s" />
          <i className="tick w" />
          <i className="full" />
          <em />
        </>
      ) : null}
      {mode === 'lens' ? (
        <>
          <div className="lens" />
          <p ref={tag}>Nothing yet</p>
          <em />
        </>
      ) : null}
      {mode === 'live' ? (
        <>
          <strong className="on-air">Live</strong>
          <div className="lower-third">
            <strong>Papers delivered to local owls</strong>
            <span>
              Move the light. <kbd>{prompt('attack', pad)}</kbd> drop them <kbd>{prompt('jump', pad)}</kbd> hang up
            </span>
            <i ref={clock} />
          </div>
        </>
      ) : null}
    </div>
  );
}

/** Ten seconds, and whose fault it is. */
export function ClosingTime({ room }: { room: RoomView }) {
  const [bell, setBell] = useState<{ by: number; left: number } | null>(null);
  useEffect(() => {
    let over: ReturnType<typeof setTimeout>;
    rung = (by, left) => {
      clearTimeout(over);
      setBell(by < 0 ? null : { by, left });
      // If nobody says otherwise, it has been dealt with.
      if (by >= 0) over = setTimeout(() => setBell(null), 1600);
    };
    return () => {
      clearTimeout(over);
      rung = () => {};
    };
  }, []);
  if (!bell) return null;
  const yours = bell.by === game.slot;
  const who = room.players.find((p) => p.slot === bell.by)?.name ?? 'Somebody';
  return (
    <div className={`closing${yours ? ' closing-yours' : ''}${bell.left <= 3 ? ' closing-soon' : ''}`} role="status">
      <strong key={bell.left}>{bell.left}</strong>
      <p>
        <em>Closing time</em>
        <span>{yours ? 'Stay standing' : `${who} rang the bell. Stop them`}</span>
      </p>
    </div>
  );
}
