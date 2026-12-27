import { TICK_DT } from '../../constants.ts';
import type { ActId } from '../round.ts';
import { NOBODY } from './causes.ts';
import { kindCode } from './things.ts';
import { weaponCode, type WeaponSpec } from './weapons.ts';
import type { Blow, ChaosWorld, Fighter, Thing } from './world.ts';

const { hypot, max, min, round, abs } = Math;
const DT = TICK_DT;

/** Seconds, tiles, and what the post office will and will not carry. */
export const POST = {
  /** How long a label stays stuck, on you and on somebody else. */
  worn: 9, stuck: 10,
  /** After it has worked, the same thing cannot hit you again for this long. It may still be standing there. */
  signed: 1.1,
  /** Sorting, and then so much for every tile. */
  sort: 0.16, tile: 0.028,
  /** From being stamped to leaving. Long enough to look up. */
  stamp: 0.8,
  /** How far away a neighbour can live. */
  near: 15,
  /** Heavier than this is not a parcel. */
  heaviest: 45,
} as const;

interface Parcel {
  left: number;
  to: number;
  by: number;
  cause: number;
  /** What is in it: a blow, or a thing that is about to leave. */
  blow: Blow | null;
  thing: number;
  from: { x: number; y: number };
}

/**
 * The Return Label. Everything that happens to anybody already says whose doing it was (causes.ts), so sending it back is only a matter of
 * reading the address. What is a thing goes back as that thing. What is not (a punch, a bang, a song) goes by post.
 */
export class Post {
  private sent: Parcel[] = [];
  constructor(private readonly world: ChaosWorld) {}

  /** On yourself. */
  sign(f: Fighter): void {
    f.label = POST.worn;
    f.stats.swings++;
    f.decision = 'posting themselves';
    this.tell('sign', f.slot, f.body, undefined, round(POST.worn * 100));
  }
  /** On somebody else, or on something. Returns whether there was anything to stick it to. */
  address(f: Fighter, w: WeaponSpec): boolean {
    const { world } = this;
    const { owl, thing } = world.tricks.inFront(f, w, false);
    f.stats.swings++;
    if (owl) {
      owl.tag = POST.stuck;
      owl.tagBy = f.slot;
      f.stats.hits++;
      f.decision = `addressing somebody`;
      this.tell('tag', f.slot, owl.body, owl.slot, round(POST.stuck * 100));
      return true;
    }
    if (!thing || thing.spec.mass > POST.heaviest || thing.kind === 'bouncer' || this.sent.some((p) => p.thing === thing.id)) return false;
    f.stats.hits++;
    f.decision = `posting ${thing.spec.a}`;
    this.sent.push({ left: POST.stamp, to: NOBODY, by: f.slot, cause: world.note('throw', 'label', f.slot, NOBODY, thing.kind), blow: null, thing: thing.id, from: { x: thing.x, y: thing.y } });
    this.tell('tag', f.slot, thing, undefined, round(POST.stamp * 100));
    return true;
  }

  /** One tick of labels, on people and in the van. */
  step(): void {
    const { world } = this;
    for (const f of world.fighters.values()) {
      if (f.label <= 0 && f.tag <= 0) continue;
      if (f.dead > 0) f.label = f.tag = 0;
      for (const q of ['label', 'tag'] as const) {
        if (f[q] <= 0) continue;
        f[q] = max(0, f[q] - DT);
        if (f[q] <= 0) this.tell('lapse', f.slot, f.body);
      }
    }
    if (!this.sent.length) return;
    for (const p of [...this.sent]) {
      p.left -= DT;
      if (p.left > 0) continue;
      this.sent.splice(this.sent.indexOf(p), 1);
      this.deliver(p);
    }
  }

  /** Something is about to hurt them. True if it is on its way to somebody else instead. */
  takes(f: Fighter, h: Blow): boolean {
    const { world } = this;
    if (h.key === f.signedFor && world.tick < f.signedUntil) return true;
    if (h.amount < 3 && h.knock < 3) return false;
    // Fire, current and the ground are not from anybody. A song hits like a wall, but it has a singer.
    if (h.kind === 'burn' || h.kind === 'shock' || h.kind === 'edge' || (h.kind === 'wall' && world.causes.get(h.cause)?.what !== 'mic')) return false;
    const by = world.causes.credit(h.cause);
    const from = by === f.slot ? undefined : world.fighters.get(by);
    if (f.label > 0) {
      f.label = 0;
      // You are the sender.
      if (by === f.slot) {
        this.tell('lapse', f.slot, f.body, f.slot);
        return false;
      }
      this.signed(f, h.key);
      const to = from && from.dead <= 0 ? from : this.neighbour(f.body, f.slot);
      f.decision = 'refusing a delivery';
      this.back(f, to, h, f.slot);
      return true;
    }
    if (from && from.tag > 0 && from.dead <= 0) {
      const { tagBy } = from;
      from.tag = 0;
      this.signed(f, h.key);
      from.decision = 'getting their own post';
      this.back(f, from, h, tagBy);
      return true;
    }
    return false;
  }
  private signed(f: Fighter, key: string): void {
    f.signedFor = key;
    f.signedUntil = this.world.tick + round(POST.signed / DT);
  }
  /** Whoever lives nearest. They did say they would take it. */
  private neighbour(at: { x: number; y: number }, ...not: number[]): Fighter | null {
    const o = this.world.closest(at.x, at.y, (q) => !not.includes(q.slot));
    return o && hypot(o.body.x - at.x, o.body.y - at.y) < POST.near ? o : null;
  }
  private back(f: Fighter, to: Fighter | null, h: Blow, by: number): void {
    const { world } = this;
    const cause = world.note('bounce', 'label', by, h.cause, 'owl', to?.slot ?? NOBODY);
    const t = h.key.startsWith('t') ? world.things.get(Number(h.key.slice(1))) : undefined;
    this.tell('return', f.slot, f.body, to?.slot, round(h.amount));
    if (!to) return;
    // If it is a thing, it is the thing that goes back.
    if (t && !t.fixed && !t.broken && t.spec.mass <= POST.heaviest && world.rides.of(to) !== t) return this.lob(t, to.body, cause, f.slot);
    const d = hypot(to.body.x - f.body.x, to.body.y - f.body.y);
    this.sent.push({ left: POST.sort + d * POST.tile, to: to.slot, by, cause, blow: { ...h, amount: min(120, h.amount), cause, crit: false }, thing: -1, from: { x: f.body.x, y: f.body.y } });
  }

  private deliver(p: Parcel): void {
    const { world } = this;
    if (!p.blow) {
      const t = world.things.get(p.thing);
      if (!t || t.broken || t.held >= 0) return;
      // Back to whoever had it last. Nobody has? Then it is for next door.
      const last = world.fighters.get(world.causes.credit(t.cause));
      const to = last && last.slot !== p.by && last.dead <= 0 ? last : this.neighbour(t, p.by);
      world.tricks.uproot(t, p.cause);
      if (!world.things.has(t.id)) return;
      this.tell('post', p.by, t, to?.slot, kindCode(t.kind));
      const f = world.fighters.get(p.by);
      return this.lob(t, to?.body ?? { x: t.x + Math.cos(f?.aim ?? 0) * 6, y: t.y + Math.sin(f?.aim ?? 0) * 6, z: t.floor }, p.cause, p.by);
    }
    const to = world.fighters.get(p.to);
    if (!to || to.dead > 0) return;
    const [dx, dy] = [to.body.x - p.from.x, to.body.y - p.from.y];
    world.hurt(to, { ...p.blow, dx: dx || 0.01, dy, key: `l${p.cause}` });
  }
  /** Up, over and down on top of them. */
  private lob(t: Thing, to: { x: number; y: number; z: number }, cause: number, by: number): void {
    const { world } = this;
    if (t.drive) world.derail(t, cause);
    const [dx, dy, dz] = [to.x - t.x, to.y - t.y, to.z - t.z];
    const d = max(0.5, hypot(dx, dy));
    // Letters go straight there. Furniture goes over the furniture.
    const s = t.spec.mass < 3 ? max(0.42, d / min(17, 6 + d * 0.9)) : max(0.85, d / 10.5);
    Object.assign(t, { vx: dx / s, vy: dy / s, vz: min(17, (dz + 0.4) / s + 0.5 * world.gravity * s), flight: 0, bounces: 0, cause, grace: max(0.5, s * 0.8), graceSlot: by, dirty: true });
    if (abs(t.a) > 100) t.a = 0;
  }

  private tell(s: ActId, slot: number, at: { x: number; y: number; z: number }, o?: number, n?: number): void {
    this.world.emit({ k: 'act', s, w: weaponCode('label'), p: slot, x: round(at.x * 100), y: round(at.y * 100), z: round(at.z * 100), ...(n === undefined ? {} : { n }), ...(o === undefined ? {} : { o }) });
  }
}
