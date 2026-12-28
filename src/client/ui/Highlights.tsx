import { useEffect } from 'react';
import type { RoomView } from '../../shared/protocol.ts';
import type { HighlightId } from '../../shared/sim/round.ts';
import { type ReelCard, showing } from '../reel.ts';
import { Owl } from './parts.tsx';

export const TITLES: Record<HighlightId, string> = { deaths: 'Most Killed', damage: 'Most Damage Done', kills: 'Top Killer' };
/** Puts names in for {0} to {7}. */
export const named = (room: RoomView, line: string): string =>
  line.replace(/\{(\d)\}/g, (_m, n) => room.results?.rows.find((r) => r.slot === Number(n))?.name ?? 'somebody who left');
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Three awards, on the camera over the door. The picture behind this is the
 * street, played back; all this does is say whose it is and what it was worth.
 */
export function Highlights({ room, card, tv }: { room: RoomView; card: ReelCard; tv: boolean }) {
  const { h } = card;
  const row = room.results?.rows.find((r) => r.slot === h.slot);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || (e.code !== 'Space' && e.code !== 'Enter')) return;
      // The button does the same, and must not do it twice.
      e.preventDefault();
      if (!e.repeat) showing.reel?.next();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return (
    <main className={`reel${card.rolling ? ' rolling' : ''}${tv ? ' reel-tv' : ''}`}>
      <div className="reel-cam" aria-hidden="true">
        <p>
          <i />
          {card.film ? 'Playback' : 'Nobody was filming'}
        </p>
        <p>{`Camera 3, over the door. ${clock(card.clock)}`}</p>
      </div>
      {/* A new one for every award, so that it arrives every time. */}
      <section className="reel-card" key={card.i} data-panel="" aria-live="polite">
        <h2>{TITLES[h.id]}</h2>
        <div className="reel-who">
          {row ? <Owl look={row.look} size={64} happy={h.id !== 'deaths'} asleep={h.id === 'deaths'} /> : null}
          <p>
            <strong>{row?.name ?? 'Somebody who left'}</strong>
            <span>{named(room, h.line)}</span>
          </p>
          {card.paid && h.bonus ? <div className="reel-bonus">{`+${h.bonus}`}</div> : null}
        </div>
      </section>
      {tv ? null : (
        <div className="reel-skip">
          <span>{`${card.i + 1} of ${card.n}`}</span>
          <button type="button" className="btn btn-night" onClick={() => showing.reel?.next()}>
            Next
          </button>
          <button type="button" className="btn btn-night" onClick={() => showing.reel?.stop()}>
            Skip all
          </button>
        </div>
      )}
    </main>
  );
}
