import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import { Color, Fog, Group, type Mesh, type Object3D, PointLight, Scene, Vector3 } from 'three';
import type { OwlView } from '../../src/client/net/game.ts';
import { Actor } from '../../src/client/render3d/actor.ts';
import { armsOf, handAt } from '../../src/client/render3d/arms.ts';
import { AFTER, Doom } from '../../src/client/render3d/doom.ts';
import { FEEL } from '../../src/client/render3d/feel.ts';
import { Flares } from '../../src/client/render3d/flares.ts';
import type { Fx } from '../../src/client/render3d/fx.ts';
import { HOLDS } from '../../src/client/render3d/holds.ts';
import type { Library } from '../../src/client/render3d/library.ts';
import { apart, PIECES } from '../../src/client/render3d/parts.ts';
import { PERSONAS } from '../../src/client/render3d/personas.ts';
import { Recoil } from '../../src/client/render3d/recoil.ts';
import { Spring } from '../../src/client/render3d/spring.ts';
import { mains, toyMaterial } from '../../src/client/render3d/toy.ts';
import { Lens } from '../../src/client/render3d/view.ts';
import { Warp, WAVES } from '../../src/client/render3d/warp.ts';
import { BIRD_IDS, type BirdId } from '../../src/shared/looks.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { weapon, WEAPON_IDS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { library } from '../helpers/models.ts';

const DT = 1 / 60;
const owl = (more: Partial<OwlView> = {}): OwlView => ({
  slot: 0, x: 5, y: 5, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: true, z: 0, hp: 300, dead: 0, weapon: null, charges: 6, giant: false,
  item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false, ...more,
});
const around = { threat: null, other: null, leading: false, won: false, calm: false };
const HELD = Object.keys(HOLDS) as WeaponId[];
let lib: Library;
const made = (bird: BirdId, o: Partial<OwlView>, seconds = 1.2): Actor => {
  const a = new Actor(lib, { bird, color: 'rose', hat: 'none' }, 1, toyMaterial());
  for (let t = 0; t < seconds; t += DT) a.update(DT, owl(o), around);
  return a;
};
/** Where on the weapon a hand is meant to be, and where the hand is. */
const gap = (a: Actor, id: WeaponId, which: 'main' | 'other'): number => {
  const hold = HOLDS[id]!;
  let mesh: Object3D | null = null;
  a.root.traverse((o) => void ((o as Object3D & { part?: Map<string, Group> }).part && (mesh = o)));
  a.root.updateMatrixWorld(true);
  const at = new Vector3(...(which === 'main' ? hold.main : hold.other!)).applyMatrix4(mesh!.matrixWorld);
  const side = which === 'main' ? hold.hand : hold.hand === 'R' ? 'L' : 'R';
  const arms = (a as unknown as { arms: NonNullable<ReturnType<typeof armsOf>> }).arms;
  return handAt(arms[side], new Vector3()).distanceTo(at);
};

describe('How weapons feel', () => {
  before(async () => {
    lib = await library();
  });
  test('a spring gets about as far as it was told, comes back, and does not mind a slow computer', () => {
    for (const [hz, ring] of [[2, 0.8], [3.1, 0.62], [8, 0.5]] as const) for (const dt of [1 / 144, 1 / 60, 1 / 20]) {
      const s = new Spring(hz, ring);
      s.kick(1);
      let most = 0;
      for (let t = 0; t < 4; t += dt) most = Math.max(most, s.step(dt));
      // A fast one is there and back between two frames of a slow computer. It must not do anything worse than be missed.
      assert.ok(most > (dt * hz > 0.2 ? 0 : 0.6) && most < 1.15, `${hz} Hz at ${Math.round(1 / dt)} fps: ${most.toFixed(2)}`);
      assert.ok(Math.abs(s.x) < 0.01, 'and it is still again');
    }
  });
  test('every item has its own numbers, and nothing legendary holds the picture for longer than the brief allows', () => {
    for (const id of WEAPON_IDS) {
      const { pause } = FEEL[id];
      assert.ok(pause.hit <= pause.crit && pause.crit <= Math.max(pause.out, pause.crit));
      for (const ms of Object.values(pause)) assert.ok(ms >= 0 && ms <= 75, `${id}: ${ms} ms`);
    }
    assert.notDeepEqual(FEEL.magnum.kick, FEEL.sniper.kick);
  });
  test('all eight of them can hold everything there is to hold, in both hands if it takes both', () => {
    for (const bird of BIRD_IDS) for (const id of HELD) {
      const slow = weapon(id).primary === 'charge' || weapon(id).primary === 'draw';
      const a = made(bird, { weapon: id });
      let [main, other] = [9, 9];
      for (let i = 0; i < 36; i++) {
        a.update(DT, owl({ weapon: id, aiming: true }), around);
        // Windows 98 is sometimes in two places at once. Give him a moment to be in one of them.
        if (i < 20) continue;
        main = Math.min(main, gap(a, id, 'main'));
        if (HOLDS[id]!.other) other = Math.min(other, gap(a, id, 'other'));
      }
      assert.ok(main < 0.12, `${bird} has let go of the ${id}: ${main.toFixed(2)}`);
      // Mochi's arms are three tenths of a tile long and there is a whole Mochi in the way.
      if (HOLDS[id]!.other && !slow && bird !== 'mochi') assert.ok(other < 0.36, `${bird}'s other hand is nowhere near the ${id}: ${other.toFixed(2)}`);
      a.dispose();
    }
  });
  test('nobody\'s arms grow, however long they hold on, and least of all somebody who is only redrawn twelve times a second', () => {
    for (const bird of BIRD_IDS) for (const id of ['sniper', 'magnum', 'pan'] as const) {
      const a = made(bird, { weapon: id }, 1);
      const wing = () => a.rig.get('wingR')!.scale.x;
      let most = 0;
      for (let i = 0; i < 180; i++) {
        if (i % 60 === 20) a.fired(id);
        a.update(DT, owl({ weapon: id, aiming: i % 90 > 40 }), around);
        most = Math.max(most, wing());
      }
      assert.ok(most < 2.4, `${bird} with a ${id}: ${most.toFixed(1)} times the wing they came with`);
      a.dispose();
    }
  });
  test('a maul reaches the ground when the rules say it does, and not before', () => {
    for (const bird of BIRD_IDS) {
      const a = made(bird, { weapon: 'maul' });
      const low = () => {
        a.root.updateMatrixWorld(true);
        return Math.min(a.handling.head.a.y, a.handling.head.b.y);
      };
      const { windup } = weapon('maul');
      a.fired('maul');
      let most = 0;
      let t = 0;
      for (; t < windup * 0.6; t += DT) a.update(DT, owl({ weapon: 'maul' }), around);
      most = low();
      assert.ok(most > PERSONAS[bird].tall * 0.6, `${bird} has it over their head first: ${most.toFixed(2)}`);
      for (; t < windup + DT * 2; t += DT) a.update(DT, owl({ weapon: 'maul' }), around);
      assert.ok(low() < 0.5, `${bird}: ${low().toFixed(2)} off the ground when it lands`);
      a.dispose();
    }
  });
  test('the parts that move were found, and between them they are the whole weapon', () => {
    for (const [id, pieces] of Object.entries(PIECES) as Array<[WeaponId, NonNullable<(typeof PIECES)[WeaponId]>]>) {
      const g = lib.props.get(id)!;
      const parts = apart(id, g);
      for (const p of pieces) assert.ok(parts.has(p.name), `${id} has no ${p.name}`);
      assert.equal([...parts.values()].reduce((n, q) => n + q.index!.count, 0), g.index!.count, `${id} has lost something`);
      // The same points, or every part would be sent to the graphics card again.
      for (const q of parts.values()) assert.equal(q.attributes.position, g.attributes.position);
    }
  });
  test('a kick goes up and comes back, and does nothing at all for somebody who has asked for none', () => {
    const r = new Recoil();
    r.fire(FEEL.lance.view);
    let most = 0;
    for (let t = 0; t < 3; t += DT) most = Math.max(most, r.step(DT, 0.8, false).up);
    assert.ok(most > 0.02 && most < 0.12, `${most}`);
    const end = r.step(DT, 0.8, false);
    for (const [k, v] of Object.entries(end)) assert.ok(Math.abs(v) < 0.004, `${k} is still ${v}`);
    r.fire(FEEL.lance.view);
    assert.deepEqual(r.step(DT, 0.8, true), { up: 0, side: 0, roll: 0, wide: 0, back: 0 });
    // Ten at once is not ten times as much of it.
    const s = new Recoil();
    for (let i = 0; i < 10; i++) s.jar(1);
    for (let t = 0; t < 0.4; t += DT) for (const v of Object.values(s.step(DT, 1, false))) assert.ok(Math.abs(v) < 0.09);
  });
  test('there are three lights and three waves, whatever happens', () => {
    const scene = new Scene();
    const f = new Flares(scene);
    for (let i = 0; i < 40; i++) f.flash(i, 0, 1, '#ffffff', 1 + (i % 4), 8, 0.2);
    assert.equal(scene.children.filter((o) => o instanceof PointLight).length, 3);
    for (let t = 0; t < 1; t += DT) f.step(DT);
    for (const o of scene.children) assert.equal((o as PointLight).intensity, 0);
    const w = new Warp();
    for (let i = 0; i < 30; i++) w.push(i, 0, 1, 3, 1);
    const lens = new Lens();
    lens.w = 800;
    lens.h = 450;
    w.step(DT, lens, 800, 450, true);
    assert.equal(w.waves.length, WAVES);
    for (const v of w.waves) for (const n of v.toArray()) assert.ok(Number.isFinite(n));
    w.step(DT, lens, 800, 450, false);
    assert.ok(w.waves.every((v) => v.w === 0), 'and none of it moves for somebody who has asked for less movement');
  });
  test('Zero Hour takes the power out from the middle, and gives all of it back', () => {
    let bits = 0;
    const fx = new Proxy({ low: 0, blasts: [], scars: { add: () => bits++ }, flares: { flash: () => bits++ } } as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : () => bits++), set: (t, k, v) => ((t[k as string] = v), true) }) as unknown as Fx;
    const warp = new Warp();
    const d = new Doom(new Scene(), fx, warp, new Recoil());
    const map = MAPS.corner;
    const step = (s: number) => {
      for (let t = 0; t < s; t += DT) d.step(DT, map, { x: 8, y: 7 }, () => 0, false, false);
    };
    assert.equal(d.power(3, 3), 1);
    for (let n = 10; n > 0; n--) {
      d.toll(n, 8, 7, 0, false, false);
      step(1);
    }
    assert.ok(d.dread > 0.8 && d.hush > 0.9, 'as bad as it gets, and dead quiet');
    assert.equal(d.power(3, 3), 0);
    d.blow(8, 7, 0, map, false);
    step(1);
    assert.equal(d.power(8, 7), 0);
    assert.ok(mains.value < 0.1);
    step(AFTER);
    assert.equal(d.power(8, 7), 1);
    assert.equal(mains.value, 1);
    const night = { moon: { color: new Color('#c3cfff') }, fill: { color: new Color('#8d8ce8') }, dim: 1 };
    assert.ok(Math.abs(d.paint(new Fog('#1d1f4a'), new Color('#ffffff'), night, false) - 1) < 0.02);
    assert.ok(bits > 50, 'and it was worth looking at');
    // Knocked out before zero, and the lights come back up.
    d.toll(5, 8, 7, 0, false, false);
    step(0.5);
    d.lapse();
    step(2);
    assert.ok(d.dread < 0.02 && !d.on);
    // A server that has gone quiet does not leave the street in the dark.
    d.toll(1, 8, 7, 0, false, false);
    step(4);
    assert.ok(!d.on && d.hush < 0.05);
  });
  test('stopping for a moment is over in a moment, and only looks like stopping', () => {
    const a = made('vex', { weapon: 'magnum' });
    a.pause(0.05);
    const o = owl({ weapon: 'magnum', x: 5 });
    for (let i = 0; i < 6; i++) a.update(DT, { ...o, x: 5 + i * 0.1 }, around);
    // Where they are is where the server says, pause or no pause.
    assert.ok(Math.abs(a.root.position.x - 5.5) < 1e-6);
    a.root.traverse((q) => {
      for (const v of [...(q as Mesh).position.toArray(), ...q.quaternion.toArray()]) assert.ok(Number.isFinite(v as number));
    });
    a.dispose();
  });
});
