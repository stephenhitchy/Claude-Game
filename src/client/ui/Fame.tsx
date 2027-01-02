import { useEffect, useRef, useState } from 'react';
import type { RoomView } from '../../shared/protocol.ts';
import { LEGENDS } from '../../shared/sim/chaos/legends.ts';
import { gaze } from '../gaze.ts';
import { prompt } from '../input.ts';
import { game } from '../net/connection.ts';
import { app, isCalm, useApp } from '../store.ts';
import { me, useFrame } from './frame.ts';

let rung: (by: number, left: number) => void = () => {};
/** Zero Hour: whose it is, and how long everybody has. Nobody (-1) if it has been stopped, and -2 when it has not. */
export const hudRung = (by: number, left: number) => rung(by, left);

/** Down the sights of a gunship. */
export function Gunner() {
  const clock = useRef<HTMLElement | null>(null);
  const since = useRef(0);
  const [live, setLive] = useState(false);
  const [warm, setWarm] = useState(false);
  const pad = useApp((s) => s.pad);
  useFrame(() => {
    const o = me();
    const on = !!o?.calling && o.dead <= 0;
    if (gaze.warm !== warm) setWarm(gaze.warm);
    if (on !== live) {
      since.current = performance.now();
      setLive(on);
    }
    if (on) clock.current?.style.setProperty('--left', Math.max(0, 1 - (performance.now() - since.current) / 1000 / LEGENDS.gunship.lasts).toFixed(3));
  });
  if (!live) return null;
  return (
    <div className={`gunner${warm ? ' gunner-warm' : ''}`}>
      <i className="gun-corner a" />
      <i className="gun-corner b" />
      <i className="gun-corner c" />
      <i className="gun-corner d" />
      <div className="gunner-info">
        <strong>Nightjar</strong>
        <span>
          Move to aim <kbd>{prompt('attack', pad)}</kbd> fire <kbd>{prompt('jump', pad)}</kbd> leave
        </span>
        <i ref={clock} />
      </div>
    </div>
  );
}

/** Ten seconds, and who to stop. */
export function ZeroHour({ room }: { room: RoomView }) {
  const [white, setWhite] = useState(0);
  const [bell, setBell] = useState<{ by: number; left: number } | null>(null);
  useEffect(() => {
    let over: ReturnType<typeof setTimeout>;
    rung = (by, left) => {
      clearTimeout(over);
      if (by === -2) setWhite((n) => n + 1);
      setBell(by < 0 ? null : { by, left });
      // If nobody says otherwise, it has been dealt with.
      if (by >= 0) over = setTimeout(() => setBell(null), 1600);
    };
    return () => {
      clearTimeout(over);
      rung = () => {};
    };
  }, []);
  // The street does the rest of it. This is only the first few frames.
  const out = white && !isCalm() ? <div key={white} className={`whiteout${app.get().settings.gentle ? ' whiteout-soft' : ''}`} /> : null;
  if (!bell) return out;
  const yours = bell.by === game.slot;
  const who = room.players.find((p) => p.slot === bell.by)?.name ?? 'Somebody';
  return (
    <>
      {out}
      <div className={`zero${yours ? ' zero-yours' : ''}${bell.left <= 3 ? ' zero-soon' : ''}`} role="status">
        <strong key={bell.left}>{`0:${String(bell.left).padStart(2, '0')}`}</strong>
        <p>
          <em>Zero Hour</em>
          <span>{yours ? 'Stay alive' : `Stop ${who}`}</span>
        </p>
      </div>
    </>
  );
}
