import type { Rng } from '../rng.ts';
import type { ChaosSettings } from './settings.ts';
import { SHOW_IDS } from './shows.ts';
import type { ChaosWorld } from './world.ts';

/**
 * What a Mystery Button can do. Each outcome only nudges the shared world
 * (drops something, changes gravity, opens a hydrant) and lets the physics
 * decide who suffers. The same list supplies random street events.
 */
export interface Oddity {
  /** Shown on the banner. */
  title: string;
  weight: number;
  /** Aimed at the presser. More likely as the malfunction setting rises. */
  backfire?: boolean;
  /** Can happen with nobody pressing anything. */
  street?: boolean;
  run(w: ChaosWorld, slot: number, cause: number): void;
}

export const ODDITIES = {
  duckRain: {
    title: 'It is raining ducks',
    weight: 10,
    street: true,
    run(w, _slot, cause) {
      for (let i = 0; i < 6; i++) {
        const d = w.spawn('duck', 1 + w.rng() * (w.map.w - 2), 1 + w.rng() * (w.map.d - 2), 9 + i * 2.2, cause);
        if (d) d.fuse = 2.3 + i * 0.28;
      }
    },
  },
  fridge: {
    title: 'Special delivery',
    weight: 10,
    street: true,
    run(w, slot, cause) {
      // Over somebody's head. Look up, or at least look at your shadow.
      const crowd = w.living().filter((f) => f.slot !== slot);
      const f = crowd[Math.floor(w.rng() * crowd.length)] ?? w.living()[0];
      w.spawn('fridge', f ? f.body.x + f.body.vx * 0.6 : w.map.w / 2, f ? f.body.y + f.body.vy * 0.6 : w.map.d / 2, 17, cause);
    },
  },
  floaty: {
    title: 'Gravity is on a break',
    weight: 8,
    street: true,
    run(w) {
      w.floaty = { scale: 0.32, left: 8 };
      for (const f of w.living()) if (f.safe <= 0) f.body.vz = Math.max(f.body.vz, 4.5);
      for (const t of w.things.values()) if (!t.fixed && !t.drive) t.vz = 3 + w.rng() * 3;
    },
  },
  shuffle: {
    title: 'Everybody trade places',
    weight: 7,
    run(w) {
      const crowd = w.living();
      const spots = crowd.map((f) => ({ x: f.body.x, y: f.body.y, z: f.body.z, floor: f.body.floor }));
      crowd.forEach((f, i) => {
        const to = spots[(i + 1) % spots.length]!;
        w.emit({ k: 'fx', id: 'poof', x: Math.round(f.body.x * 100), y: Math.round(f.body.y * 100) });
        Object.assign(f.body, to);
        f.body.vx = f.body.vy = 0;
      });
    },
  },
  rushHour: {
    title: 'Rush hour',
    weight: 8,
    street: true,
    run(w, _slot, cause) {
      w.taxiRush = 4;
      w.taxiIn = 0;
      w.rushCause = cause;
    },
  },
  plumbing: {
    title: 'The plumbing has opinions',
    weight: 8,
    street: true,
    run(w, _slot, cause) {
      for (const t of [...w.things.values()]) if (t.kind === 'hydrant' && !t.broken) w.punish(t, 999, cause);
      // And every manhole, which is where most of it goes.
      w.block.unplug(cause);
      const [x, y, z = 0] = w.map.holes[0]!;
      w.addZone('geyser', x, y, 0.8, 6, cause, z);
      w.addZone('puddle', x, y, 1.5, 14, cause, z);
    },
  },
  raccoons: {
    title: 'Release the raccoons',
    weight: 9,
    street: true,
    run(w, _slot, cause) {
      for (let i = 0; i < 3; i++) {
        const spot = w.freeSpot(0.4, 3);
        if (spot) w.release(spot[0], spot[1], cause);
      }
    },
  },
  magnet: {
    title: 'You are now magnetic',
    weight: 8,
    backfire: true,
    run(w, slot, cause) {
      w.magnet = { slot, left: 2.6, cause };
    },
  },
  showtime: {
    title: 'That one was not for you',
    weight: 9,
    run(w, _slot, cause) {
      if (w.shows.now) return;
      const ids = SHOW_IDS;
      w.shows.start(ids[Math.floor(w.rng() * ids.length)]!, cause);
    },
  },
  selfDestruct: {
    title: 'That was the self-destruct button',
    weight: 7,
    backfire: true,
    run(w, slot, cause) {
      const f = w.fighters.get(slot);
      if (!f) return;
      // Two and a half seconds is plenty of time to visit a friend.
      f.ticking = 2.5;
      f.tickingCause = cause;
      f.decision = 'pressing a self-destruct button';
    },
  },
} as const satisfies Record<string, Oddity>;
export type OddityId = keyof typeof ODDITIES;

export function pickOddity(rng: Rng, chaos: ChaosSettings, pressed: boolean, off: readonly string[] = []): OddityId {
  const ids = Object.keys(ODDITIES) as OddityId[];
  const odds = (id: OddityId): number => {
    const o: Oddity = ODDITIES[id];
    // Six of something the host has switched off is not a loophole.
    if (id === 'duckRain' && off.includes('duck')) return 0;
    if (!pressed) return o.street ? o.weight : 0;
    return o.backfire ? o.weight * chaos.malfunction * 5 : o.weight;
  };
  let roll = rng() * ids.reduce((n, id) => n + odds(id), 0);
  return ids.find((id) => (roll -= odds(id)) < 0) ?? 'fridge';
}
