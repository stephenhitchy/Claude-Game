import { LocalRound } from '../../src/client/net/local.ts';
import { Hangout } from '../../src/shared/sim/hangout.ts';
import { type BirdId, BIRD_IDS } from '../../src/shared/looks.ts';
import { type WeaponId, weaponCode } from '../../src/shared/sim/chaos/weapons.ts';
import type { KillEvent, RoundEvent } from '../../src/shared/sim/round.ts';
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
const COLORS: Record<BirdId, string> = { mochi: 'rose', greg: 'mint', twoguys: 'amber', tony: 'sky', vex: 'lime', kevin: 'tomato', win98: 'amber', pablo: 'mint' };
/** Who is on. `slip@tony,vex,kevin` asks for three in particular. */
let CAST: readonly BirdId[] = ['mochi', 'greg', 'twoguys'];
export function hire(names?: string): void {
  const asked = (names ?? '').split(',').filter((n): n is BirdId => (BIRD_IDS as readonly string[]).includes(n));
  if (asked.length) CAST = asked;
}
const cast = (hat = 'none') => CAST.map((bird) => ({ bird, color: COLORS[bird], hat }));
/** Side by side across the screen, `i` from the left. */
const across = (i: number, n: number, gap = 1.9, cx = 9.2, cy = 7) => ({ x: cx + ((i - (n - 1) / 2) * gap) / Math.SQRT2, y: cy - ((i - (n - 1) / 2) * gap) / Math.SQRT2 });
const world = (owls: OwlView[], more: Partial<WorldView> = {}): WorldView => ({ owls, loot: [], taxi: null, things: [], zones: [], gravity: 1, ...more });
const kill = (p: number, o: { x: number; y: number }, anim: string, a: number, seed: number): RoundEvent => ({ k: 'kill', p, by: -1, what: 'taxi', n: 1, anim, seed, x: o.x * 100, y: o.y * 100, z: 0, a: a * 100, f: 900, line: '' });

export const STUDIO: Record<string, (arg: string) => Studio> = {
  /** Standing about, being themselves. */
  /** `idle:shades` puts a hat on everyone. */
  idle(arg) {
    return { owls: cast(arg || 'none'), step: () => ({ world: world(CAST.map((_b, i) => owl(i, across(i, CAST.length).x, across(i, CAST.length).y, { combat: false }))), events: [] }) };
  },
  /** Round and round, so every angle and the turns can be seen. */
  walk() {
    let t = 0;
    return {
      owls: cast(),
      step(dt) {
        t += dt;
        return {
          world: world(CAST.map((_b, i) => {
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
  /** The same money for nobody: from broke to unbearable, on the move. */
  rich() {
    const worth = [0, 3, 6, 10, 16, 24, 36, 60];
    let t = 0;
    return {
      owls: cast(),
      step(dt) {
        t += dt;
        return {
          world: world(CAST.map((_b, i) => {
            const c = across(i, CAST.length);
            const go = Math.sin(t * 2.2 + i);
            // Halfway through, somebody robs all of them.
            return owl(i, c.x + go * 0.5, c.y - go * 0.5, { vx: Math.cos(t * 2.2 + i) * 1.1, vy: -Math.cos(t * 2.2 + i) * 1.1, a: -Math.PI * 0.75, aim: -Math.PI * 0.75, combat: false, score: worth[t > 2 ? (i + 4) % 8 : i]! });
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
        return { world: world(CAST.map((_b, i) => owl(i, across(i, 3, 2.3).x, across(i, 3, 2.3).y, { weapon: gear === 'wing' ? null : gear, charges: 5, aim: Math.PI / 4 - 0.5 }))), events };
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
        return { world: world(CAST.map((_b, i) => owl(i, across(i, 3, 2.3).x + body[i]!.x, across(i, 3, 2.3).y + body[i]!.y, { z: body[i]!.z, hp, stun: body[i]!.z > 0 }))), events };
      },
    };
  },
  /** A banana peel each. */
  slip() {
    let t = 0;
    return {
      owls: cast(),
      step(dt) {
        const events: RoundEvent[] = [];
        const at = [0.7, 0.95, 1.2];
        for (const i of [0, 1, 2]) if (t < at[i]! && t + dt >= at[i]!) events.push({ k: 'slip', p: i });
        t += dt;
        return {
          world: world(CAST.map((_b, i) => {
            const c = across(i, 3, 2.8);
            const q = t - at[i]!;
            // Arrives at a run, leaves on its back.
            const d = q < 0 ? q * 4.6 : 1.1 * (1 - Math.exp(-q * 3.4));
            const v = q < 0 ? 4.6 : 3.7 * Math.exp(-q * 3.4);
            return owl(i, c.x + d * 0.78, c.y + d * 0.62, { vx: v * 0.78, vy: v * 0.62, a: 0.67, aim: 0.67, stun: q > 0 && q < 1.15, combat: false });
          })),
          events,
        };
      },
    };
  },
  /** Batted into the air, and back down. */
  launch() {
    let t = 0;
    const at = 0.7;
    return {
      owls: cast(),
      step(dt) {
        const events: RoundEvent[] = [];
        if (t < at && t + dt >= at) for (const i of [0, 1, 2]) events.push({ k: 'hit', p: i, by: -1, d: 34, m: 'crack', x: across(i, 3, 2.9).x * 100, y: across(i, 3, 2.9).y * 100, z: 0, a: 30, f: 1400 });
        t += dt;
        const q = Math.max(0, t - at);
        const z = Math.max(0, 9.5 * q - 11 * q * q);
        return {
          world: world(CAST.map((_b, i) => {
            const c = across(i, 3, 2.9);
            const d = 2.6 * (1 - Math.exp(-q * 1.7)) - 1;
            const v = q > 0 ? 4.4 * Math.exp(-q * 1.7) : 0;
            return owl(i, c.x + d * 0.72, c.y + d * 0.69, { vx: v * 0.72, vy: v * 0.69, z, stun: q > 0 && q < 1.7, hp: q > 0 ? 66 : 100, combat: false });
          })),
          events,
        };
      },
    };
  },
  /** What everything is worth, cheapest first. Someone walks off with the last one. */
  loot() {
    let t = 0;
    const worth = [1, 1, 2, 3, 3, 4, 5, 7, 12];
    return {
      owls: cast(),
      step(dt) {
        const c = across(8, 9, 1.35);
        const events: RoundEvent[] = t < 1.4 && t + dt >= 1.4 ? [{ k: 'grab', p: 0, id: 8, v: 12 }] : [];
        t += dt;
        const loot = worth.map((v, i) => [i, across(i, 9, 1.35).x * 100, across(i, 9, 1.35).y * 100, v] as [number, number, number, number]).filter((l) => l[0] !== 8 || t < 1.4);
        return { world: world([owl(0, c.x + 0.7, c.y + 0.7, { combat: false })], { loot }), events };
      },
    };
  },
  /** `ring:10@tony,vex` A ring lands, one owl holds it, another objects, the first gets it back. */
  ring(arg) {
    const v = Number(arg) || 5;
    let t = 0;
    let p = 0;
    const [cx, cy] = [9.2, 7];
    return {
      owls: cast(),
      step(dt) {
        const was = t;
        t += dt;
        const near = (from: number, to: number, a: number) => {
          const k = Math.max(0, Math.min(1, (t - from) / 0.6)) - Math.max(0, Math.min(1, (t - to) / 0.5));
          const d = 3.4 - 2.6 * k;
          return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d };
        };
        const state = t < 1.4 ? 0 : t < 2 ? 1 : t < 3.2 ? 2 : t < 4.2 ? 3 : 2;
        if (state === 2) p = Math.min(100, p + dt * 44);
        const events: RoundEvent[] = [];
        if (was < 6 && t >= 6) events.push({ k: 'capture', id: 1, p: 0, v, x: cx * 100, y: cy * 100 });
        const one = near(1.5, 99, 0.9);
        const two = near(2.7, 4.1, -2.2);
        const three = near(2.9, 4.0, 2.7);
        const face = (o: { x: number; y: number }) => Math.atan2(cy - o.y, cx - o.x);
        return {
          world: world([one, two, three].map((o, i) => owl(i, o.x, o.y, { a: face(o), aim: face(o), combat: false })), { prize: t < 6 ? [1, cx * 100, cy * 100, v, t > 2 ? 0 : -1, p, state, Math.max(0, 1.4 - t) * 1000] : null }),
          events,
        };
      },
    };
  },
  /** Look up: a duck, some worried neighbours, and then something worth marking out of ten. */
  judges() {
    let t = 0;
    return {
      owls: cast(),
      step(dt) {
        const events: RoundEvent[] = [];
        const at = (when: number) => t < when && t + dt >= when;
        if (at(1.2)) events.push({ k: 'boom', x: 1080, y: 330, r: 200, t: 27 });
        if (at(4)) events.push({ ...(kill(0, { x: 10.6, y: 3 }, 'horizon', -0.6, 3) as KillEvent), n: 6, f: 3000 });
        t += dt;
        return { world: world([owl(0, 10.6, 3, { combat: false, dead: t > 4 ? 2 : 0 }), owl(1, 12.4, 3.6, { combat: false })]), events };
      },
    };
  },
  /** `door@tony` Somebody would like to go in. The real rules, and a very small plan. */
  door() {
    const h = new Hangout({ slots: CAST.map((_b, i) => i), seed: 5 });
    h.world.taxiIn = Infinity;
    const spot = (i: number) => ({ x: 2.9 + (i - (CAST.length - 1) / 2) * 1.0, y: 1.9 + Math.abs(i - (CAST.length - 1) / 2) * 0.5 });
    CAST.forEach((_b, i) => Object.assign(h.world.fighters.get(i)!.body, { x: spot(i).x, y: 4.6 }));
    const r = new LocalRound(h, (view) => new Map(view.p.map(([slot, x, y]) => {
      const to = spot(slot);
      const [dx, dy] = [to.x - x / 100, to.y - y / 100];
      const d = Math.hypot(dx, dy);
      const go = d > 0.15 && h.tickCount < 80 ? 0.8 / d : 0;
      return [slot, { x: dx * go, y: dy * go, dash: false, aim: -Math.PI / 2 }];
    })));
    return { owls: cast(), step: (dt) => r.step(dt) };
  },
  /** One duck. */
  boom() {
    let t = 0;
    return {
      owls: cast(),
      step(dt) {
        const events: RoundEvent[] = [];
        if (t < 0.6 && t + dt >= 0.6) events.push({ k: 'boom', x: 920, y: 700, r: 270, t: 27 });
        t += dt;
        return { world: world([owl(0, 5.2, 6.6, { combat: false }), owl(1, 9, 11, { combat: false }), owl(2, 13.4, 7.2, { combat: false })]), events };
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
        return { world: world(CAST.map((_b, i) => owl(i, across(i, 3, 2.6).x, across(i, 3, 2.6).y, { dead: t > at[i]! ? 2 : 0, combat: false }))), events };
      },
    };
  },
};
