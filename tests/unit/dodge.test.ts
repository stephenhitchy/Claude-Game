import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { RectSolid, Solid } from '../../src/shared/sim/arena.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import type { WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { weapon } from '../../src/shared/sim/chaos/weapons.ts';
import type { Fighter } from '../../src/shared/sim/chaos/world.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { trialRules } from '../../src/shared/sim/ffa/trials.ts';
import { aloft, type Body, BUTTON, charging, DASH_SPEED, GRAVITY, type Input, makeBody, type MoveEnv, NO_INPUT, packAir, stepBody, unpackAir } from '../../src/shared/sim/movement.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';
import { Street } from '../helpers/street.ts';

/** Shift, with nothing underneath: free-for-all's one dash in the air. Everywhere else it is still a dive. */
const DT = 1 / 30;
const env = (o: Partial<MoveEnv> = {}): MoveEnv => ({ solids: [], gravity: GRAVITY, open: true, flap: true, airdash: true, size: { w: 60, d: 60 }, tick: 0, ...o });
type Act = Partial<Input>;
const step = (b: Body, i: Act = {}, e = env()): Body => (stepBody(b, { ...NO_INPUT, ...i }, DT, e), b);
/** Straight up from standing, and `ticks` into it. */
function up(ticks = 8, e = env(), i: Act = {}): Body {
  const b = makeBody(30, 30, 0);
  for (let t = 0; t < ticks; t++) step(b, { ...i, buttons: t < 2 ? BUTTON.jump : 0 }, e);
  assert.ok(aloft(b));
  return b;
}
const slab = (x: number, y: number, w: number, d: number, z: number, h: number, more: object = {}): RectSolid => ({ kind: 'rect', x, y, w, d, z, h, ...more }) as RectSolid;

describe('one dash in the air', () => {
  test('goes whichever way they are pushing, and just as fast on a diagonal', () => {
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [0.4, -0.4], [0.7, 0.2]] as const) {
      const b = step(up(), { x, y, dash: true, aim: 1.1 });
      const n = Math.hypot(x, y);
      assert.ok(Math.abs(b.vx - (DASH_SPEED * x) / n) < 0.01 && Math.abs(b.vy - (DASH_SPEED * y) / n) < 0.01, `${x}, ${y}: ${b.vx}, ${b.vy}`);
    }
  });
  test('with nothing pushed it goes the way they are looking, on the ground as well', () => {
    const b = step(up(), { dash: true, aim: -2 });
    assert.ok(Math.abs(b.vx - Math.cos(-2) * DASH_SPEED) < 0.01 && Math.abs(b.vy - Math.sin(-2) * DASH_SPEED) < 0.01);
    const g = step(makeBody(30, 30, 0), { dash: true, aim: -2 });
    assert.ok(Math.abs(g.vx - Math.cos(-2) * DASH_SPEED) < 0.01);
    // And if nobody can say where that is, the way they face.
    assert.ok(step(up(), { dash: true }).vx > 13);
  });
  test('along, and never up or down: the height of a jump is the height of a jump', () => {
    for (const when of [3, 8, 14, 20]) {
      const [a, b] = [up(when), up(when)];
      for (let t = 0; t < 40; t++) {
        step(a);
        step(b, { x: 1, dash: t === 0 });
        assert.ok(Math.abs(a.z - b.z) < 1e-9 && Math.abs(a.vz - b.vz) < 1e-9, `pressed at ${when}, ${t} later`);
      }
    }
  });
  test('it is worth about what the other one is', () => {
    const far = (b: Body, i: Act) => { const x = b.x; for (let t = 0; t < 12; t++) step(b, { ...i, dash: t === 0 }); return b.x - x; };
    const [air, ground] = [far(up(4), { x: 1 }), far(makeBody(30, 30), { x: 1 })];
    assert.ok(air > ground * 0.9 && air < ground * 1.35, `${air.toFixed(2)} and ${ground.toFixed(2)}`);
  });
  test('once, however long they hold it and whatever they bump into, and again when they have landed', () => {
    // Held down for the whole of it, against a wall, with a flap in the middle.
    const e = env({ solids: [slab(31.2, 20, 1, 20, 0, 6)] });
    const b = up(6, e);
    let dashes = 0;
    let landed = -1;
    for (let t = 0; t < 70 && landed < 0; t++) {
      const was = b.dash;
      step(b, { x: 1, dash: true, buttons: t === 14 || t === 15 ? BUTTON.jump : 0 }, e);
      if (b.dash > was && aloft(b)) dashes++;
      if (!aloft(b)) landed = t;
    }
    assert.ok(landed > 20 && b.spent === true, 'flapped, and came down');
    assert.equal(dashes, 1);
    step(b, {}, e);
    assert.equal(b.dashed, false);
    for (let t = 0; t < 6; t++) step(b, { buttons: t < 2 ? BUTTON.jump : 0 }, e);
    assert.ok(step(b, { x: -1, dash: true }, e).vx < -13, 'another jump, another dash');
  });
  test('a bounce is not a landing, and nor is a wire', () => {
    const e = env({ solids: [slab(20, 20, 20, 20, 0, 0.2, { spring: 11 }) as Solid] });
    const b = { ...makeBody(30, 30), z: 3, vz: -4, floor: 0.2, hop: true, dashed: true };
    let bounced = 0;
    for (let t = 0; t < 50; t++) {
      const was = b.vz;
      step(b, { buttons: BUTTON.jump, dash: true }, e);
      if (was < 0 && b.vz > 3) bounced++;
      assert.ok(b.dash === 0, `tick ${t}`);
    }
    assert.ok(bounced >= 1);
    // Thrown at the floor, and off it again.
    const c = { ...makeBody(30, 30), z: 1, vz: -14, vx: 8, stun: 0.2, dashed: true };
    for (let t = 0; t < 8; t++) step(c, { dash: true });
    assert.ok(aloft(c) && c.dashed && c.dash === 0);
    const wire = { a: [30, 30, 3], b: [36, 30, 3], secs: 0.8, sag: 0, look: 'wire' } as never;
    const d = { ...makeBody(30, 30), z: 3, vz: -1, hop: true, dashed: true };
    for (let t = 0; t < 12; t++) step(d, {}, env({ rides: [wire] }));
    assert.ok(d.ride > 0 && d.dashed);
  });
  test('the one on the ground is counted separately, both ways round', () => {
    const b = step(makeBody(30, 30), { x: 1, dash: true });
    assert.ok(b.cool > 1.7);
    for (let t = 0; t < 8; t++) step(b, { x: 1, buttons: t > 1 ? BUTTON.jump : 0 });
    assert.ok(aloft(b) && !b.dashed && b.cool > 1);
    const cool = b.cool;
    step(b, { y: 1, dash: true });
    assert.ok(b.dashed && b.vy > 13 && Math.abs(b.cool - (cool - DT)) < 1e-9);
    while (aloft(b)) step(b, { y: 1 });
    step(b, { y: 1 });
    // Not ready down here yet, and none the readier for having used the other.
    if (b.cool > 0) assert.equal(step(b, { x: 1, dash: true }).dash, 0);
    b.cool = 0;
    assert.ok(charging(step(b, { x: 1, dash: true })));
  });
  test('stunned, there is nothing to press; the moment they are not, there is', () => {
    const b = up();
    b.stun = 0.1;
    assert.equal(step(b, { x: 1, dash: true }).dash, 0);
    while (b.stun > 0) step(b);
    assert.ok(step(b, { x: 1, dash: true }).dash > 0);
    b.stun = 0.4;
    assert.equal(step(b, { x: 1 }).dash, 0, 'and being hit ends one');
  });
  test('off a kerb, off a ledge, and down on to the next floor: it is never cut short and never paid for twice', () => {
    const e = env({ solids: [slab(20, 20, 10, 20, 0, 0.5)] });
    const b = { ...makeBody(29.6, 30, 0), z: 0.5, floor: 0.5 };
    let ground = 0;
    for (let t = 0; t < 8 && !aloft(b); t++) step(b, { x: 1 }, e);
    assert.ok(aloft(b));
    while (b.z > 0.3) step(b, { x: 1 }, e);
    const x = b.x;
    for (let t = 0; t < 6; t++) {
      step(b, { x: 1, dash: t === 0 }, e);
      if (!aloft(b)) ground++;
      assert.ok(!charging(b), 'finished on foot, it still goes through nobody');
    }
    assert.ok(ground > 0 && b.x - x > 2.2, `${(b.x - x).toFixed(2)} tiles, ${ground} ticks of them on the floor`);
    step(b, {}, e);
    assert.ok(!b.dashed && b.cool === 0);
    // Along a ledge with the jump that is still allowed just after it: that is all the same time in the air.
    const c = { ...makeBody(29.9, 30, 0), z: 0.5, floor: 0.5 };
    while (!aloft(c)) step(c, { x: 1 }, e);
    step(c, { x: 1, dash: true }, e);
    step(c, { x: 1, buttons: BUTTON.jump }, e);
    assert.ok(c.vz > 5 && c.dashed);
  });
  test('into a wall it stops, and does not go up it or through it', () => {
    const e = env({ solids: [slab(31, 20, 0.2, 20, 0, 8)] });
    const b = up(6, e);
    const free = up(6, e);
    for (let t = 0; t < 10; t++) { step(b, { x: 1, dash: t === 0 }, e); step(free, {}, e); }
    assert.ok(b.x < 30.61 && b.vx <= 0.01 && Math.abs(b.z - free.z) < 1e-9);
  });
  test('Panic Flap is what it was, before it and after it', () => {
    const b = step(up(12), { x: 1, dash: true });
    for (let t = 0; t < 6; t++) step(b, { x: 1 });
    const vz = b.vz;
    step(b, { x: 1, buttons: BUTTON.jump });
    assert.ok(b.spent && b.vz > vz + 4);
    const c = step(step(up(12)), { buttons: BUTTON.jump });
    assert.ok(c.spent && !c.dashed && step(c, { y: 1, dash: true }).vy > 13);
  });
  test('it survives the wire', () => {
    const b = step(up(), { x: 1, dash: true });
    const c = makeBody(0, 0);
    unpackAir(c, packAir(b));
    assert.equal(c.hop, true);
  });
});

/* ---------- in a match ---------- */

class Match {
  readonly m: FreeForAll;
  readonly events: RoundEvent[] = [];
  constructor(slots = 2, map: 'deadletter' | 'yard' = 'deadletter') {
    this.m = new FreeForAll({ slots: Array.from({ length: slots }, (_, i) => i), seed: 5, map, humor: 'clean', rules: map === 'deadletter' ? trialRules('well') : {} });
    this.w.supply.idle = true;
  }
  get w() { return this.m.world; }
  put(slot: number, x: number, y: number, z = this.w.floorAt(x, y, 1.9)): Fighter {
    const f = this.w.fighters.get(slot)!;
    Object.assign(f.body, { x, y, z, floor: z, vx: 0, vy: 0, vz: 0, stun: 0, hop: false });
    f.peak = f.stood = z;
    f.safe = 0;
    return f;
  }
  hold(slot: number, id: WeaponId): void {
    this.w.fighters.get(slot)!.hand = { id, charges: weapon(id).charges, mut: 'none' };
  }
  run(ticks: number, acts: (i: number) => Record<number, Act> = () => ({})): this {
    for (let i = 0; i < ticks; i++) {
      this.m.tick(new Map(Object.entries(acts(i)).map(([s, a]) => [Number(s), { ...NO_INPUT, ...a }])));
      this.events.push(...(this.m.snapshot(false).e ?? []));
    }
    return this;
  }
}

describe('Shift in a match', () => {
  test('neither Shift nor a bare wing is a dive any more, and in Mayhem both still are', () => {
    for (const act of [{ dash: true, x: 1 }, { buttons: BUTTON.attack }]) {
      const m = new Match();
      const f = m.put(0, 12, 26);
      m.run(9, (i) => ({ 0: { buttons: i < 2 ? BUTTON.jump : 0 } }));
      const vz = f.body.vz;
      m.run(2, (i) => ({ 0: i === 0 ? act : {} }));
      assert.ok(Math.abs(f.body.vz - vz) < 2 && f.flop === -1, `${vz} to ${f.body.vz}`);
      const s = new Street();
      s.put(0, 9, 8);
      s.run(0.3, (i) => ({ 0: { buttons: i < 2 ? BUTTON.jump : 0 } }));
      s.run(0.07, (i) => ({ 0: i === 0 ? act : {} }));
      assert.ok(s.owl(0).body.vz < -10, `Mayhem: ${s.owl(0).body.vz}`);
    }
  });
  test('a bare wing in the air is a slap', () => {
    const m = new Match();
    m.put(0, 12, 26);
    m.put(1, 12.9, 26);
    m.run(6, (i) => ({ 0: { aim: 0, buttons: i < 2 ? BUTTON.jump : 0 } }));
    m.run(20, (i) => ({ 0: { aim: 0, buttons: i < 2 ? BUTTON.attack : 0 } }));
    assert.ok(m.events.some((e) => e.k === 'swing' && e.p === 0));
  });
  test('it goes past people, not through them: on the ground it is still a shoulder', () => {
    const air = new Match();
    air.put(0, 12, 26);
    const you = air.put(1, 14, 26);
    air.run(5, (i) => ({ 0: { x: 0, buttons: i < 2 ? BUTTON.jump : 0 }, 1: { buttons: i < 2 ? BUTTON.jump : 0 } }));
    let near = 9;
    for (let i = 0; i < 12; i++) {
      air.run(1, () => ({ 0: { x: 1, dash: i === 0 } }));
      near = Math.min(near, Math.hypot(air.w.fighters.get(0)!.body.x - you.body.x, air.w.fighters.get(0)!.body.y - you.body.y));
    }
    assert.deepEqual([you.hp, air.events.some((e) => e.k === 'hit')], [300, false]);
    assert.ok(near < 0.85, `and they did touch: ${near.toFixed(2)}`);
    const ground = new Match();
    ground.put(0, 12, 26);
    ground.put(1, 14, 26);
    ground.run(12, (i) => ({ 0: { x: 1, dash: i === 0 } }));
    assert.ok(ground.events.some((e) => e.k === 'hit' && e.p === 1));
  });
  test('nobody is safe in one', () => {
    const m = new Match();
    const f = m.put(0, 12, 26);
    m.put(1, 9, 26);
    m.run(6, (i) => ({ 0: { buttons: i < 2 ? BUTTON.jump : 0 } }));
    m.run(1, () => ({ 0: { y: -1, dash: true } }));
    const hp = f.hp;
    m.w.hurt(f, { amount: 20, kind: 'slap', cause: -1, dx: 1, dy: 0, knock: 5, lift: 2, stun: 0.3, key: 'x' });
    assert.ok(f.hp < hp && f.body.dash === 0);
  });
  /** One owl, hit off a floor with a bat, and what they press about it. How far it carries them, and how high. */
  function batted(press: ((f: Fighter, i: number) => Act) | null): { far: number; early: number; stun: number } {
    const m = new Match(2, 'yard');
    const you = m.put(0, 4, 13, 0);
    m.put(1, 3.05, 13, 0);
    m.hold(1, 'bat');
    let from: { x: number; y: number } | null = null;
    let early = 0;
    let stun = 0;
    let n = 0;
    let down = false;
    for (let i = 0; i < 110; i++) {
      const act = from && press && !down ? press(you, i) : {};
      m.run(1, () => ({ 0: act, 1: { aim: 0, buttons: i < 2 ? BUTTON.attack : 0 } }));
      if (!from && you.body.stun > 0) from = { x: you.body.x, y: you.body.y };
      if (from && you.body.stun > 0) stun++;
      if (from && n > 3 && !aloft(you.body)) down = true;
      if (from && ++n === 12) early = Math.hypot(you.body.x - from.x, you.body.y - from.y);
      if (from && n > 12 && !aloft(you.body) && Math.hypot(you.body.vx, you.body.vy) < 0.2) break;
    }
    return { far: Math.hypot(you.body.x - from!.x, you.body.y - from!.y), early, stun };
  }
  test('a bat sends them just as far. Shift, once they can, brings some of it back and not all of it', () => {
    const none = batted(null);
    const mash = batted((f, i) => ({ dash: i % 2 === 0, x: f.body.stun > 0 ? -1 : 0 }));
    const stick = batted(() => ({ x: -1 }));
    const back = batted(() => ({ dash: true, x: -1 }));
    const along = batted(() => ({ dash: true, x: 1 }));
    if (process.env.SHOW) console.log({ none, stick, back, along, mash });
    assert.ok(Math.abs(back.early - none.early) < 0.01, 'the first of it is the bat\'s');
    assert.ok(back.far < none.far - 1.5, `${none.far.toFixed(1)}, and back to ${back.far.toFixed(1)}`);
    assert.ok(back.far > none.far * 0.6, `${back.far.toFixed(1)} of ${none.far.toFixed(1)}`);
    assert.ok(along.far < none.far + 3.5, `${along.far.toFixed(1)} of ${none.far.toFixed(1)}`);
    assert.ok(mash.stun === none.stun);
  });
  test('on the end of a rope it is a tug and not a pair of scissors', () => {
    /** Tied to a spot on the floor, running it tight, jumping, and dashing away from it. */
    const pulled = (dash: 'air' | 'ground', times: number) => {
      const m = new Match();
      const f = m.put(0, 12, 25.4);
      m.put(1, 4, 28);
      const end = (at: object) => ({ at: { ...at }, was: null, now: null, dashing: false });
      m.w.tethers.ties.push({ id: 991, by: 1, cause: -1, left: 30, rest: 2.4, strain: 0, taut: 0, far: 0, told: true, a: end({ kind: 'owl', id: 0, x: 0, y: 0, z: 0.6 }), b: end({ kind: 'spot', id: -1, x: 12, y: 25.4, z: f.body.z }) } as never);
      let most = 0;
      for (let n = 0; n < times; n++) {
        m.run(20, () => ({ 0: { x: 1 } }));
        f.body.cool = 0;
        if (dash === 'air') m.run(5, (i) => ({ 0: { x: 1, buttons: i < 2 ? BUTTON.jump : 0 } }));
        m.run(24, (i) => ({ 0: { x: 1, dash: i === 0 } }));
        most = Math.max(most, Math.hypot(f.body.x - 12, f.body.y - 25.4));
      }
      return { tied: m.w.tethers.ties.length === 1, most };
    };
    assert.ok(pulled('air', 3).tied && pulled('air', 3).most < 5, `${pulled('air', 3).most.toFixed(1)} tiles out, on 2.4 of rope`);
    assert.ok(pulled('ground', 1).tied && !pulled('ground', 2).tied, 'the kind with feet under it still works one loose');
  });
  test('off a lift, and off a belt', () => {
    const m = new Match();
    // Everything that carries people in here: jump off it, dash, land.
    for (const p of MAPS.deadletter.layout) {
      if (!p.size || !p.path) continue;
      const f = m.put(0, p.x, p.y, (p.z ?? 0) + p.size.h);
      m.run(4);
      if (aloft(f.body)) continue;
      m.run(4, (i) => ({ 0: { buttons: i < 2 ? BUTTON.jump : 0 } }));
      assert.ok(aloft(f.body) && !f.body.dashed, `${p.kind} at ${p.x}, ${p.y}`);
      const was = { ...f.body };
      m.run(1, () => ({ 0: { x: 0, y: 1, dash: true } }));
      assert.ok(f.body.dashed && f.body.vy > 13 && f.body.vz < was.vz);
      m.run(50);
      assert.ok(!f.body.dashed || f.dead > 0);
    }
  });
  test('the short way up with a maul is still there, and a dash on the way does not spoil it', () => {
    // C1's way: over the edge of the gallery from the hall, off the kick of it, with the wings out at the end.
    const top = (dash: number) => {
      const m = new Match();
      const f = m.put(0, 9.6, 17, 1.9);
      m.put(1, 30, 28);
      m.hold(0, 'maul');
      let most = 0;
      m.run(130, (i) => {
        const t = i / 30 - 0.7;
        const [dx, dy] = [6.6 - f.body.x, 16.6 - f.body.y];
        const d = Math.hypot(dx, dy) || 1;
        most = Math.max(most, f.body.z);
        if (t < 0) return { 0: { aim: Math.PI } };
        return { 0: {
          ...(t > 0.35 && d > 0.3 ? { x: dx / d, y: dy / d, aim: Math.atan2(dy, dx) } : { aim: Math.PI }), dash: i === dash,
          buttons: (t < 0.1 ? BUTTON.jump : 0) | (t > 0.2 && t < 0.3 ? BUTTON.attack : 0) | (t > 1.2 && t < 2.2 ? BUTTON.jump : 0),
        } };
      });
      return { z: f.body.z, most };
    };
    const [without, late, early] = [top(-1), top(58), top(40)];
    assert.ok(without.z > 5, `${without.z.toFixed(1)}`);
    assert.ok(late.z > 5 && early.z > 5, `${late.z.toFixed(1)} and ${early.z.toFixed(1)}`);
    assert.ok(Math.max(late.most, early.most) < without.most + 0.05, 'and no higher for it');
  });
});
