/** Film-only blocking for the Phase B review. Set starting positions and
 * equipment once, then drive ordinary inputs through a real free-for-all. */
import { S, T } from '../../src/shared/sim/chaos/lantern.ts';
import { weapon, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';

export const TAKES = {
  creek: { name: 'Moon Creek   /   Under the blue shelf', seconds: 3.4, still: 0.53 },
  stair: { name: 'West stair   /   Two flights to the Lookout', seconds: 4.6, still: 2.13 },
  bell: { name: 'Coral bell   /   Hold jump, then steer', seconds: 4.4, still: 2.93 },
  drop: { name: 'South span   /   Drop into a duel', seconds: 3.2, still: 1.53 },
};
const NORTH = -Math.PI / 2;

export function lanternTake(key: string) {
  if (!Object.hasOwn(TAKES, key)) throw new Error('Unknown Lantern Bend take ' + key);
  const slots = key === 'drop' ? [0, 1, 2] : [0, 1];
  const round = new FreeForAll({ slots, seed: 7, map: 'lantern', humor: 'clean' });
  const owl = (slot: number) => round.world.fighters.get(slot)!;
  const put = (slot: number, x: number, y: number, z: number, aim: number, gear?: WeaponId) => {
    const f = owl(slot);
    Object.assign(f.body, { x, y, z, floor: z, a: aim });
    f.peak = f.stood = z;
    f.aim = aim;
    f.safe = 0;
    if (gear) f.hand = { id: gear, charges: weapon(gear).charges, mut: 'none' };
  };
  // Keep an opponent out of the movement shots. The two duelists turn and
  // fire at each other's moving positions while our viewpoint leaves the bridge.
  if (key !== 'drop') put(1, 50, 41, 0, NORTH);
  if (key === 'creek') put(0, 22, 25.4, 0, 0, 'magnum');
  if (key === 'stair') put(0, 7.5, 38.7, 0, NORTH);
  if (key === 'bell') put(0, 39.3, 21.5, S, NORTH);
  if (key === 'drop') {
    put(0, 23.2, 29, T, NORTH, 'bat');
    put(1, 18.2, 19.7, 0, 0, 'magnum');
    put(2, 24.2, 19.7, 0, Math.PI, 'magnum');
  }
  const me = owl(0).body;
  let turn = 0, bounced = false;
  const walk = (x: number, y: number, aim: number): Input => {
    const dx = x - me.x, dy = y - me.y, d = Math.max(0.5, Math.hypot(dx, dy));
    return { x: dx / d, y: dy / d, dash: false, aim };
  };
  function inputs(): Map<number, Input> {
    const t = round.tickCount;
    const keys = new Map<number, Input>();
    if (key === 'creek') keys.set(0, walk(38, 25.4, 0));
    if (key === 'stair') {
      if (!turn && me.y <= 30.65) turn++;
      if (turn === 1 && me.x >= 12.28) turn++;
      keys.set(0, !turn ? walk(7.5, 30.5, NORTH) : turn === 1 ? walk(12.5, 30.5, 0) : walk(12.5, 22.8, NORTH));
    }
    if (key === 'bell') {
      if (me.vz > 15) bounced = true;
      if (bounced) keys.set(0, walk(39.3, 11, NORTH));
      else keys.set(0, { ...walk(39.3, 17.6, NORTH), buttons: t >= 34 ? BUTTON.jump : 0 });
    }
    if (key === 'drop') {
      keys.set(0, walk(22.4, 21.1, NORTH));
      for (const i of [1, 2]) {
        const f = owl(i).body, g = owl(3 - i).body;
        const aim = Math.atan2(g.y - f.y, g.x - f.x);
        keys.set(i, { x: 0, y: 0, aim, dash: false, buttons: t % 44 === (i === 1 ? 21 : 11) ? BUTTON.attack : 0 });
      }
    }
    return keys;
  }
  return { round, slots, inputs };
}
