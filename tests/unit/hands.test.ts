import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { TAKE } from '../../src/shared/sim/chaos/reach.ts';
import { LIMITS } from '../../src/shared/sim/chaos/settings.ts';
import { thingSpec, type ThingKind } from '../../src/shared/sim/chaos/things.ts';
import { AURUM, type Mutation, weapon, type WeaponId, WEAPON_IDS } from '../../src/shared/sim/chaos/weapons.ts';
import type { Fighter, Thing } from '../../src/shared/sim/chaos/world.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { POWER, ROSTER, trialRules } from '../../src/shared/sim/ffa/trials.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import type { RoundEvent, ThingRow } from '../../src/shared/sim/round.ts';
import { Street } from '../helpers/street.ts';

/**
 * The owner's first playtest, as tests: E, what it leaves behind, and what a finger already on the trigger means. Everything
 * here is a real free-for-all match on Dead Letter with C1's Well trial, one input a tick, the way a room plays it.
 */
const { attack, interact, reload } = BUTTON;
const lance = weapon('lance').charges;
type Act = Partial<Input>;

class Match {
  readonly m: FreeForAll;
  readonly events: RoundEvent[] = [];
  rows: ThingRow[] = [];
  constructor(slots = 4, seed = 5) {
    this.m = new FreeForAll({ slots: Array.from({ length: slots }, (_, i) => i), seed, map: 'deadletter', humor: 'clean', rules: trialRules('well') });
    // Out of the way, on the ground floor by the far wall.
    for (let s = 0; s < slots; s++) this.put(s, 2 + s * 1.2, 27.5);
  }
  get w() { return this.m.world; }
  owl(slot = 0): Fighter { return this.w.fighters.get(slot)!; }
  put(slot: number, x: number, y: number, z = this.w.floorAt(x, y, 1.9)): Fighter {
    const f = this.owl(slot);
    Object.assign(f.body, { x, y, z, floor: z, vx: 0, vy: 0, vz: 0, stun: 0, hop: false });
    f.peak = f.stood = z;
    f.safe = 0;
    return f;
  }
  hold(slot: number, id: WeaponId, charges = weapon(id).charges, mut: Mutation = 'none'): void {
    this.owl(slot)[weapon(id).slot === 'item' ? 'item' : 'hand'] = { id, charges, mut };
  }
  /** Something on the gold platform, and nothing else arriving anywhere. */
  gold(id: WeaponId): Thing {
    const t = this.w.supply.fill(this.w.supply.pads[0]!, 0, id)!;
    this.w.supply.idle = true;
    return t;
  }
  lay(id: WeaponId, x: number, y: number, charges = weapon(id).charges): Thing {
    const t = this.w.spawn(id as ThingKind, x, y, this.w.floorAt(x, y, 1.9), -1)!;
    t.charges = charges;
    return t;
  }
  tick(acts: Record<number, Act> = {}): RoundEvent[] {
    this.m.tick(new Map(Object.entries(acts).map(([s, a]) => [Number(s), { x: 0, y: 0, dash: false, aim: Math.PI / 2, ...a }])));
    const snap = this.m.snapshot(false);
    this.rows = snap.o ?? [];
    this.events.push(...(snap.e ?? []));
    return snap.e ?? [];
  }
  run(ticks: number, acts: (i: number) => Record<number, Act> = () => ({})): this {
    for (let i = 0; i < ticks; i++) this.tick(acts(i));
    return this;
  }
  /** A short tap of E, two ticks of it, and a moment. */
  tap(slot = 0, after = 0): this {
    return this.run(2 + after, (i) => (i < 2 ? { [slot]: { buttons: interact } } : {}));
  }
  lying(id?: WeaponId): Thing[] {
    return [...this.w.things.values()].filter((t) => t.spec.weapon && t.pad < 0 && (!id || t.spec.weapon === id));
  }
  beams(slot = 0): number {
    return this.events.filter((e) => e.k === 'act' && e.s === 'beam' && e.p === slot).length;
  }
}
const [PX, PY] = MAPS.deadletter.pads[0]!;
/** The case from the playtest: a used bat, a full Sunlance on the gold platform, and one owl this far to the side of it. */
function beside(dx: number, id: WeaponId = 'lance'): Match {
  const m = new Match();
  m.gold(id);
  m.put(0, PX + dx, PY);
  m.hold(0, 'bat', 5);
  return m.run(1);
}

describe('the Sunlance on the gold platform (reproduced on 2ebcfcb, where these fail)', () => {
  for (const dx of [0.65, 0.94, 0.96, 1.05, 1.29]) {
    test(`E from ${dx} tiles to the side takes it, full, and leaves the bat`, () => {
      const m = beside(dx).tap();
      const f = m.owl();
      assert.deepEqual([f.hand?.id, f.hand?.charges, f.carry], ['lance', lance, -1]);
      const [bat, ...more] = m.lying();
      assert.equal(more.length, 0);
      assert.deepEqual([bat?.spec.weapon, bat?.charges], ['bat', 5]);
    });
  }
  for (const n of [0, 1, 2, 3, 4, 5]) {
    test(`fire pressed ${n} ${n === 1 ? 'tick' : 'ticks'} after E, and held, is one beam without consuming the weapon`, () => {
      const m = beside(0.65).run(150, (i) => ({ 0: { buttons: (i < 2 ? interact : 0) | (i >= n ? attack : 0) } }));
      assert.equal(m.beams(), 1);
      assert.deepEqual([m.owl().hand?.id, m.owl().hand?.charges], ['lance', lance]);
    });
  }
});

describe('a finger on the trigger', () => {
  const windup = Math.round(weapon('lance').windup * 30);
  const fired = (m: Match, ticks: number, buttons: (i: number) => number): number => {
    for (let i = 0; i < ticks; i++) if (m.tick({ 0: { buttons: buttons(i) } }).some((e) => e.k === 'act' && e.s === 'beam')) return i;
    return -1;
  };
  test('it starts as soon as it may and not before: the wait for getting hold of it, and then the whole of the charge', () => {
    const early = fired(beside(0.65), 90, (i) => (i < 2 ? interact : attack));
    // 0.15 s of taking hold is five ticks, near enough. The same press after all that takes just as long from there.
    assert.ok(early >= 4 + windup - 1 && early <= 6 + windup, `tick ${early}`);
    const late = fired(beside(0.65).tap(0, 20), 90, () => attack);
    assert.ok(Math.abs(late - windup) <= 1, `tick ${late}`);
  });
  test('what is left of the wait after a swing is still waited for', () => {
    const m = beside(0.65);
    m.owl().cool = 0.6;
    const at = fired(m, 90, (i) => (i < 2 ? interact : attack));
    assert.ok(at >= 17 + windup - 1, `tick ${at}`);
  });
  test('a press during any other wait is kept as well: after calling one off, and after a shot, and each is one beam', () => {
    // Let go half way, and straight back on it. The wait after that is a quarter of a second, and is still waited for.
    const again = beside(0.65).tap(0, 20);
    const off = fired(again, 110, (i) => (i < 20 || i >= 22 ? attack : 0));
    assert.ok(off >= 20 + 7 + windup - 1 && off <= 20 + 9 + windup, `tick ${off}`);
    const next = beside(0.65).tap(0, 20);
    const one = fired(next, 90, () => attack);
    next.run(4);
    const two = fired(next, 120, () => attack);
    assert.ok(one >= 0 && two + 5 >= Math.round(weapon('lance').cooldown * 30) + windup - 1, `${two + 5} ticks between the two`);
    next.run(120, () => ({ 0: { buttons: attack } }));
    assert.deepEqual([next.beams(), next.owl().hand?.charges], [2, lance]);
  });
  test('letting go calls it off, before it has started and after', () => {
    for (const until of [4, 9, 16]) {
      const m = beside(0.65).run(120, (i) => ({ 0: { buttons: (i < 2 ? interact : 0) | (i >= 2 && i < until ? attack : 0) } }));
      assert.deepEqual([m.beams(), m.owl().hand?.charges], [0, lance], `let go at ${until}`);
    }
  });
  test('held down since before the swap, it was for the bat, and does nothing until it is let go', () => {
    const m = beside(0.65).run(150, (i) => ({ 0: { buttons: attack | (i === 20 || i === 21 ? interact : 0) } }));
    assert.deepEqual([m.owl().hand?.id, m.owl().hand?.charges, m.beams()], ['lance', lance, 0]);
    m.run(80, (i) => ({ 0: { buttons: i < 2 ? 0 : attack } }));
    assert.equal(m.beams(), 1);
  });
  test('nor does it go off by itself in anything else', () => {
    for (const id of ['magnum', 'sniper', 'comet', 'aurum'] as const) {
      const m = beside(0.65, id);
      const full = [...m.w.things.values()].find((t) => t.pad === 0)!.charges;
      m.run(60, (i) => ({ 0: { buttons: attack | (i === 20 || i === 21 ? interact : 0) } }));
      assert.deepEqual([m.owl().hand?.id, m.owl().hand?.charges], [id, full], id);
    }
  });
  test('being hit forgets it, and so does dying, and so does taking something else', () => {
    const hit = beside(0.65).run(3, (i) => ({ 0: { buttons: i < 2 ? interact : attack } }));
    hit.owl().body.stun = 0.3;
    assert.equal(hit.run(90, () => ({ 0: { buttons: attack } })).beams(), 0);

    const dead = beside(0.65).run(3, (i) => ({ 0: { buttons: i < 2 ? interact : attack } }));
    dead.w.hurt(dead.owl(), { amount: 999, kind: 'slap', cause: -1, dx: 1, dy: 0, knock: 0, lift: 0, stun: 0, key: 'x' });
    assert.ok(dead.owl().dead > 0);
    dead.run(150, () => ({ 0: { buttons: attack } }));
    assert.equal(dead.beams(), 0);

    const other = beside(0.65);
    other.run(14, (i) => ({ 0: { buttons: (i < 2 ? interact : 0) | (i >= 2 ? attack : 0) } }));
    for (const t of other.lying()) other.w.remove(t);
    other.lay('lance', other.owl().body.x, other.owl().body.y, 9);
    other.run(90, (i) => ({ 0: { buttons: attack | (i < 2 ? interact : 0) } }));
    assert.deepEqual([other.owl().hand?.charges, other.beams()], [9, 0]);
  });
});

describe('E is for weapons, all fourteen of them', () => {
  test('from the platform, at arm\'s length and closer, and what was held is lying there', () => {
    for (const id of ROSTER) {
      const item = weapon(id).slot === 'item';
      for (const dx of [0.2, 0.94, TAKE.arm + thingSpec(id as ThingKind).radius * 0.5 - 0.02]) {
        // An empty pocket helps itself from nearer than this, so for that it only counts from farther.
        if (item && dx < TAKE.near) continue;
        const m = beside(dx, id);
        const full = [...m.w.things.values()].find((t) => t.pad === 0)!.charges;
        m.owl().hand = { id: id === 'bat' ? 'pan' : 'bat', charges: 3, mut: 'giant' };
        m.tap();
        const f = m.owl();
        const got = item ? f.item : f.hand;
        assert.deepEqual([got?.id, got?.charges, f.carry], [id, full, -1], `${id} from ${dx}`);
        if (item) assert.deepEqual([f.hand?.id, m.lying().length], ['bat', 0], 'the other wing keeps what it has');
        else assert.deepEqual(m.lying().map((t) => [t.spec.weapon, t.charges, t.mut]), [[id === 'bat' ? 'pan' : 'bat', 3, 'giant']], id);
      }
    }
  });
  test('and from any farther it is neither taken nor carried', () => {
    for (const id of ROSTER) {
      const m = beside(TAKE.arm + thingSpec(id as ThingKind).radius * 0.5 + 0.03, id).tap();
      assert.deepEqual([m.owl().hand?.id, m.owl().carry, m.owl().item], ['bat', -1, null], id);
    }
  });
  test('a flask for a flask: the other slot swaps too, and only that one', () => {
    const m = new Match();
    m.gold('aegis');
    m.put(0, PX + 0.65, PY);
    m.hold(0, 'bat', 5);
    m.hold(0, 'aegis', 1);
    m.tap();
    assert.deepEqual([m.owl().hand?.id, m.owl().item?.charges, m.lying().map((t) => [t.spec.weapon, t.charges])], ['bat', weapon('aegis').charges, [['aegis', 1]]]);
  });
  test('not through a wall, not through a floor, and not through a window', () => {
    // Either side of the first upright slab that is thin enough to reach round, and the gold platform's own ceiling.
    const m = new Match();
    m.w.supply.idle = true;
    const walls = MAPS.deadletter.layout.filter((p) => p.size && !p.gives && !p.path && p.size.h > 1.6 && Math.min(p.size.w, p.size.d) <= 0.5 && Math.max(p.size.w, p.size.d) > 2.4);
    let tried = 0;
    for (const p of walls) {
      const { w, d } = p.size!;
      const [nx, ny] = w < d ? [1, 0] : [0, 1];
      const out = Math.min(w, d) / 2 + 0.42;
      const z = p.z ?? 0;
      const [a, b] = [[p.x - nx * out, p.y - ny * out], [p.x + nx * out, p.y + ny * out]] as const;
      if (![a, b].every(([x, y]) => Math.abs(m.w.floorAt(x!, y!, z + 0.1) - z) < 0.05)) continue;
      m.put(0, a[0]!, a[1]!, z);
      m.hold(0, 'bat', 5);
      const t = m.lay('lance', b[0]!, b[1]!);
      t.z = z;
      if (Math.hypot(t.x - a[0]!, t.y - a[1]!) > TAKE.arm) { m.w.remove(t); continue; }
      m.tap(0, 14);
      assert.ok(m.owl().hand?.id === 'bat' && t.held < 0 && m.w.things.has(t.id), `through the wall at ${p.x}, ${p.y}`);
      m.w.tricks.release(m.owl());
      if (m.w.things.has(t.id)) m.w.remove(t);
      tried++;
    }
    assert.ok(tried >= 3, `${tried} walls`);
    // Upstairs and downstairs of each other, near enough to touch if there were nothing in between.
    const up = MAPS.deadletter.layout.find((p) => p.kind === 'deck' && p.size && !p.path && (p.z ?? 0) > 1.2 && p.size.w > 3 && p.size.d > 3)!;
    const top = (up.z ?? 0) + up.size!.h;
    m.put(0, up.x, up.y, top);
    const under = m.lay('lance', up.x + 0.3, up.y);
    under.z = (up.z ?? 0) - 0.4;
    m.tap(0, 2);
    assert.ok(m.owl().hand?.id === 'bat' && under.held < 0);
  });
  test('it comes before the furniture, and with nothing to take it is still for the furniture', () => {
    const m = new Match();
    m.w.supply.idle = true;
    m.put(0, 8, 26);
    m.hold(0, 'bat', 5);
    m.w.spawn('trash', 8.4, 26, 0.9, -1);
    m.lay('sniper', 6.9, 26);
    m.tap(0, 12);
    assert.deepEqual([m.owl().hand?.id, m.owl().carry], ['sniper', -1]);
    // Take the weapons away and there is only a bin.
    for (const t of m.lying()) m.w.remove(t);
    m.tap(0, 12);
    const bin = m.w.things.get(m.owl().carry)!;
    assert.ok(bin && !bin.spec.weapon);
    // And with a bin over its head, a weapon in reach is still what E is for.
    const lance = m.lay('lance', m.owl().body.x + 0.8, m.owl().body.y);
    m.tap(0, 2);
    assert.deepEqual([m.owl().hand?.id, m.owl().carry, m.w.things.has(lance.id), bin.held], ['lance', -1, false, -1]);
  });
  test('what is flying, what is about to go off and what is stuck to somebody are nobody\'s', () => {
    const m = new Match();
    m.w.supply.idle = true;
    m.put(0, 8, 26);
    m.hold(0, 'bat', 5);
    const at = () => m.lay('comet', 8.6, 26);
    for (const set of [{ fuse: 2 }, { flight: 1, vx: 0.1 }, { held: 1 }, { vx: 9 }]) {
      const t = at();
      Object.assign(t, set);
      assert.equal(m.w.inReach(m.owl()).best, null, JSON.stringify(set));
      m.tick({ 0: { buttons: interact } });
      assert.deepEqual([m.owl().hand?.id, m.owl().carry], ['bat', -1], JSON.stringify(set));
      if (m.w.things.has(t.id)) m.w.remove(t);
      m.run(14);
    }
  });
  test('empty wings still help themselves, and full ones do not', () => {
    const m = new Match();
    m.w.supply.idle = true;
    m.put(0, 8, 26);
    m.lay('magnum', 8.6, 26, 4);
    m.run(2);
    assert.deepEqual([m.owl().hand?.id, m.owl().hand?.charges], ['magnum', 4]);
    m.lay('sniper', 8.4, 26);
    m.run(10);
    assert.equal(m.owl().hand?.id, 'magnum');
  });
  test('an equipped weapon can still be thrown on purpose', () => {
    const m = new Match();
    m.w.supply.idle = true;
    m.put(0, 8, 24);
    m.hold(0, 'bat', 5);
    m.run(5, () => ({ 0: { buttons: BUTTON.alt } }));
    const [bat] = m.lying('bat');
    assert.equal(m.owl().hand?.id, 'bat');
    assert.ok(bat && bat.flight > 0 && bat.until === -1);
    assert.equal(bat.charges, 0);
    m.run(60);
    assert.equal(m.lying('bat').length, 0, 'a throw cannot duplicate a bat');
  });
});

describe('what is left behind', () => {
  test('it is where they were standing, on the floor, not going anywhere, and as they left it', () => {
    for (const dx of [0.2, 0.94, 1.29]) {
      const m = beside(dx);
      const { x, y } = m.owl().body;
      m.owl().hand!.mut = 'giant';
      m.tap(0, 30);
      const [bat] = m.lying();
      assert.ok(bat);
      assert.deepEqual([bat.charges, bat.mut, bat.vx, bat.vy, bat.pad], [5, 'giant', 0, 0, -1]);
      assert.ok(Math.hypot(bat.x - x, bat.y - y) < 0.01 && Math.abs(bat.z - m.w.floorAt(x, y, 1.9)) < 0.02, `${dx}: ${bat.x - x}, ${bat.y - y}, ${bat.z}`);
    }
  });
  test('half off a platform, it goes back from the edge; in the air, it goes to the floor under them', () => {
    const m = beside(0.8);
    m.tap(0, 20);
    const [bat] = m.lying();
    assert.ok(bat && Math.hypot(bat.x - PX, bat.y - PY) < 0.81 && Math.abs(bat.z - m.w.floorAt(PX + 0.5, PY, 1.9)) < 0.02);
    const jump = beside(1.05);
    const floor = jump.owl().body.z;
    jump.run(6, (i) => ({ 0: { buttons: i < 2 ? BUTTON.jump : 0 } }));
    const up = jump.owl().body.z - floor;
    assert.ok(up > 0.3);
    if (Math.abs(up - 0.2) < TAKE.up) {
      jump.tap(0, 30);
      assert.equal(jump.owl().hand?.id, 'lance');
      assert.ok(Math.abs(jump.lying()[0]!.z - floor) < 0.02);
    }
  });
  test('left on the lift, it goes up with the lift; left on a belt, it goes where the belt goes', () => {
    const m = new Match();
    m.w.supply.idle = true;
    const lift = MAPS.deadletter.layout.find((p) => p.path && !p.path.loop && p.size)!;
    // Wait for it to be down.
    const low = (lift.z ?? 0) + lift.size!.h;
    for (let i = 0; i < 600 && Math.abs(m.w.floorAt(lift.x, lift.y, low + 0.1) - low) > 0.01; i++) m.tick();
    m.put(0, lift.x, lift.y, low);
    m.hold(0, 'bat', 5);
    m.lay('pan', lift.x + 0.5, lift.y).z = low;
    m.tap(0, 1);
    const [bat] = m.lying('bat');
    assert.ok(bat);
    let high = 0;
    for (let i = 0; i < 100; i++) {
      m.tick();
      high = Math.max(high, bat.z);
      assert.ok(Math.abs(bat.z - m.w.floorAt(bat.x, bat.y, bat.z + 0.1)) < 0.12, `tick ${i}`);
    }
    assert.ok(high > low + 0.5, `up to ${high.toFixed(1)} from ${low.toFixed(1)}`);
    const belt = MAPS.deadletter.layout.find((p) => p.belt && p.size && p.size.w > 4)!;
    const on = (belt.z ?? 0) + belt.size!.h;
    m.put(0, belt.x, belt.y, on);
    m.lay('sniper', belt.x + 0.4, belt.y).z = on;
    m.tap(0, 0);
    const [pan] = m.lying('pan');
    const from = pan!.x;
    m.run(20);
    assert.ok(Math.abs(pan!.x - from) + Math.abs(pan!.y - belt.y) > 0.5, 'it is a belt');
  });
  test('four seconds by the clock, whoever is standing over it, and not a tick more', () => {
    const m = beside(0.65);
    m.tick({ 0: { buttons: interact } });
    const [bat] = m.lying();
    m.run(TAKE.lasts * 30 - 1);
    assert.ok(m.w.things.has(bat!.id), 'three seconds and twenty-nine ticks');
    m.run(1);
    assert.ok(!m.w.things.has(bat!.id), 'four');
  });
  test('and so with whatever somebody died with, both of them, once each', () => {
    const m = new Match();
    m.w.supply.idle = true;
    m.put(1, 8, 26);
    m.hold(1, 'sniper', 2);
    m.hold(1, 'aegis', 1);
    m.w.hurt(m.owl(1), { amount: 999, kind: 'slap', cause: -1, dx: 1, dy: 0, knock: 0, lift: 0, stun: 0, key: 'x' });
    assert.deepEqual(m.lying().map((t) => [t.spec.weapon, t.charges]).sort(), [['aegis', 1], ['sniper', 2]]);
    assert.ok(m.lying().every((t) => Math.hypot(t.x - 8, t.y - 26) < 0.4 && t.vx === 0 && t.vy === 0));
    m.run(TAKE.lasts * 30 + 1);
    assert.equal(m.lying().length, 0);
  });
  test('platforms, thrown weapons, furniture and lit fuses go by their own clocks', () => {
    const m = beside(3);
    m.lay('pan', 8, 26);
    m.hold(1, 'bat', 5);
    m.run(5, () => ({ 1: { buttons: BUTTON.alt } }));
    const thrown = m.lying('bat')[0]!;
    m.run(TAKE.lasts * 30 + 30);
    assert.ok([...m.w.things.values()].some((t) => t.pad === 0), 'the gold platform');
    assert.ok(m.lying('pan').length === 1 && !m.w.things.has(thrown.id));
    const lit = beside(0.65, 'maul');
    lit.owl().hand = { id: 'duck', charges: 2, mut: 'none' };
    lit.tap();
    const duck = lit.lying('duck')[0]!;
    duck.fuse = 6;
    lit.run(TAKE.lasts * 30 + 10);
    assert.ok(lit.w.things.has(duck.id), 'somebody set it off, so it is a bomb now');
  });
  test('the platform starts counting once: not again for the swap, or for what was left on it, or for that being taken', () => {
    const m = beside(0.4);
    m.w.supply.idle = false;
    const pad = m.w.supply.pads[0]!;
    m.tap();
    const from = pad.left;
    assert.ok(from > 5 && pad.thing === -1);
    let was = from;
    for (let i = 0; i < 100; i++) {
      // The old one is on the platform, and is taken back and put down again while it counts.
      m.tick({ 0: { buttons: i % 24 < 2 ? interact : 0 } });
      assert.ok(pad.left < was || pad.left === 0, `tick ${i}: ${was} to ${pad.left}`);
      was = pad.left;
    }
    assert.ok(Math.abs(from - was - 100 / 30) < 0.01);
    assert.ok(m.lying().every((t) => t.pad === -1));
  });
  test('anybody can have it, with what was left in it', () => {
    const m = beside(0.65);
    m.put(1, PX + 0.65, PY + 1.6);
    m.run(2, () => ({ 0: { buttons: interact } }));
    m.run(12);
    // They walk over it with nothing in their wings.
    m.put(1, PX + 0.65, PY + 0.4);
    m.run(2);
    assert.deepEqual([m.owl(1).hand?.id, m.owl(1).hand?.charges, m.owl(0).hand?.id, m.lying().length], ['bat', 5, 'lance', 0]);
  });
  test('and so can whoever put it down, by asking again: two taps are not asking again', () => {
    const m = beside(1.05);
    const bin = m.w.spawn('trash', PX + 1.6, PY, m.owl().body.z, -1)!;
    m.run(8, (i) => ({ 0: { buttons: i % 4 < 2 ? interact : 0 } }));
    assert.deepEqual([m.owl().hand?.id, m.owl().carry, bin.held], ['lance', -1, -1], 'twice in a fifth of a second');
    m.run(12);
    m.tap();
    assert.deepEqual([m.owl().hand?.id, m.owl().hand?.charges, m.lying('lance')[0]?.charges], ['bat', 5, lance]);
    m.run(12);
    m.tap();
    assert.deepEqual([m.owl().hand?.id, m.owl().hand?.charges], ['lance', lance]);
    // However long they go on, there are two weapons and not three.
    for (let i = 0; i < 9; i++) m.run(12).tap();
    assert.equal(m.lying().length + 1, 2);
  });
  test('two of them ask at once: one gets it, the other keeps what they had', () => {
    for (const first of [0, 1]) {
      const m = new Match();
      m.gold('lance');
      m.put(first, PX + 0.9, PY);
      m.put(1 - first, PX - 0.9, PY);
      m.hold(0, 'bat', 5);
      m.hold(1, 'pan', 3);
      m.run(1);
      m.run(2, () => ({ 0: { buttons: interact }, 1: { buttons: interact } }));
      m.run(10);
      const hands = [m.owl(0).hand!, m.owl(1).hand!];
      assert.equal(hands.filter((h) => h.id === 'lance').length, 1);
      assert.deepEqual([...hands.map((h) => h.id), ...m.lying().map((t) => t.spec.weapon!)].sort(), ['bat', 'lance', 'pan']);
      assert.ok(m.owl(0).carry < 0 && m.owl(1).carry < 0);
      const lost = m.owl(0).hand!.id === 'lance' ? m.owl(1).hand! : m.owl(0).hand!;
      assert.deepEqual([lost.id, lost.charges], lost.id === 'pan' ? ['pan', 3] : ['bat', 5]);
    }
  });
  test('with the street as full as it gets, nothing is lost and nothing is doubled', () => {
    const m = beside(0.65);
    m.hold(0, 'aegis', 1);
    while (m.w.things.size < MAPS.deadletter.layout.length + LIMITS.extras) m.w.spawn('trash', 3 + (m.w.things.size % 20), 28, 0.9, -1);
    assert.equal(m.w.spawn('trash', 3, 28, 0.9, -1), null, 'full');
    m.tap();
    assert.deepEqual([m.owl().hand?.id, m.lying().map((t) => [t.spec.weapon, t.charges])], ['lance', [['bat', 5]]]);
    m.w.hurt(m.owl(), { amount: 999, kind: 'slap', cause: -1, dx: 1, dy: 0, knock: 0, lift: 0, stun: 0, key: 'x' });
    assert.deepEqual(m.lying().map((t) => t.spec.weapon).sort(), ['aegis', 'bat', 'lance']);
    m.run(TAKE.lasts * 30 + 2);
    assert.equal(m.lying().length, 0);
  });
  test('the server sends pickup state and the exact time left on dropped weapons', () => {
    const m = beside(0.65);
    const gold = m.m.snapshot(true).o!.find((r) => r[8] !== undefined)!;
    assert.deepEqual([gold[8], gold.length], [lance, 9], 'the platform has no expiry');
    m.tick({ 0: { buttons: interact } });
    const [bat] = m.lying();
    const row = m.rows.find((r) => r[0] === bat!.id)!;
    assert.deepEqual([row[8], row[9]], [5, 4000]);
    m.run(45);
    assert.deepEqual(m.m.snapshot(true).o!.find((r) => r[0] === bat!.id)!.slice(8), [5, 2500]);
  });
});

describe('Mayhem is as it was', () => {
  test('E there reaches as far as it did, throws the old one down, and leaves it for as long as it did', () => {
    const s = new Street();
    s.put(0, 9, 8);
    s.give(0, 'bat');
    const t = s.w.spawn('lance', 9.9, 8, 0, -1)!;
    s.click(0, 0, 'interact', 0.1);
    assert.equal(s.owl(0).hand?.id, 'lance');
    const bat = s.find('bat');
    assert.ok(bat.until === -1 && bat.ttl > 10 && !s.w.things.has(t.id));
    assert.equal(s.m.snapshot(true).ar, undefined);
    assert.ok(s.m.snapshot(true).o!.every((r) => r.length === 8));
  });
});

describe('free-for-all ownership and the Aurum magazine', () => {
  const shooting = () => ({ 0: { buttons: attack } });
  function equipped(id: WeaponId, n = weapon(id).charges): Match {
    const m = new Match(2);
    m.w.supply.idle = true;
    m.put(0, 8, 26);
    m.hold(0, id, n);
    return m;
  }

  test('all hand weapons except the rifle survive spending more than their old allowance', () => {
    for (const id of WEAPON_IDS) {
      if (id === 'wing' || id === 'aurum' || weapon(id).slot !== 'weapon') continue;
      const m = equipped(id);
      const held = m.owl().hand;
      m.w.useUp(m.owl(), weapon(id).charges + 1);
      assert.equal(m.owl().hand, held, id);
      assert.equal(m.owl().hand?.charges, weapon(id).charges, id);
    }
    const m = equipped('magnum', 1).run(150, shooting);
    assert.ok(m.owl().stats.swings > 1);
    assert.equal(m.owl().hand?.id, 'magnum');
    assert.ok(!m.events.some(e => e.k === 'fx' && e.id === 'snap'));
  });

  test('32 rounds, a two-second pause even with fire held, then another magazine', () => {
    const m = equipped('aurum');
    const f = m.owl();
    for (let i = 0; i < 200 && !f.hand?.reloadAt; i++) m.tick(shooting());
    assert.deepEqual([f.hand?.id, f.hand?.charges, f.stats.swings], ['aurum', 0, 32]);
    assert.equal(f.hand?.reloadAt, m.w.tick + 60);
    assert.equal(m.m.snapshot(true).q?.find(r => r[0] === 0)?.[14], 60);
    m.run(59, i => ({ 0: { buttons: attack | (i % 2 ? reload : 0) } }));
    assert.deepEqual([f.hand?.charges, f.stats.swings], [0, 32]);
    m.tick(shooting());
    assert.equal(f.hand?.charges, 32);
    assert.equal(f.hand?.reloadAt, undefined);
    m.tick(shooting());
    assert.deepEqual([f.hand?.charges, f.stats.swings], [31, 33]);
    m.run(200, shooting);
    assert.ok(f.stats.swings > 64);
  });

  test('R tops up a partial magazine, even on the tick of the shot, and does nothing at full', () => {
    const m = equipped('aurum');
    const f = m.owl();
    m.tick({ 0: { buttons: reload } });
    assert.equal(f.hand?.reloadAt, undefined);
    m.tick(shooting());
    m.tick({ 0: { buttons: reload } });
    assert.deepEqual([f.hand?.charges, f.hand?.reloadAt], [31, m.w.tick + 60]);
    m.run(60, () => ({ 0: { buttons: reload } }));
    assert.deepEqual([f.hand?.charges, f.hand?.reloadAt, f.stats.swings], [32, undefined, 1]);
    const full = equipped('aurum', 9);
    full.tick({ 0: { buttons: attack | reload } });
    full.run(59, shooting);
    assert.deepEqual([full.owl().hand?.charges, full.owl().stats.swings], [9, 0]);
    full.tick();
    assert.equal(full.owl().hand?.charges, AURUM.magazine);
  });

  test('a swap preserves an empty magazine, never transfers a timer or refills the replacement', () => {
    const m = equipped('aurum', 1).run(3, shooting);
    assert.ok(m.owl().hand?.reloadAt);
    m.lay('magnum', 8.75, 26);
    m.tap(0, 12);
    assert.equal(m.lying('aurum')[0]?.charges, 0);
    const f = m.put(1, 8, 27);
    m.tap(1);
    assert.deepEqual([f.hand?.id, f.hand?.charges], ['aurum', 0]);
    assert.equal(f.hand?.reloadAt, m.w.tick + 59);
    m.run(58);
    assert.equal(f.hand?.charges, 0);
    m.tick();
    assert.deepEqual([f.hand?.charges, f.hand?.reloadAt], [32, undefined]);
    assert.deepEqual(m.owl().hand, { id: 'magnum', charges: weapon('magnum').charges, mut: 'none' });
  });

  test('a death ends a reload and drops the rounds still in the rifle. Items are finite', () => {
    const m = equipped('aurum', 7);
    const f = m.owl();
    m.hold(0, 'aegis', 1);
    m.run(45, () => ({ 0: { buttons: BUTTON.item | reload } }));
    assert.equal(f.item, null);
    assert.ok(f.hand?.reloadAt);
    m.w.hurt(f, { amount: 999, kind: 'slap', cause: -1, dx: 1, dy: 0, knock: 0, lift: 0, stun: 0, key: 'out' });
    assert.equal(f.hand, null);
    m.run(25);
    assert.equal(m.lying('aurum')[0]?.charges, 7);
    m.run(300);
    assert.equal(f.hand, null);
  });

  test('the Rare Aurum uses ordinary platforms in the Well. Other modes still use up their guns', () => {
    const m = new Match();
    assert.equal(weapon('aurum').rarity, 'rare');
    assert.deepEqual(POWER, ['lance', 'sniper', 'maul']);
    assert.deepEqual([...m.w.rules.stock!.ordinary!, ...POWER].sort(), [...ROSTER].sort());
    m.w.rules.off = WEAPON_IDS.filter(id => id !== 'aurum');
    assert.equal(m.w.supply.pick(0, false), 'aurum');
    assert.equal(m.w.supply.pick(2, true), null);
    const rifle = m.w.supply.fill(m.w.supply.pads[1]!, 1, 'aurum')!;
    assert.equal(rifle.charges, 32);
    const old = new Street();
    old.give(0, 'aurum');
    old.owl(0).hand!.charges = 1;
    old.run(0.25, () => ({ 0: { buttons: attack | reload } }));
    assert.equal(old.owl(0).hand, null);
  });
});
