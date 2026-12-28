import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { GameClient } from '../../src/client/net/game.ts';
import { TICK_DT } from '../../src/shared/constants.ts';
import type { Snapshot } from '../../src/shared/protocol.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { TAKE } from '../../src/shared/sim/chaos/reach.ts';
import { type ThingKind } from '../../src/shared/sim/chaos/things.ts';
import { weapon, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import type { Fighter } from '../../src/shared/sim/chaos/world.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { ROSTER, trialRules } from '../../src/shared/sim/ffa/trials.ts';
import { aloft, BUTTON, type Input, NO_INPUT } from '../../src/shared/sim/movement.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';

/**
 * Free-for-all's hands and feet from the far end of a connection: the screen of whoever is pressing the buttons, against the
 * server that decides. The real client and the real match, with messages that take `away` ticks each way.
 */
const MS = TICK_DT * 1000;
type Act = Partial<Input>;
class Online {
  readonly m: FreeForAll;
  readonly me = new GameClient();
  readonly heard: RoundEvent[] = [];
  private readonly up: Array<{ at: number; s: number; i: Input }> = [];
  private readonly down: Array<{ at: number; snap: Snapshot }> = [];
  private n = 0;
  private ack = -1;
  private held: Input = NO_INPUT;
  private next: Act = {};
  constructor(private readonly away: number, map: 'deadletter' | 'corner' = 'deadletter') {
    this.m = new FreeForAll({ slots: [0, 1], seed: 5, map, humor: 'clean', rules: map === 'deadletter' ? trialRules('well') : {} });
    this.m.world.supply.idle = true;
    Object.assign(this.me, { slot: 0, playing: true, map: this.m.world.map });
    this.me.clock.seed(0, 0);
    this.me.readInput = () => ({ ...NO_INPUT, aim: 0, ...this.next });
    this.me.sendInput = (s, i) => this.up.push({ at: this.n + this.away, s, i: { ...i } });
    this.me.onEvents = (e) => this.heard.push(...e);
    this.put(1, 4, 27.5);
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
  lay(id: WeaponId, x: number, y: number, charges = weapon(id).charges) {
    const t = this.w.spawn(id as ThingKind, x, y, this.w.floorAt(x, y, 1.9), -1)!;
    t.charges = charges;
    return t;
  }
  tick(act: Act = {}): this {
    this.next = act;
    this.n++;
    while (this.up[0] && this.up[0].at <= this.n - 1 + 0) {
      const q = this.up.shift()!;
      this.ack = q.s;
      this.held = q.i;
      break;
    }
    this.m.tick(new Map([[0, this.held]]));
    this.held = { ...this.held, dash: false };
    if (this.m.tickCount % 2 === 0 || this.n < 3) {
      const full = this.n < 3;
      const snap = { t: 'snap', r: 1, k: this.m.tickCount, n: this.n * MS, a: [[0, this.ack]], ...this.m.snapshot(full), ...(full ? { full: 1 } : {}) } satisfies Snapshot;
      this.down.push({ at: this.n + this.away, snap: JSON.parse(JSON.stringify(snap)) as Snapshot });
    }
    while (this.down[0] && this.down[0].at <= this.n) this.me.onSnapshot(this.down.shift()!.snap, this.n * MS);
    this.me.update(MS, this.n * MS);
    return this;
  }
  run(ticks: number, act: (i: number) => Act = () => ({})): this {
    for (let i = 0; i < ticks; i++) this.tick(act(i));
    return this;
  }
  get now() { return this.n * MS; }
  get seen() {
    return this.me.view(this.n * MS).owls.find((o) => o.slot === 0)!;
  }
}

describe('the air dash on your own screen, and on the server', () => {
  for (const away of [1, 4, 8]) {
    test(`${away} ticks away: it starts on the press, it is never taken back, and both end up in the same place`, () => {
      const g = new Online(away);
      g.put(0, 12, 26);
      g.run(30);
      const line: Array<{ x: number; y: number; z: number }> = [];
      let worst = 0;
      const go = (n: number, act: (i: number) => Act) => {
        for (let i = 0; i < n; i++) {
          g.tick(act(i));
          line.push({ x: g.seen.x, y: g.seen.y, z: g.seen.z });
          worst = Math.max(worst, g.me.correction);
        }
      };
      go(7, (i) => ({ x: 1, buttons: i < 2 ? BUTTON.jump : 0 }));
      const y = g.seen.y;
      go(3, (i) => ({ x: 0, y: -1, dash: i === 0 }));
      assert.ok(g.seen.sidestep && y - g.seen.y > 0.6, 'sideways, before the server has heard about it');
      go(6, (i) => ({ dash: i % 2 === 0 }));
      go(50, () => ({}));
      assert.ok(worst < 0.12, `corrected by ${worst.toFixed(3)}`);
      const f = g.owl().body;
      assert.ok(!aloft(f) && Math.hypot(g.seen.x - f.x, g.seen.y - f.y, g.seen.z - f.z) < 0.05);
      assert.ok(line.slice(1).every((p, i) => Math.hypot(p.x - line[i]!.x, p.y - line[i]!.y, p.z - line[i]!.z) < 0.8), 'no jumps');
      assert.equal(g.seen.sidestep, false);
    });
  }
  test('with nothing pushed and no mouse, both of them know which way that is', () => {
    const g = new Online(4);
    g.put(0, 12, 26);
    g.owl().body.a = 2.4;
    g.run(30);
    let worst = 0;
    for (let i = 0; i < 40; i++) {
      g.tick({ aim: undefined, buttons: i < 2 ? BUTTON.jump : 0, dash: i === 7 });
      worst = Math.max(worst, g.me.correction);
    }
    assert.ok(g.owl().body.x < 11 && worst < 0.12, `${g.owl().body.x.toFixed(1)}, corrected by ${worst.toFixed(3)}`);
  });
  test('the display says there is one, then that there is not, then that there is', () => {
    const g = new Online(3);
    g.put(0, 12, 26);
    g.run(20);
    g.run(6, (i) => ({ buttons: i < 2 ? BUTTON.jump : 0 }));
    assert.equal(g.seen.cool, 0);
    g.run(2, (i) => ({ x: 1, dash: i === 0 }));
    assert.equal(g.seen.cool, 1);
    g.run(50);
    assert.equal(g.seen.cool, 0);
  });
});

describe('what the screen says E will do is what E does', () => {
  const [PX, PY] = MAPS.deadletter.pads[0]!;
  test('for all fourteen, from all round the platform, near and far', () => {
    let taken = 0;
    let left = 0;
    for (const id of ROSTER) for (const [dx, dy] of [[0.65, 0], [0.96, 0], [-1.05, 0], [0, 1.25], [0.95, 0.95], [1.4, 0], [0, -1.6]] as const) {
      const g = new Online(2);
      g.w.supply.fill(g.w.supply.pads[0]!, 0, id);
      g.put(0, PX + dx, PY + dy);
      const item = weapon(id).slot === 'item';
      g.owl().hand = { id: id === 'bat' ? 'pan' : 'bat', charges: 3, mut: 'none' };
      if (item) g.owl().item = { id: 'aegis', charges: 1, mut: 'none' };
      const full = [...g.w.things.values()].find((t) => t.pad === 0)!.charges;
      g.run(12);
      const o = g.me.offer(g.now);
      const from = `${id} from ${dx}, ${dy}`;
      g.run(2, () => ({ buttons: BUTTON.interact })).run(8);
      const got = item ? g.owl().item! : g.owl().hand!;
      if (o) {
        assert.deepEqual([o.id, o.uses, o.instead], [id, full, item ? 'aegis' : id === 'bat' ? 'pan' : 'bat'], from);
        assert.deepEqual([got.id, got.charges], [id, full], from);
        assert.deepEqual([g.seen.weapon, g.seen.charges], [g.owl().hand!.id, g.owl().hand!.charges], 'and the display agrees with the server afterwards');
        taken++;
      } else {
        assert.deepEqual([got.id, got.charges], item ? ['aegis', 1] : [id === 'bat' ? 'pan' : 'bat', 3], from);
        left++;
      }
    }
    assert.ok(taken >= ROSTER.length * 4 && left >= ROSTER.length * 2, `${taken} and ${left}`);
  });
  test('two of them in reach: the nearer one, on both sides', () => {
    const g = new Online(2);
    g.put(0, 8, 26);
    g.owl().hand = { id: 'bat', charges: 3, mut: 'none' };
    g.lay('sniper', 8.9, 26, 2);
    g.lay('magnum', 8, 25.4, 4);
    g.run(12);
    assert.equal(g.me.offer(g.now)?.id, 'magnum');
    g.run(2, () => ({ buttons: BUTTON.interact })).run(6);
    assert.equal(g.owl().hand?.id, 'magnum');
  });
  test('what somebody left counts down by the server\'s clock, is not offered while it settles, and is gone when it says', () => {
    const g = new Online(3);
    g.put(0, 8, 26);
    g.owl().hand = { id: 'bat', charges: 3, mut: 'none' };
    g.lay('sniper', 8.9, 26, 2);
    g.run(12);
    g.run(1, () => ({ buttons: BUTTON.interact }));
    while (g.owl().hand?.id !== 'sniper') g.tick();
    const at = g.m.tickCount;
    g.run(6);
    assert.equal(g.me.offer(g.now), null, 'not yet');
    g.run(10);
    const o = g.me.offer(g.now)!;
    assert.deepEqual([o.id, o.uses, o.instead], ['bat', 3, 'sniper']);
    assert.ok(Math.abs(o.left! - (TAKE.lasts - (g.m.tickCount - at) / 30)) < 0.12, `${o.left}`);
    let gone = -1;
    for (let i = 0; i < 130 && gone < 0; i++) if (!g.tick().me.offer(g.now)) gone = g.m.tickCount - at;
    assert.ok(Math.abs(gone - TAKE.lasts * 30) <= 4, `${gone} ticks`);
  });
  test('holding fire through a swap swings nothing on your screen that it does not swing on the server', () => {
    const g = new Online(4);
    g.put(0, 8, 26);
    g.owl().hand = { id: 'bat', charges: 6, mut: 'none' };
    // Behind them, where the bat is not going to knock it across the room.
    g.lay('pan', 7.1, 26, 8);
    g.run(30, () => ({ buttons: BUTTON.attack }));
    g.run(2, () => ({ buttons: BUTTON.attack | BUTTON.interact }));
    g.run(4, () => ({ buttons: BUTTON.attack }));
    g.heard.length = 0;
    g.run(50, () => ({ buttons: BUTTON.attack }));
    assert.equal(g.owl().hand?.id, 'pan');
    assert.ok(!g.heard.some((e) => e.k === 'swing' && e.p === 0));
    g.run(2);
    g.run(6, () => ({ buttons: BUTTON.attack }));
    assert.ok(g.heard.some((e) => e.k === 'swing' && e.p === 0), 'and a new press does');
  });
  test('a delayed client sees the real magazine and stops predicting attacks during a reload', () => {
    const g = new Online(3);
    g.put(0, 8, 26).hand = { id: 'aurum', charges: 2, mut: 'none' };
    g.run(24, () => ({ buttons: BUTTON.attack }));
    assert.equal(g.seen.charges, 0);
    assert.ok(g.seen.reloadTicks! > 0);
    g.heard.length = 0;
    g.run(24, () => ({ buttons: BUTTON.attack }));
    assert.ok(!g.heard.some(e => e.k === 'swing' && e.p === 0));
    g.run(36);
    assert.equal(g.seen.reloadTicks, 0);
    assert.equal(g.seen.charges, 32);
  });
  test('there is no such thing in Mayhem', () => {
    const g = new GameClient();
    assert.equal(g.offer(), null);
  });
});
