import type { BirdId } from '../looks.ts';
import { TICK_DT } from '../constants.ts';
import { busy, type Input } from './movement.ts';

/** On the pavement outside The Roost, off the road. Close enough to talk, far enough to swing. */
export const DOORSTEP: ReadonlyArray<readonly [number, number]> = [
  [2.9, 2.8], [1.8, 3.6], [4.3, 2.2], [3, 3.95], [4.3, 3.4], [1.8, 2.4], [4.5, 4.6], [2.2, 4.8],
];

/** `face` is a heading as drawn: 0 looks at the road, PI/4 straight at the audience. */
export interface Home {
  x: number;
  y: number;
  face: number;
}
/**
 * Where each owl waits when nobody is steering it. Close enough together to
 * be a crowd, and each beside the thing it has business with.
 */
export const HOMES: Record<BirdId, Home> = {
  // First in the queue. Has been since nine.
  greg: { x: 2.35, y: 2.75, face: 1.25 },
  // Sitting on the kerb with her feet in the road.
  mochi: { x: 1.9, y: 4.72, face: 0.35 },
  // One lamp post, leant on properly.
  vex: { x: 3.9, y: 4.07, face: 0.62 },
  // Between the pizza and the table.
  tony: { x: 4.72, y: 2.15, face: 0.55 },
  // The wall outside the hotel. It is a good one.
  kevin: { x: 0.72, y: 3.35, face: -Math.PI / 2 },
  twoguys: { x: 3.55, y: 2.95, face: 0.95 },
  win98: { x: 5.5, y: 4.35, face: 0.95 },
  // Behind the bushes, where he cannot be seen.
  pablo: { x: 6.35, y: 1.98, face: 0.5 },
};

/** The first of a kind gets the good spot. Anyone else dressed the same stands on the pavement. */
export function homeOf(slot: number, players: ReadonlyArray<{ slot: number; look: { bird: BirdId } }>): Home & { own: boolean } {
  const me = players.find((p) => p.slot === slot);
  const first = me && players.find((p) => p.look.bird === me.look.bird);
  if (me && first?.slot === slot) return { ...HOMES[me.look.bird], own: true };
  const [x, y] = DOORSTEP[slot % DOORSTEP.length]!;
  return { x, y, face: Math.PI / 4, own: false };
}

const PATIENCE = 5;
const STROLL = 0.62;

/**
 * Walks an owl back to its place once nobody has touched the controls for a
 * while, so a lobby where people are off finding their friends still looks
 * like somewhere. It only ever presses the same buttons a player could.
 */
export class Homing {
  private idle = 0;
  private stuck = 0;
  private detour = 0;
  private side = 1;
  private last = { x: 0, y: 0 };

  /** `ready` skips the wait, for bots. */
  constructor(private readonly wait = PATIENCE) {}

  steer(real: Input, me: { x: number; y: number; stun: boolean; dead: number } | null, home: Home): Input {
    if (busy(real)) {
      this.idle = 0;
      return real;
    }
    this.idle += TICK_DT;
    if (!me || this.idle < this.wait || me.stun || me.dead > 0) return real;
    const [dx, dy] = [home.x - me.x, home.y - me.y];
    const d = Math.hypot(dx, dy);
    if (d < 0.1) return real;
    const moved = Math.hypot(me.x - this.last.x, me.y - this.last.y);
    this.last = { x: me.x, y: me.y };
    this.stuck = moved < 0.02 ? this.stuck + TICK_DT : 0;
    if (this.stuck > 0.35 && this.detour <= 0) {
      // Something is in the way. Go round it, and try the other side next time.
      this.detour = 0.75;
      this.side = -this.side;
      this.stuck = 0;
    }
    this.detour -= TICK_DT;
    const a = Math.atan2(dy, dx) + (this.detour > 0 ? this.side * 1.25 : 0);
    const v = Math.min(STROLL, 0.16 + d * 1.1);
    return { ...real, x: Math.cos(a) * v, y: Math.sin(a) * v, aim: a };
  }
}
