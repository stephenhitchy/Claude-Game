import { type BirdId, BIRD_IDS } from '../../src/shared/looks.ts';
import { type WeaponId, weaponCode } from '../../src/shared/sim/chaos/weapons.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';
import type { OwlView, WorldView } from '../../src/client/net/game.ts';

/**
 * Short scripted scenes for looking at one thing at a time. The renderer gets
 * the same views and events a round would send it; only the round is missing.
 */
export interface Studio {
  owls: Array<{ bird: BirdId; color: string; hat: string }>;
  step(dt: number): { world: WorldView; events: RoundEvent[] };
}
const owl = (slot: number, x: number, y: number, more: Partial<OwlView> = {}): OwlView => ({
  slot, x, y, vx: 0, vy: 0, a: Math.PI / 4, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: true, z: 0, hp: 100, dead: 0, weapon: null, charges: 0, giant: false,
  item: null, itemCharges: 0, aim: Math.PI / 4, taunting: false, ticking: false, ...more,
});
const COLORS: Record<BirdId, string> = { mochi: 'rose', greg: 'mint', twoguys: 'amber' };
const cast = (hat = 'none') => BIRD_IDS.map((bird) => ({ bird, color: COLORS[bird], hat }));
/** Side by side across the screen, `i` from the left. */
const across = (i: number, n: number, gap = 1.9, cx = 9.2, cy = 7) => ({ x: cx + ((i - (n - 1) / 2) * gap) / Math.SQRT2, y: cy - ((i - (n - 1) / 2) * gap) / Math.SQRT2 });
const world = (owls: OwlView[], more: Partial<WorldView> = {}): WorldView => ({ owls, loot: [], taxi: null, things: [], zones: [], gravity: 1, ...more });
const kill = (p: number, o: { x: number; y: number }, anim: string, a: number, seed: number): RoundEvent => ({ k: 'kill', p, by: -1, what: 'taxi', n: 1, anim, seed, x: o.x * 100, y: o.y * 100, z: 0, a: a * 100, f: 900, line: '' });

export const STUDIO: Record<string, (arg: string) => Studio> = {
  /** Standing about, being themselves. */
  /** `idle:shades` puts a hat on everyone. */
  idle(arg) {
    return { owls: cast(arg || 'none'), step: () => ({ world: world(BIRD_IDS.map((_b, i) => owl(i, across(i, 3).x, across(i, 3).y, { combat: false }))), events: [] }) };
  },
  /** Round and round, so every angle and the turns can be seen. */
  walk() {
    let t = 0;
    return {
      owls: cast(),
      step(dt) {
        t += dt;
        return {
          world: world(BIRD_IDS.map((_b, i) => {
            const c = across(i, 3, 3.6);
            const r = 1.15;
            const w = 4.3 / r;
            const a = t * w * 0.62 + i * 2;
            return owl(i, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, { vx: -Math.sin(a) * r * w, vy: Math.cos(a) * r * w, a: a + Math.PI / 2, aim: a + Math.PI / 2, combat: false });
          })),
          events: [],
        };
      },
    };
  },
  /** One swing each, over and over, with whatever they were given. */
  attack(arg) {
    const gear = (arg || 'pan') as WeaponId;
    let t = -0.4;
    return {
      owls: cast(),
      step(dt) {
        const events: RoundEvent[] = [];
        for (const i of [0, 1, 2]) if (Math.floor((t - i * 0.25) / 1.1) !== Math.floor((t + dt - i * 0.25) / 1.1)) events.push({ k: 'swing', p: i, w: weaponCode(gear), a: 0 });
        t += dt;
        return { world: world(BIRD_IDS.map((_b, i) => owl(i, across(i, 3, 2.3).x, across(i, 3, 2.3).y, { weapon: gear === 'wing' ? null : gear, charges: 5, aim: Math.PI / 4 - 0.5 }))), events };
      },
    };
  },
  /** A slap, a frying pan, then something with wheels. */
  damage() {
    let t = 0;
    const blows = [[0.7, 9, 3, 'slap'], [1.9, 30, 9, 'clang'], [3.2, 48, 13, 'vehicle']] as const;
    const body = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
    return {
      owls: cast(),
      step(dt) {
        const events: RoundEvent[] = [];
        for (const [at, d, f, m] of blows) if (t < at && t + dt >= at) for (const i of [0, 1, 2]) {
          const c = across(i, 3, 2.3);
          events.push({ k: 'hit', p: i, by: -1, d, m, x: (c.x + body[i]!.x) * 100, y: (c.y + body[i]!.y) * 100, z: 0, a: -78, f: f * 100 });
          Object.assign(body[i]!, { vx: f * 0.22, vy: -f * 0.22, vz: f > 6 ? f * 0.5 : 0 });
        }
        t += dt;
        for (const b of body) {
          b.vz -= 22 * dt;
          b.z = Math.max(0, b.z + b.vz * dt);
          const k = Math.exp(-dt * (b.z > 0 ? 0.6 : 7));
          b.vx = b.vx * k - b.x * dt * 6;
          b.vy = b.vy * k - b.y * dt * 6;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        }
        const hp = t < 0.7 ? 100 : t < 1.9 ? 91 : t < 3.2 ? 61 : 13;
        return { world: world(BIRD_IDS.map((_b, i) => owl(i, across(i, 3, 2.3).x + body[i]!.x, across(i, 3, 2.3).y + body[i]!.y, { z: body[i]!.z, hp, stun: body[i]!.z > 0 }))), events };
      },
    };
  },
  /** `deaths:pancake,skeleton,soul` plays one ending per bird. */
  deaths(arg) {
    const anims = (arg || 'timber,timber,timber').split(',');
    let t = 0;
    return {
      owls: cast(),
      step(dt) {
        const events: RoundEvent[] = [];
        const at = [0.8, 1.1, 1.4];
        anims.forEach((anim, i) => {
          if (t < at[i]! && t + dt >= at[i]!) events.push(kill(i, across(i, 3, 2.6), anim, -Math.PI / 4 + 0.6, 1 + i));
        });
        t += dt;
        return { world: world(BIRD_IDS.map((_b, i) => owl(i, across(i, 3, 2.6).x, across(i, 3, 2.6).y, { dead: t > at[i]! ? 2 : 0, combat: false }))), events };
      },
    };
  },
};
