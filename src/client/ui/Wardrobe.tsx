import { useEffect, useRef, useState } from 'react';
import { NAME_MAX } from '../../shared/constants.ts';
import { BIRDS, HATS, OWL_COLORS, type Look } from '../../shared/looks.ts';
import type { PlayerView, RoomView } from '../../shared/protocol.ts';
import { sfx, unlock } from '../audio.ts';
import { queueTaunt } from '../input.ts';
import { net } from '../net/connection.ts';
import { app, setProfile, useApp } from '../store.ts';
import { Button, Dialog, Icon, Owl } from './parts.tsx';

/** Radians for one press of an arrow, and for each pixel dragged. */
const TURN = 0.7;
const DRAG = 0.011;

/**
 * Trying things on. The mirror is the street itself: the camera comes over to
 * your owl, every change is worn at once, and everybody outside sees it.
 */
export function Wardrobe({ room, me, onClose }: { room: RoomView; me: PlayerView; onClose: () => void }) {
  const profile = useApp((s) => s.profile);
  const [look, setLook] = useState<Look>(me.look);
  const turn = useRef(0);
  const bird = BIRDS.find((b) => b.id === look.bird)!;
  const taken = new Map(room.players.filter((p) => p.id !== me.id).map((p) => [p.look.color, p.name]));

  useEffect(() => {
    app.set({ dressing: 0 });
    return () => app.set({ dressing: null });
  }, []);
  const spin = (by: number) => app.set({ dressing: (turn.current += by) });
  const wear = (change: Partial<Look>) => {
    unlock();
    sfx.tap();
    const next = { ...look, ...change };
    setLook(next);
    setProfile({ ...app.get().profile, look: next });
    net.wear(me.name, next);
  };
  const done = () => {
    net.profile();
    onClose();
  };

  return (
    <Dialog title="Your owl" side clear onClose={done} onDrag={(dx) => spin(dx * DRAG)}>
      <label className="field">
        <span className="sr">Your name</span>
        <input
          type="text" name="nickname" value={profile.name} placeholder="Your name" maxLength={NAME_MAX} autoComplete="nickname" autoCorrect="off" spellCheck={false} enterKeyHint="done"
          onChange={(e) => setProfile({ ...app.get().profile, name: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </label>

      <div className="rack rack-birds" role="radiogroup" aria-label="Character">
        {BIRDS.map((b) => (
          <button key={b.id} type="button" role="radio" aria-checked={b.id === look.bird} className="peg" onClick={() => wear({ bird: b.id })}>
            <Owl look={{ ...look, bird: b.id, hat: 'none' }} size={78} face />
            <strong>{b.name}</strong>
          </button>
        ))}
      </div>
      <div className="about">
        <p>
          <strong>{bird.tag}.</strong> {bird.bio}
        </p>
        <div className="about-try">
          <button type="button" className="step" aria-label="Turn left" onClick={() => spin(-TURN)}>
            <Icon name="prev" size={20} />
          </button>
          <Button onClick={queueTaunt}>Show off</Button>
          <button type="button" className="step" aria-label="Turn right" onClick={() => spin(TURN)}>
            <Icon name="next" size={20} />
          </button>
        </div>
      </div>

      <div className="rack rack-hats" role="radiogroup" aria-label="Hat">
        {HATS.map((h) => (
          <button key={h.id} type="button" role="radio" aria-checked={h.id === look.hat} aria-label={h.name} title={h.name} className="peg" onClick={() => wear({ hat: h.id })}>
            <Owl look={{ ...look, hat: h.id }} size={46} face />
          </button>
        ))}
      </div>
      <div className="swatches" role="radiogroup" aria-label="Your color">
        {OWL_COLORS.map((c) => {
          const whose = taken.get(c.id);
          return (
            <button
              key={c.id} type="button" role="radio" aria-checked={c.id === look.color} className="swatch" style={{ '--c': c.hex }}
              aria-label={whose ? `${c.name}, taken by ${whose}` : c.name} title={whose ? `${whose} has ${c.name}` : c.name} disabled={!!whose}
              onClick={() => wear({ color: c.id })}
            >
              {c.id === look.color ? <Icon name="check" size={18} /> : null}
            </button>
          );
        })}
      </div>
      <Button kind="main" onClick={done}>
        Done
      </Button>
    </Dialog>
  );
}
