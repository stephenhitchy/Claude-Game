import { Group, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import { cues } from '../cues.ts';
import type { Film3, Scene3 } from './demise.ts';
import { part, settle, smooth } from './spring.ts';
import { Tumble } from './tumble.ts';

/**
 * How somebody goes when it was one of the serious weapons. The first half second belongs to the weapon: nothing funny
 * happens in it. After that it belongs to gravity, and to whoever they were.
 *
 * Each of these throws a real body (tumble.ts) in the way that weapon would, with a little chance in it, so no two are the
 * same. What they do once they have stopped is small, and only then.
 */
const { sin, cos, min, max, PI, abs } = Math;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const UP = new Vector3(0, 1, 0);

interface Way {
  length: number;
  /** Tiles a second: along the blow, and up. */
  out: number;
  up: number;
  /** Radians a second: over backwards, round on the spot, and over sideways. */
  back?: number;
  round?: number;
  side?: number;
  bounce?: number;
  grip?: number;
  gravity?: number;
  /** Seconds before any of that, and what happens in them: `k` is how far through. */
  wait?: number;
  first?(s: Scene3, k: number): void;
  /** At the moment they are thrown. */
  go?(s: Scene3, b: Tumble): void;
  /** Every frame after that. */
  then?(s: Scene3, b: Tumble, t: number): void;
  /** Things they might do when they have finished. */
  after?: readonly After[];
  /** Which way up they were when it happened. Default is how they were standing. */
  held?(s: Scene3, k: number): void;
}
type After = 'leg' | 'peek' | 'wing' | 'flower' | 'none';
/** Bits of seed, so that everybody watching sees roughly the same thing. */
const chance = (s: Scene3, n: number) => abs(sin(s.seed * 12.9898 + n * 78.233) * 43758.5453) % 1;
const either = (s: Scene3, n: number) => (chance(s, n) < 0.5 ? -1 : 1);

/** Whoever they were, for the last time. `r` is seconds since they stopped. */
function ending(s: Scene3, b: Tumble, r: number, what: After): void {
  const { a, fx } = s;
  if (what === 'leg' && r > 0.12) {
    // One leg, straight up. Then not.
    const k = smooth(part(r, 0.12, 0.3)) * (1 - settle(part(r, 0.62, 0.7), 1));
    a.rig.turn('legR', -1.5 * k + 0.12 * k * sin(r * 40), 0, 0);
    a.limp.held = k > 0.02;
    if (r > 0.7) s.once('drop', () => fx.dust(s.x, s.y, 2));
  } else if (what === 'wing' && r > 0.15) {
    const k = smooth(part(r, 0.15, 0.36)) * (1 - settle(part(r, 0.74, 0.8), 1));
    a.rig.turn('wingR', -2.6 * k, 0, 0.3 * k).turn('wingR2', 0.3 * k * sin(r * 26));
    a.limp.held = k > 0.02;
  } else if (what === 'peek') {
    // Is anybody looking? They are. Right.
    const open = part(r, 0.2, 0.26) * (1 - part(r, 0.66, 0.7));
    s.face('dead', { open: open * 0.9, look: r > 0.36 && r < 0.52 ? -0.9 : r >= 0.52 ? 0.9 : 0 });
  } else if (what === 'flower' && r > 0.15) {
    const f = s.add('flower', 'flower');
    const k = settle(part(r, 0.15, 0.4), 3);
    f.position.copy(b.at).sub(a.root.position);
    f.position.y += b.thick * 0.7;
    f.scale.setScalar(max(0.001, k * (1 + 0.3 * sin(min(1, k) * 9) * (1 - k)) * 1.5));
  }
}

const bodies = new WeakMap<Scene3, { b: Tumble; done: number; what: After; feet: Vector3 }>();
function film(w: Way): Film3 {
  return {
    length: w.length,
    play(s) {
      const { a, t, fx } = s;
      const wait = w.wait ?? 0;
      let q = bodies.get(s);
      if (!q) {
        const b = new Tumble(a.persona.tall, a.persona.thick, s.ground);
        b.stand(s.x, s.z, s.y, a.root.rotation.y);
        a.root.rotation.y = 0;
        const after = w.after ?? ['leg', 'peek', 'wing', 'flower'];
        bodies.set(s, (q = { b, done: 0, what: s.calm ? 'none' : after[Math.floor(chance(s, 5) * after.length)]!, feet: new Vector3() }));
      }
      const { b } = q;
      if (t < wait) {
        w.first?.(s, t / wait);
        a.body.quaternion.copy(b.q);
        w.held?.(s, t / wait);
        return;
      }
      s.once('thrown', () => {
        Object.assign(b, { bounce: w.bounce ?? 0.34, grip: w.grip ?? 0.55, gravity: w.gravity ?? 24 });
        const k = 0.88 + 0.26 * chance(s, 1);
        const calm = s.calm ? 0.5 : 1;
        // Whatever a jump or a fall had already given them, they keep.
        b.at.y = s.z + b.tall / 2;
        b.at.x = s.x;
        b.at.z = s.y;
        b.shove(s.dx * w.out * k, w.up * (0.9 + 0.2 * chance(s, 2)), s.dy * w.out * k);
        // Over backwards is about the line across the blow.
        const [back, side, round] = [(w.back ?? 0) * (0.75 + 0.5 * chance(s, 3)) * calm, (w.side ?? 0) * either(s, 4) * calm, (w.round ?? 0) * either(s, 6) * (0.8 + 0.4 * chance(s, 7)) * calm];
        b.turn(s.dy * back + s.dx * side, round, -s.dx * back + s.dy * side);
        w.go?.(s, b);
        a.limp.reset();
      });
      a.rig.loose = 1;
      a.limp.held = false;
      const since = t - wait;
      const lying = b.rest > 0.16;
      s.face(since < 0.3 ? 'ouch' : lying ? 'dead' : b.air > 0.35 ? 'scared' : 'dizzy', { jaw: lying ? 0.2 : 0.8 });
      w.then?.(s, b, since);
      b.step(s.dt);
      for (const k of b.knocks.slice(0, 2)) {
        fx.low = max(0, k.wall ? k.y - 0.4 : k.y);
        cues.say(k.wall ? 'body-wall' : 'body-floor', k.x, k.z, k.y, min(1, k.speed / 14));
        if (k.wall) {
          fx.puffAt(k.x, k.z, k.y, -s.dx, -s.dy, 0.4, 0.24, 0.5);
          if (k.speed > 4) {
            fx.ring(k.x, k.z, 0.4 + k.speed * 0.06, '#fff0d8', 0.2, k.y);
            fx.sparks(k.x, k.z, k.y, s.calm ? 2 : 5, '#ffe9b8', 3);
          }
        } else if (k.speed > 3) {
          fx.slam(k.x, k.z, min(1.05, k.speed / 11), s.calm);
          // Cans, bins and anybody standing near feel that.
          fx.blasts.push({ x: k.x, y: k.z, r: min(1, k.speed * 0.07) });
        } else fx.dust(k.x, k.z, 1);
        if (k.speed > 5) fx.kick(min(0.2, k.speed * 0.012));
      }
      fx.low = 0;
      if (lying || since > w.length - wait - 1.1) q.done += s.dt;
      if (q.done > 0) ending(s, b, q.done, q.what);
      b.feet(q.feet);
      s.x = q.feet.x;
      s.y = q.feet.z;
      s.z = q.feet.y;
      s.floor = s.ground.floor(b.at.x, b.at.z, b.at.y) + 0.03;
      a.body.quaternion.copy(b.q);
      leave(s, w.length);
    },
  };
}
/** Off they go: thinner and thinner, with a feather. */
function leave(s: Scene3, length: number, x = s.x, y = s.y): void {
  const k = part(s.t, length - 0.32, length);
  if (k <= 0) return;
  s.a.toy.toy.uFade.value = 1 - k;
  s.once('gone', () => s.fx.feathers(x, y, max(0.2, s.z + 0.3), '#e8e4ff', s.calm ? 2 : 6, 0, 2));
}
const smoulder = (s: Scene3, b: Tumble, rate: number, size: number, color = '#6d6788') => {
  if (Math.random() < s.dt * rate) s.fx.smoke(b.at.x, b.at.z, b.at.y + 0.1, color, size);
};
const soot = (s: Scene3, k: number) => {
  s.a.toy.toy.uSoot.value = k;
};
const flash = (s: Scene3, color: string, k: number) => {
  s.a.toy.toy.uFlash.value.set(color);
  s.a.toy.toy.uFlashAmount.value = min(s.calm ? 0.3 : 1, k);
};
const v = new Vector3();
const q = new Quaternion();
const q2 = new Quaternion();

export const KNOCKOUTS: Record<string, Film3> = {
  /** Round, twice, and down. The coat is still going when the owl has stopped. */
  magnum: film({ length: 2.7, out: 5.2, up: 3.6, back: 2.5, round: 15, side: 1.5, bounce: 0.26 }),
  /** All of them goes at once, middle first, and everything else has to catch up. */
  sniper: film({
    length: 2.9, out: 15, up: 2.6, back: 1.4, side: 0.6, grip: 0.3, bounce: 0.38, after: ['leg', 'none', 'wing'],
    then: (s, b, t) => {
      const fold = 1 - smooth(part(t, 0.22, 0.6));
      s.a.rig.turn('spine', 0.9 * fold).turn('head', 0.5 * fold).turn('legL', -1.3 * fold).turn('legR', -1.3 * fold);
      if (b.rest <= 0 && b.air < 0.02 && !s.calm && Math.random() < s.dt * 40) s.fx.dust(b.at.x, b.at.z, 1);
    },
  }),
  /** Every one of them lands, and for as long as they are landing there is nowhere to fall. */
  aurum: film({
    length: 2.7, wait: 0.36, out: 3.2, up: 1.6, back: 3.4, round: 3, bounce: 0.16, grip: 0.8,
    first: (s, k) => {
      const beat = Math.floor(k * 5);
      s.once(`b${beat}`, () => {
        s.a.rig.jolt(3, rand(-6, 6));
        s.fx.sparks(s.x, s.y, s.z + s.a.persona.tall * rand(0.35, 0.75), s.calm ? 1 : 4, '#ffd45c', 4);
      });
      const j = 1 - ((k * 5) % 1);
      const side = beat % 2 ? 1 : -1;
      s.a.rig.turn('spine', -0.34 * j, 0.5 * side * j, 0.2 * side * j).turn('head', 0.4 * j, -0.5 * side * j).pair('wing', -0.4 * j, 0, 0.9 * j);
      flash(s, '#ffe9b0', 0.4 * j * j);
      s.x += s.dx * s.dt * 1.5;
      s.y += s.dy * s.dt * 1.5;
      s.face('ouch', { jaw: 1 });
    },
    then: (s) => flash(s, '#ffffff', 0),
  }),
  /** There is an owl. Then there is something exactly the shape of one. */
  lance: {
    length: 3,
    play(s) {
      const { t, a, fx } = s;
      const tall = a.persona.tall;
      const burn = 1 - part(t, 0.02, 0.3);
      soot(s, 1);
      flash(s, burn > 0.6 ? '#fff0c8' : '#ff7a24', burn ** 1.4);
      const crack = part(t, 0.7, 0.82);
      const go = smooth(part(t, 0.82, 1.5));
      a.rig.pair('wing', -0.3, 0, 0.5);
      // One blink, from inside it.
      s.face('scared', { open: t < 0.42 || (t > 0.54 && t < 0.6) ? 0 : 1, jaw: 0 });
      if (crack > 0) s.once('crack', () => {
        cues.say('body-ash', s.x, s.y, s.z + tall * 0.5);
        fx.sparks(s.x, s.y, s.z + tall * 0.7, s.calm ? 2 : 7, '#ff8a3a', 2.4);
      });
      a.body.position.x = crack > 0 && go <= 0 ? 0.02 * sin(t * 90) : 0;
      a.body.rotation.z = 0.1 * crack * either(s, 1);
      if (go > 0) {
        // From the top down, into a heap, and the wind has it.
        a.body.scale.set(1 + go * 0.35, max(0.02, 1 - go), 1 + go * 0.35);
        if (go < 1) for (let i = 0; i < (s.calm ? 1 : 3); i++) {
          const h = tall * (1 - go) * rand(0.6, 1.1);
          if (i < 2) fx.smoke(s.x + rand(-0.22, 0.22), s.y + rand(-0.22, 0.22), s.z + h, i ? '#2a2440' : '#453d60', rand(0.12, 0.26));
          fx.emit('spark', s.x + rand(-0.2, 0.2), s.y + rand(-0.2, 0.2), s.z + h, { vx: s.dx * rand(0.3, 2) + rand(-0.6, 0.6), vy: s.dy * rand(0.3, 2) + rand(-0.6, 0.6), vz: rand(-0.4, 1.4), g: 2, drag: 0.6, life: rand(0.4, 1.1), size: rand(0.015, 0.04), color: i ? '#1c1830' : '#ff9a4a', to: '#17132a' });
        }
        // The eyes were never the flammable part.
        const drop = part(t, 1, 1.3);
        const y = max(0.13, tall * 0.8 * (1 - drop * drop)) + (drop >= 1 ? 0.14 * abs(sin((t - 1.3) * 12)) * Math.exp(-(t - 1.3) * 5) : 0);
        s.once('eyes', () => {
          for (const n of ['eyeL', 'eyeR', 'lidL', 'lidR']) s.piece(n);
          for (const n of ['low_eyeL', 'low_eyeR']) a.rig.get(n)?.scale.setScalar(0.001);
        });
        const shut = t < 1.34 || (t > 1.75 && t < 1.83) || (t > 1.95 && t < 2.03) || t > 2.55;
        for (const [n, k] of [['L', 1], ['R', -1]] as const) for (const p of ['eye', 'lid']) {
          const e = a.root.getObjectByName(`${p}${n}`);
          if (!e) continue;
          e.position.set(k * 0.13, y, 0.12);
          e.scale.setScalar(t > 2.55 ? max(0.001, 1 - part(t, 2.55, 2.75)) : 1);
          if (p === 'lid') e.rotation.x = 0.42 - (shut ? 0 : 1.5);
          else e.rotation.y = t > 1.4 && t < 1.72 ? 0.55 : t > 2.05 && t < 2.4 ? -0.55 : 0;
        }
      }
      if (go >= 1) s.once('heap', () => fx.mark(s.x, s.y, 0.42, '#0c0a18', 0.9));
      if (t > 2.7) a.toy.toy.uFade.value = 1 - part(t, 2.7, 3);
    },
  },
  /** Straight up, for longer than seems reasonable. Then the other way up, and planted. */
  maul: {
    length: 3.5,
    play(s) {
      const { t, a, fx } = s;
      const tall = a.persona.tall;
      const [vz, g] = [12.5 * (0.92 + 0.14 * chance(s, 1)), 21];
      const home = s.ground.floor(s.x, s.y, s.z0 + 0.5);
      // How long until they are back, head first, and this much of them is in the road.
      const deep = min(0.42, tall * 0.26);
      const top = tall - deep;
      const land = (vz + Math.sqrt(max(0, vz * vz + 2 * g * (s.z0 - home - top + tall)))) / g;
      a.rig.loose = 1;
      s.floor = home + 0.03;
      const side = either(s, 2);
      s.once('yaw', () => {
        a.body.userData.stood = a.root.rotation.y;
        a.root.rotation.y = 0;
      });
      const stood = q2.setFromAxisAngle(UP, a.body.userData.stood as number);
      /** The line across the blow, which is what they go round. */
      const across = new Vector3(s.dy, 0, -s.dx);
      if (t < land) {
        const k = t / land;
        s.x += s.dx * s.dt * 1.5;
        s.y += s.dy * s.dt * 1.5;
        const spin = s.calm ? PI * smooth(k) : PI * 5 * k ** 0.85;
        // The middle of them follows the curve. The rest goes round it.
        const mid = s.z0 + tall / 2 + vz * t - (g / 2) * t * t;
        a.body.quaternion.setFromAxisAngle(across, spin).multiply(stood);
        v.set(0, -tall / 2, 0).applyQuaternion(a.body.quaternion);
        a.body.position.set(v.x, 0, v.z);
        s.z = mid + v.y;
        s.face(t < 0.2 ? 'ouch' : 'scared', { jaw: 1 });
        if (!s.calm && t < 0.35 && Math.random() < s.dt * 40) fx.sparks(s.x, s.y, mid, 1, '#b79cff', 2);
        return;
      }
      const r = t - land;
      s.once('planted', () => {
        cues.say('body-planted', s.x, s.y, home);
        fx.low = home;
        fx.slam(s.x, s.y, 1.25, s.calm);
        fx.crack(s.x, s.y, 1);
        fx.kick(0.3);
        fx.blasts.push({ x: s.x, y: s.y, r: 0.9 });
        fx.low = 0;
        a.limp.reset();
      });
      // Upside down, and still humming.
      const hum = Math.exp(-r * 5) * sin(r * 44) * 0.16;
      a.body.quaternion.setFromAxisAngle(across, PI + hum + 0.1 * side).multiply(stood);
      s.z = home + top + 0.04 * Math.exp(-r * 6) * sin(r * 50);
      // Is that all of them? The legs would like a word.
      const kick = r > 0.35 && r < 1.35;
      const last = r > 1.62 && r < 1.76;
      a.limp.held = true;
      a.rig.loose = kick || last ? 0 : 1;
      const w = kick ? sin((r - 0.35) * (24 - 9 * r)) : 0;
      a.rig.turn('legL', 0.75 * w + (last ? 0.7 : 0), 0, 0.14).turn('legR', -0.75 * w, 0, -0.14).pair('wing', 0, 0, 0.5 + 0.2 * w);
      if (kick && !s.calm && Math.random() < s.dt * 9) fx.dust(s.x, s.y, 1);
      leave(s, 3.5);
    },
  },
  /** Over and over, on fire, a long way. */
  comet: film({
    length: 2.8, out: 8.5, up: 8.6, back: 13, side: 3, bounce: 0.42, after: ['leg', 'peek', 'wing'],
    go: (s) => soot(s, 0.92),
    then: (s, b, t) => {
      soot(s, 0.92);
      if (t < 0.9) {
        smoulder(s, b, 46, 0.32, '#57506e');
        if (!s.calm && Math.random() < s.dt * 40) s.fx.flame(b.at.x + rand(-0.2, 0.2), b.at.z + rand(-0.2, 0.2), b.at.y, rand(0.12, 0.26));
      } else smoulder(s, b, 9, 0.2);
    },
  }),
  /** Whoever was standing there is now over there, and so is everybody else. */
  zerohour: film({
    length: 3.4, out: 21, up: 7.5, back: 11, side: 6, bounce: 0.46, grip: 0.4, after: ['none', 'leg', 'peek'],
    then: (s, b, t) => {
      soot(s, 0.97);
      if (t < 0.25) flash(s, '#ffe9c0', 0.8 * (1 - t / 0.25));
      else flash(s, '#ffffff', 0);
      smoulder(s, b, t < 1.2 ? 40 : 7, 0.34, '#4a4560');
    },
  }),
  /** Weighs nothing. Has a moment to think about that. Then weighs a great deal. */
  graviton: film({
    length: 3.1, wait: 0.62, out: 1.5, up: -17, back: 2, side: 2, bounce: 0.3, grip: 0.9,
    first: (s, k) => {
      s.z = s.z0 + 1.25 * smooth(min(1, k * 1.25));
      s.a.rig.loose = 0.75;
      s.face(k < 0.3 ? 'ouch' : 'scared', { look: sin(k * 9) });
      s.x += s.dx * s.dt * 1.1;
      s.y += s.dy * s.dt * 1.1;
      if (!s.calm && Math.random() < s.dt * 60) {
        const a = rand(0, 6.28);
        s.fx.emit('spark', s.x + cos(a) * 0.9, s.y + sin(a) * 0.9, s.z + rand(0, 1.3), { vx: -cos(a) * 2 - sin(a) * 3, vy: -sin(a) * 2 + cos(a) * 3, vz: 0.6, g: 0, drag: 1, life: 0.35, size: 0.035, color: '#dffaff', to: '#3f9fff' });
      }
    },
    held: (s, k) => {
      // Lying back on nothing at all.
      const lean = 1.1 * smooth(k);
      s.a.body.quaternion.premultiply(q.setFromAxisAngle(v.set(s.dy, 0, -s.dx), lean)).premultiply(q.setFromAxisAngle(UP, k * 1.4 * either(s, 8)));
    },
    go: (s, b) => {
      b.q.copy(s.a.body.quaternion);
      b.lift(s.x, s.z, s.y);
      s.fx.ring(b.at.x, b.at.z, 1.2, '#8fe8ff', 0.25, b.at.y);
      s.fx.sparks(b.at.x, b.at.z, b.at.y, s.calm ? 3 : 10, '#8fe8ff', 4);
    },
  }),
  /** Flat out, level, and going round like something thrown for a dog. */
  piston: film({
    length: 2.9, out: 14.5, up: 3.4, round: 21, gravity: 13, bounce: 0.45, grip: 0.35,
    go: (s, b) => {
      // On their back, feet first.
      b.q.setFromUnitVectors(UP, v.set(s.dx, 0.12, s.dy).normalize());
      b.at.y = max(b.at.y, s.z + 0.62);
    },
    then: (s, b, t) => {
      if (t > 0.55) b.gravity = 24;
      if (t < 0.4 && !s.calm && Math.random() < s.dt * 50) s.fx.puffAt(b.at.x, b.at.z, b.at.y, 0, 0, 0.1, 0.16, 0.4);
    },
  }),
  /** Looks down. Looks up. Over. It is still in there, and still humming. */
  bow: film({
    length: 3.1, wait: 0.62, out: 2.2, up: 0.6, back: 1.7, bounce: 0.14, grip: 0.9, after: ['none', 'peek', 'leg', 'flower'],
    first: (s, k) => {
      const { a } = s;
      const step = sin(k * PI * 3);
      a.rig.turn('spine', 0.18 * smooth(k * 4) - 0.34 * smooth((k - 0.55) * 3)).turn('head', 0.62 * smooth(k * 5) * (1 - smooth((k - 0.5) * 6)) - 0.5 * smooth((k - 0.62) * 4));
      a.rig.turn('legL', 0.4 * step).turn('legR', -0.4 * step).pair('wing', -0.3, 0, 0.35 + 0.3 * smooth((k - 0.6) * 3));
      s.x += s.dx * s.dt * 1.1;
      s.y += s.dy * s.dt * 1.1;
      s.face(k < 0.15 ? 'ouch' : k < 0.55 ? 'normal' : 'dizzy', { open: 1 });
      arrow(s);
    },
    then: (s) => arrow(s),
  }),
  /** One would have been bad enough. They get bigger, and rounder, and then they roll. */
  hive: film({
    length: 3.2, wait: 0.75, out: 4.6, up: 5.2, back: 7, side: 2, bounce: 0.62, grip: 0.7, after: ['none', 'peek', 'wing'],
    first: (s, k) => {
      const { a } = s;
      const lumps = Math.floor(k * 6) / 6 + 0.17 * settle((k * 6) % 1, 4);
      swell(s, lumps * 0.95);
      a.rig.pair('wing', 0.3 * sin(s.t * 40), 0, 1.1 + 0.3 * sin(s.t * 33)).turn('head', 0, 0.6 * sin(s.t * 19)).turn('legL', 0.5 * sin(s.t * 30)).turn('legR', -0.5 * sin(s.t * 30));
      s.face('scared', { jaw: 1 });
      bother(s, 1);
    },
    then: (s, _b, t) => {
      swell(s, 0.95 * (1 - smooth(part(t, 1.1, 2))));
      if (t < 0.9) bother(s, 1 - t);
    },
  }),
  /** They have not come down yet, and it has not stopped yet. */
  gunship: film({
    length: 3, out: 2.4, up: 4.6, back: 5, side: 4, round: 4, bounce: 0.3, after: ['leg', 'none', 'flower'],
    go: (s) => soot(s, 0.75),
    then: (s, b, t) => {
      soot(s, 0.75);
      const n = Math.floor(t / 0.15);
      if (n > 0 && n < 6) s.once(`pop${n}`, () => {
        // Up again. And again.
        b.v.y = max(b.v.y, 0) * 0.3 + rand(2.8, 4.6);
        b.shove(rand(-1.6, 1.6), 0, rand(-1.6, 1.6));
        b.turn(rand(-7, 7), rand(-5, 5), rand(-7, 7));
        s.fx.sparks(b.at.x, b.at.z, max(0.1, b.at.y - 0.5), s.calm ? 2 : 8, '#ffb04a', 5);
        s.fx.flares.flash(b.at.x, b.at.z, b.at.y, '#ffb04a', 0.7, 4, 0.08);
      });
      smoulder(s, b, 14, 0.22);
    },
  }),
};
/** Straight in, and out of the back of them. It has a hum of its own. */
function arrow(s: Scene3): void {
  const m = s.keep('arrow', () => {
    const g = new Group();
    const shaft = new Mesh(s.lib.props.get('arrow'), s.prop);
    shaft.castShadow = true;
    shaft.userData.shared = true;
    // Most of it has stayed on the side it came from.
    shaft.position.z = -s.a.persona.thick - 0.06;
    shaft.scale.setScalar(1.35);
    g.add(shaft);
    // The way it was going, next to the way they are facing.
    const inv = new Quaternion().setFromAxisAngle(UP, Math.atan2(s.dx, s.dy)).premultiply(s.a.body.quaternion.clone().invert());
    g.quaternion.copy(inv);
    g.userData.home = inv;
    g.position.set(0, s.a.persona.tall * 0.52, 0);
    s.a.body.add(g);
    return g;
  });
  if (m.parent !== s.a.body) s.a.body.add(m);
  const hum = 0.2 * Math.exp(-s.t * 5) * sin(s.t * 70);
  m.quaternion.copy(m.userData.home as Quaternion).multiply(q.setFromAxisAngle(v.set(1, 0, 0), hum));
}
/** Every sting is worth about this much. */
function swell(s: Scene3, k: number): void {
  const { a } = s;
  const j = 1 + 0.03 * k * sin(s.t * 38);
  a.rig.size('hips', 1 + 0.42 * k * j);
  if (a.rig.has('head')) a.rig.size('head', 1 + 0.16 * k);
  const u = a.toy.toy;
  u.uFlash.value.set('#ff5a6e');
  u.uFlashAmount.value = 0.2 * min(1, k);
}
const LIT = new MeshBasicMaterial({ color: '#ffb52e' });
const drone = new SphereGeometry(0.035, 6, 5);
/** Four or five of them that have not finished. */
function bother(s: Scene3, k: number): void {
  const g = s.keep('hornets', () => {
    const o = new Group();
    for (let i = 0; i < 7; i++) {
      const b = new Mesh(s.lib.props.get('bee') ?? drone, i ? s.prop : LIT);
      b.userData.shared = true;
      o.add(b);
    }
    return o;
  });
  g.children.forEach((c, i) => {
    const w = s.t * (9 + i) * (i % 2 ? 1 : -1) + i * 2;
    const r = 0.55 + 0.2 * sin(s.t * 7 + i);
    c.visible = k > i / 9;
    c.position.set(cos(w) * r, s.a.persona.tall * (0.35 + 0.1 * i) + 0.1 * sin(w * 1.7), sin(w) * r);
    c.rotation.y = -w + (i % 2 ? 0 : PI);
    c.scale.setScalar(2);
  });
}
