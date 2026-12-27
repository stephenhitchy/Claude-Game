import { TICK_HZ } from '../../constants.ts';
import type { Spot } from '../chaos/maps.ts';
import type { ChaosWorld, Fighter } from '../chaos/world.ts';
import { standable } from '../ground.ts';
import { BODY_RADIUS } from '../movement.ts';
import type { Rng } from '../rng.ts';
import { EYES, sees } from '../sight.ts';

type P = readonly [x: number, y: number, z: number];
const p3 = (s: Spot): P => [s[0], s[1], s[2] ?? 0];
const { hypot, abs, max, min } = Math;
/** Upstairs is farther than it looks. */
const apart = (a: P, b: P) => hypot(a[0] - b[0], a[1] - b[1]) + abs(a[2] - b[2]) * 1.6;
const secs = (s: number) => s * TICK_HZ;

/**
 * Where everybody arrives. The places are the map's own, written down by hand and checked by `npm test`; what is decided
 * here is only which. The first time, a draw that spreads people out and shows nobody to anybody. After that, whichever
 * place is best just now, or any of the ones that are nearly as good, so that nobody can stand and wait for you.
 */
export const PLACE = {
  /** Nearer than this to somebody is no good at any price. */
  close: 6,
  /** With two people the nearest sensible place is better than the farthest: tiles to aim for, by how many are playing. */
  reach: (n: number): readonly [from: number, to: number] => (n <= 2 ? [8, 13] : n <= 4 ? [8, 16] : [9, 99]),
  far: 0.5,
  /** Being looked at on arrival, and how far away that stops mattering. */
  seen: 5,
  sight: 24,
  /** Somebody died near here a moment ago, within this far, and for how long that counts. */
  grave: 3,
  graveNear: 6,
  graveFor: secs(8),
  /** You came back here last time, or somebody else just has. */
  again: 3,
  againFor: secs(10),
  /** Something to pick up within this far. */
  armed: 1.5,
  armedNear: 9,
  /** How far below the best still counts as good. */
  slack: 2.2,
} as const;

export class Places {
  private readonly graves: Array<{ at: P; tick: number }> = [];
  private readonly used = new Map<number, number>();
  private readonly mine = new Map<number, number>();
  constructor(
    private readonly world: () => ChaosWorld,
    private readonly spots: readonly Spot[],
    private readonly rng: Rng,
  ) {}

  died(f: Fighter): void {
    this.graves.push({ at: [f.body.x, f.body.y, max(0, f.body.z)], tick: this.world().tick });
    if (this.graves.length > 12) this.graves.shift();
  }

  private open(i: number): boolean {
    const w = this.world();
    const [x, y, z] = p3(this.spots[i]!);
    return standable(w.underfoot(x, y), x, y, z, BODY_RADIUS, w.map);
  }
  private seen(a: P, b: P): boolean {
    return sees((x, y) => this.world().underfoot(x, y), [a[0], a[1], a[2] + EYES], [b[0], b[1], b[2] + EYES]);
  }

  /** Everybody's first place, all at once. */
  opening(slots: readonly number[]): Map<number, Spot> {
    const { rng, spots } = this;
    const list = spots.map((_, i) => i).filter((i) => this.open(i));
    const n = min(slots.length, list.length);
    const [, to] = PLACE.reach(n);
    const pads = this.world().supply.pads.filter((p) => !p.good);
    const walk = (i: number) => min(99, ...pads.map((p) => apart(p3(spots[i]!), [p.x, p.y, p.z])));
    const known = new Map<number, boolean>();
    const look = (a: number, b: number) => {
      const k = min(a, b) * 100 + max(a, b);
      if (!known.has(k)) known.set(k, this.seen(p3(spots[a]!), p3(spots[b]!)));
      return known.get(k)!;
    };
    let best: number[] = [];
    let top = -Infinity;
    for (let go = 0; go < 60; go++) {
      const bag = [...list];
      const pick = Array.from({ length: n }, () => bag.splice(Math.floor(rng() * bag.length), 1)[0]!);
      let near = 99;
      let watched = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        near = min(near, apart(p3(spots[pick[i]!]!), p3(spots[pick[j]!]!)));
        if (look(pick[i]!, pick[j]!)) watched++;
      }
      const walks = pick.map(walk);
      const score = min(near, 9) + (n <= 4 ? -max(0, near - to) * 0.7 : 0) - watched * 4 - (max(...walks) - min(...walks)) * 0.25;
      if (score > top) [best, top] = [pick, score];
    }
    // More people than places, which no map of ours has, is somebody else's problem.
    return new Map(slots.map((s, i) => [s, spots[best[i % best.length]!]!]));
  }

  /** The next one, for somebody who has just been out. Null if there is nowhere at all to stand. */
  again(slot: number): Spot | null {
    const w = this.world();
    const others = w.living().filter((f) => f.slot !== slot).map((f) => [f.body.x, f.body.y, f.body.z] as const);
    const [from, to] = PLACE.reach(w.fighters.size);
    const pads = w.supply.pads.filter((p) => !p.good && (p.thing >= 0 || p.left < 3));
    const scored: Array<{ i: number; n: number }> = [];
    this.spots.forEach((s, i) => {
      if (!this.open(i)) return;
      const p = p3(s);
      const gaps = others.map((o) => apart(p, o));
      const near = min(99, ...gaps);
      let n = near < PLACE.close ? (near - PLACE.close) * 4 : 0;
      n -= max(0, from - near) * 0.8 + max(0, near - to) * PLACE.far;
      if (to >= 99) n += min(near, 16) * 0.35;
      others.forEach((o, k) => gaps[k]! < PLACE.sight && this.seen(p, o) && (n -= PLACE.seen * (1 - gaps[k]! / PLACE.sight / 1.6)));
      for (const g of this.graves) if (w.tick - g.tick < PLACE.graveFor && apart(p, g.at) < PLACE.graveNear) n -= PLACE.grave * (1 - (w.tick - g.tick) / PLACE.graveFor);
      const last = w.tick - (this.used.get(i) ?? -Infinity);
      if (last < PLACE.againFor) n -= PLACE.again * (1 - last / PLACE.againFor);
      if (this.mine.get(slot) === i) n -= PLACE.again;
      for (const t of w.things.values()) {
        const d = hypot(t.x - p[0], t.y - p[1]);
        if (t.fuse > 0 && d < 4 && abs(t.z - p[2]) < 3) n -= 8;
        // On its way here, at speed.
        else if (d < 7 && abs(t.z - p[2]) < 2 && (t.vx * (p[0] - t.x) + t.vy * (p[1] - t.y)) / (d || 1) > 6) n -= 4;
      }
      for (const z of w.zones) if (abs(z.z - p[2]) < 1.5) n -= max(0, z.r + 1.5 - hypot(z.x - p[0], z.y - p[1])) * 6;
      if (pads.some((q) => apart(p, [q.x, q.y, q.z]) < PLACE.armedNear)) n += PLACE.armed;
      scored.push({ i, n });
    });
    if (!scored.length) return null;
    const top = max(...scored.map((s) => s.n));
    const good = scored.filter((s) => s.n >= top - PLACE.slack);
    const { i } = good[Math.floor(this.rng() * good.length)]!;
    this.used.set(i, w.tick);
    this.mine.set(slot, i);
    return this.spots[i]!;
  }
}
