import { useEffect, useRef, useState } from 'react';
import type { RoomView } from '../../shared/protocol.ts';
import { LEGENDS } from '../../shared/sim/chaos/legends.ts';
import { prompt } from '../input.ts';
import { game } from '../net/connection.ts';
import { useApp } from '../store.ts';
import { me, useFrame } from './frame.ts';

let rung: (by: number, left: number) => void = () => {};
/** The bell: whose it is, and how long everybody has. Nobody, if it has been stopped. */
export const hudRung = (by: number, left: number) => rung(by, left);

/** The view out of a helicopter, as it goes out. */
export function OnAir() {
  const clock = useRef<HTMLElement | null>(null);
  const since = useRef(0);
  const [live, setLive] = useState(false);
  const pad = useApp((s) => s.pad);
  useFrame(() => {
    const o = me();
    const on = !!o?.calling && o.dead <= 0;
    if (on !== live) {
      since.current = performance.now();
      setLive(on);
    }
    if (on) clock.current?.style.setProperty('--left', Math.max(0, 1 - (performance.now() - since.current) / 1000 / LEGENDS.gunship.lasts).toFixed(3));
  });
  if (!live) return null;
  return (
    <div className="live">
      <strong className="on-air">Live</strong>
      <div className="lower-third">
        <strong>Papers delivered to local owls</strong>
        <span>
          Move the light. <kbd>{prompt('attack', pad)}</kbd> drop them <kbd>{prompt('jump', pad)}</kbd> hang up
        </span>
        <i ref={clock} />
      </div>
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
