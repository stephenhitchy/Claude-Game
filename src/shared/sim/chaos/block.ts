import { TICK_DT } from '../../constants.ts';
import { BODY_RADIUS } from '../movement.ts';
import { NOBODY } from './causes.ts';
import type { Spot } from './maps.ts';
import type { ThingKind } from './things.ts';
import type { ChaosWorld, Fighter, Thing, Zone } from './world.ts';

const DT = TICK_DT;
const { cos, sin, hypot, max, min, atan2, abs } = Math;
const c100 = (n: number) => Math.round(n * 100);

/** How much noise it takes, how fast it is forgiven, and how long after the light goes on. */
const PATIENCE = 11;
const FORGIVES = 0.55;
const RAISED = 0.9;
/** Where the first floor is. */
const SILL = 3.1;
/** What people keep by the window, and how often it is that. */
const TO_HAND: ReadonlyArray<readonly [ThingKind, number]> = [['boot', 10], ['pot', 8], ['toaster', 4], ['fridge', 1.4], ['piano', 1]];
const HOLE = 0.55;
const BURNS_FOR = 5;
/** Fires at once. Past this the street stops catching. */
const FIRES = 5;

/**
 * The block has opinions. People live over the shops. Things that burn, burn;
 * things made of metal carry current; the manholes are all the same sewer; and
 * nobody has emptied that dumpster since spring. None of it is scripted: every
 * rule here is about a property, and any object with it will do.
 */
export class Block {
  /** How loud it has been, where, and whose fault that is. */
  private din = 0;
  private loud = { x: 0, y: 0, cause: NOBODY };
  private threw: { left: number; n: number; x: number; y: number; cause: number } | null = null;
  private readonly open = new Set<number>();
  /** Owls who have just been down there, and when they may go again. */
  private readonly damp = new Map<number, number>();

  constructor(private readonly world: ChaosWorld) {}

  step(): void {
    this.listen();
    this.sewer();
    if (this.world.tick % 6 === 0) this.spread();
    if (this.world.tick % 5 === 0) this.conduct();
  }

  /* ---------- the neighbours ---------- */

  /** Something was loud. It matters less the farther it is from anybody's bedroom. */
  noise(x: number, y: number, n: number, cause: number): void {
    this.world.machines?.works.scrap.heard(x, y, n, cause);
    this.din += n * max(0.2, min(1, 1.25 - min(x, y) * 0.075));
    // Whoever was loudest last gets the blame, which is how it works.
    if (n >= 1 || this.loud.cause === NOBODY) this.loud = { x, y, cause };
  }
  private listen(): void {
    const { world, threw } = this;
    this.din = max(0, this.din - FORGIVES * DT);
    if (threw) {
      threw.left -= DT;
      if (threw.left > 0) return;
      this.toss(threw.x, threw.y, threw.cause);
      if (--threw.n > 0) threw.left = 0.45;
      else this.threw = null;
      return;
    }
    if (this.din < PATIENCE) return;
    const { x, y, cause } = this.loud;
    const n = this.din > PATIENCE * 1.6 ? 3 : 1 + Math.floor(world.rng() * 2);
    this.din = 0;
    const by = world.fighters.get(world.causes.credit(cause));
    if (by) by.stats.complaints++;
    this.threw = { left: RAISED, n, x, y, cause: world.note('event', 'neighbour', NOBODY, cause) };
    const from = this.sill(x, y);
    world.emit({ k: 'window', s: 0, x: c100(from.x), y: c100(from.y) });
  }
  /** The nearest window with somebody at it: along the shops, or along the left-hand wall. */
  private sill(x: number, y: number): { x: number; y: number } {
    const { map } = this.world;
    return x < y && x < 6 ? { x: 0.35, y: max(1, min(map.d - 1, y)) } : { x: max(1, min(map.w - 1, x)), y: 0.35 };
  }
  private toss(x: number, y: number, cause: number): void {
    const { world } = this;
    let roll = world.rng() * TO_HAND.reduce((n, [, w]) => n + w, 0);
    const kind = TO_HAND.find(([, w]) => (roll -= w) < 0)?.[0] ?? 'boot';
    // At whoever is nearest the noise. They are not good shots.
    const at = world.closest(x, y)?.body ?? { x, y, z: 0, vx: 0, vy: 0 };
    const from = this.sill(at.x, at.y);
    const t = world.spawn(kind, from.x, from.y, SILL, cause);
    if (!t) return;
    const [dx, dy] = [at.x + at.vx * 0.3 + (world.rng() - 0.5) * 1.2 - from.x, at.y + at.vy * 0.3 + (world.rng() - 0.5) * 1.2 - from.y];
    // Up a bit, and however hard it takes to land there.
    const up = 3;
    const g = world.gravity;
    const air = (up + Math.sqrt(up * up + 2 * g * max(0.2, SILL - at.z))) / g;
    const v = min(16, hypot(dx, dy) / air);
    const a = atan2(dy, dx);
    t.vx = cos(a) * v;
    t.vy = sin(a) * v;
    t.vz = up;
    world.emit({ k: 'window', s: 1, x: c100(from.x), y: c100(from.y) });
  }

  /* ---------- the sewer ---------- */

  /** A bang, or anything else that lifts a lid. */
  jolt(x: number, y: number, r: number, cause: number): void {
    this.world.map.holes.forEach(([hx, hy], i) => {
      if (!this.open.has(i) && hypot(hx - x, hy - y) < r + 0.4) this.uncover(i, cause);
    });
  }
  uncover(i: number, cause: number): void {
    if (this.open.has(i)) return;
    this.open.add(i);
    const { world } = this;
    const [x, y, z = 0] = world.map.holes[i]!;
    world.addZone('hole', x, y, HOLE, Infinity, cause, z);
    const lid = world.spawn('lid', x, y, z + 0.3, world.note('break', 'lid', NOBODY, cause));
    if (!lid) return;
    const a = world.rng() * Math.PI * 2;
    Object.assign(lid, { vx: cos(a) * 9, vy: sin(a) * 9, vz: 9, dirty: true });
  }
  /** Every manhole, off at once. */
  unplug(cause: number): void {
    this.world.map.holes.forEach((_, i) => this.uncover(i, cause));
  }
  private sewer(): void {
    const { world } = this;
    if (!this.open.size) return;
    for (const z of world.zones) {
      if (z.kind !== 'hole') continue;
      for (const f of world.living()) {
        if (f.safe > 0 || abs(f.body.z - z.z) > 0.05 || !!world.tethers.tied(f.slot) || (this.damp.get(f.slot) ?? 0) > world.tick || hypot(f.body.x - z.x, f.body.y - z.y) > z.r * 0.8) continue;
        this.swallow(f, z);
      }
      for (const t of world.things.values()) {
        if (t.fixed || t.drive || t.held >= 0 || t.spec.mass > 4 || abs(t.z - z.z) > 0.1 || t.kind === 'lid' || t.cool > 0 || hypot(t.x - z.x, t.y - z.y) > z.r * 0.8) continue;
        const [x, y, up = 0] = this.elsewhere(z);
        const a = world.rng() * Math.PI * 2;
        Object.assign(t, { x, y, z: up + 0.1, floor: up, vx: cos(a) * 4, vy: sin(a) * 4, vz: 13, cool: 0.8, dirty: true });
        world.emit({ k: 'spray', x: c100(x), y: c100(y) });
      }
    }
  }
  private elsewhere(z: Pick<Zone, 'x' | 'y' | 'cause'>): Spot {
    const { world } = this;
    const all = world.map.holes;
    const here = all.findIndex(([x, y]) => hypot(x - z.x, y - z.y) < 0.2);
    // Anywhere but back up the same one. From over the railing, anywhere.
    const i = here < 0 ? Math.floor(world.rng() * all.length) : (here + 1 + Math.floor(world.rng() * (all.length - 1))) % all.length;
    // Coming up where there is still a lid is the lid's problem.
    this.uncover(i, z.cause);
    return all[i]!;
  }
  /** Fell off the street and into the plumbing. Comes up wherever that comes up. */
  wash(f: Fighter, cause: number): void {
    const { x, y } = f.body;
    this.swallow(f, { x, y, cause }, 0);
  }
  private swallow(f: Fighter, z: Pick<Zone, 'x' | 'y' | 'cause'>, sting = 6): void {
    const { world } = this;
    const b = f.body;
    world.emit({ k: 'fx', id: 'gulp', x: c100(z.x), y: c100(z.y) });
    const [x, y, up = 0] = this.elsewhere(z);
    const cause = world.note('spray', 'hole', NOBODY, world.causes.get(f.thrown) ? f.thrown : z.cause, 'owl', f.slot);
    this.damp.set(f.slot, world.tick + 45);
    const a = world.rng() * Math.PI * 2;
    Object.assign(b, { x, y, z: up + 0.05, vx: cos(a) * 3.4, vy: sin(a) * 3.4, vz: 13, dash: 0, floor: up, hop: false });
    f.trail = [];
    f.stats.sewers++;
    f.decision = 'not looking where the road was';
    if (!sting) Object.assign(b, { vz: 15.5, stun: 0.45 });
    else world.hurt(f, { amount: sting, kind: 'object', cause, dx: cos(a), dy: sin(a), knock: 0, lift: 17, stun: 0.45, key: 'hole' });
    world.emit({ k: 'spray', x: c100(x), y: c100(y) });
  }

  /* ---------- fire ---------- */

  ignite(t: Thing, cause: number): void {
    if (!t.spec.burns || t.burn > 0 || t.broken || t.held >= 0) return;
    t.burn = BURNS_FOR;
    t.dirty = true;
    t.scorch = this.world.note('burn', 'fire', NOBODY, cause);
  }
  /** Things on fire touch other things. Water disagrees. */
  private spread(): void {
    const { world } = this;
    const wet = (x: number, y: number, h: number) => world.zones.some((z) => (z.kind === 'puddle' || z.kind === 'geyser') && Math.abs(z.z - h) < 0.4 && hypot(z.x - x, z.y - y) < z.r + 0.2);
    const step = DT * 6;
    for (const z of world.zones) {
      if (z.kind !== 'fire') continue;
      for (const t of world.things.values()) if (Math.abs(t.z - z.z) < 0.6 && t.spec.burns && world.near(t, z.x, z.y, z.r) && world.rng() < 0.3) this.ignite(t, z.cause);
    }
    for (const t of [...world.things.values()]) {
      if (t.burn <= 0) continue;
      t.burn -= step;
      if (wet(t.x, t.y, t.z)) {
        t.burn = 0;
        t.dirty = true;
        world.emit({ k: 'fx', id: 'steam', x: c100(t.x), y: c100(t.y) });
        continue;
      }
      if (t.burn <= 0) t.dirty = true;
      for (const o of world.things.values()) if (o !== t && o.spec.burns && o.burn <= 0 && Math.abs(o.z - t.z) < 1 && hypot(o.x - t.x, o.y - t.y) < t.spec.radius + o.spec.radius + 0.25 && world.rng() < 0.12) this.ignite(o, t.scorch);
      for (const f of world.living()) {
        if (Math.abs(f.body.z - t.z) > 1 || !world.near(t, f.body.x, f.body.y, BODY_RADIUS + 0.12)) continue;
        world.hurt(f, { amount: 9, kind: 'burn', cause: world.note('burn', 'fire', NOBODY, t.scorch), dx: f.body.x - t.x || 0.01, dy: f.body.y - t.y, knock: 5, lift: 3, stun: 0, key: 'burn' });
      }
      const { x, y, z, scorch, kind } = t;
      world.punish(t, 11 * step, scorch);
      const gone = !world.things.has(t.id) || t.broken;
      // What is left of it keeps burning where it stood.
      if (gone && kind !== 'boot' && world.zones.filter((q) => q.kind === 'fire').length < FIRES) world.addZone('fire', x, y, 0.8, 3.2, scorch, z);
    }
  }

  /* ---------- electricity ---------- */

  private conduct(): void {
    const { world } = this;
    const hot = world.zones.filter((z) => z.live && (z.kind === 'sparks' || z.kind === 'puddle'));
    for (const t of world.things.values()) {
      if (!t.spec.metal || t.drive) continue;
      const z = hot.find((h) => Math.abs(h.z - t.z) < 0.5 && world.near(t, h.x, h.y, h.r - 0.05));
      // The lamp that is sparking is not a victim of itself.
      const live = !!z && !(t.kind === 'lamp' && t.broken);
      if (live !== t.live) {
        t.live = live;
        t.dirty = true;
        if (z) t.jolt = world.note('shock', 'sparks', NOBODY, z.cause);
      }
      if (!live) continue;
      for (const f of world.living()) if (Math.abs(f.body.z - t.z) < 1 && world.near(t, f.body.x, f.body.y, BODY_RADIUS + 0.1)) this.zap(f, t);
    }
  }
  zap(f: Fighter, t: Thing): void {
    const { world } = this;
    const cause = world.note('shock', t.kind, NOBODY, t.jolt);
    if (world.hurt(f, { amount: 13, kind: 'shock', cause, dx: f.body.x - t.x || 0.01, dy: f.body.y - t.y, knock: 9, lift: 7, stun: 0.35, key: 'shock' })) world.emit({ k: 'zap', p: f.slot });
  }

  /* ---------- what is in there ---------- */

  /** Hit something with things in it and things come out. */
  shake(t: Thing, cause: number): void {
    const { world } = this;
    if (!t.spec.holds || t.broken || t.emptied > world.tick) return;
    const r = world.rng();
    const out = (kind: ThingKind, speed: number, up: number) => {
      const face = t.y < 1.5 ? Math.PI / 2 : t.x < 1.5 ? 0 : world.rng() * Math.PI * 2;
      const a = face + (world.rng() - 0.5) * 1.6;
      const o = world.spawn(kind, t.x + cos(a) * 1, t.y + sin(a) * 0.9, t.z + 0.9, cause);
      if (!o) return;
      Object.assign(o, { vx: cos(a) * speed, vy: sin(a) * speed, vz: up });
      if (kind === 'raccoon') o.legs = 1;
    };
    if (t.spec.holds === 'snacks') {
      t.emptied = world.tick + 18;
      if (r < 0.5) out('can', 9, 3);
      else if (r < 0.62) world.spill(t.x, t.y + 1, 1, NOBODY, t.z);
      else if (r < 0.68) out('raccoon', 4, 4);
      else if (r < 0.74 && !world.supply.scrounge(t, t.x, t.y + 1.2, t.z + 0.6)) out('can', 9, 3);
      return;
    }
    t.emptied = world.tick + 40;
    if (r < 0.24) out('raccoon', 4, 5);
    else if (r < 0.44) out('peel', 5, 5);
    else if (r < 0.56) out('boot', 7, 5);
    else if (r < 0.66) out('tire', 6, 5);
    else if (r < 0.82) world.spill(t.x, t.y, 2, NOBODY, t.z);
    else {
      const w = world.supply.scrounge(t, t.x, t.y, t.z + 1.2);
      if (w) Object.assign(w, { vx: (world.rng() - 0.5) * 6, vy: 4, vz: 5 });
      else out('boot', 7, 5);
    }
  }

  /** Somebody touched the car. */
  offend(t: Thing, cause: number): void {
    if (!t.spec.alarm || t.broken || t.alarm > 0 || t.emptied > this.world.tick) return;
    t.alarm = 5;
    // Then it sulks for a while.
    t.emptied = this.world.tick + 480;
    t.dirty = true;
    t.offended = cause;
  }
  wail(t: Thing): void {
    const was = Math.floor(t.alarm * 1.6);
    t.alarm = max(0, t.alarm - DT);
    if (t.alarm <= 0 || t.broken) {
      t.alarm = 0;
      t.dirty = true;
      return;
    }
    if (Math.floor(t.alarm * 1.6) === was) return;
    this.noise(t.x, t.y, 1.1, t.offended);
    this.world.emit({ k: 'fx', id: 'alarm', x: c100(t.x), y: c100(t.y) });
  }
}
