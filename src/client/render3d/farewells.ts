import type { Object3D } from 'three';
import type { Film3, Scene3 } from './demise.ts';
import { arc, boing, inn, mix, out, seg, TAU } from './ease.ts';

/** Endings with a name on them: five more people who would rather do it their way. */
const { sin, cos, min, max, abs, exp, floor, PI } = Math;
const spot = (s: Scene3, o: Object3D) => o.position.clone().applyAxisAngle(o.up.set(0, 1, 0), s.a.root.rotation.y);

export const FAREWELLS: Record<string, Film3> = {
  /* Big Tony: tips over, and that turns out to be downhill. */
  rollaway: {
    length: 3.1,
    play(s) {
      const { t, a, fx } = s;
      const R = 0.62;
      const tip = inn(seg(t, 0.35, 0.8));
      if (t < 0.35) {
        // A hand on the heart. A look at the sky. It is all very moving.
        const k = out(seg(t, 0, 0.2));
        a.rig.turn('wingR', -1.0 * k, 0, 0.8 * k).turn('wingR2', -0.9 * k).turn('head', -0.4 * k).turn('spine', -0.16 * k);
        s.face('ouch', { jaw: 0.6 * k });
      } else s.face(t < 1.5 ? 'scared' : 'dizzy', { jaw: 0.8 });
      const go = max(0, t - 0.8);
      const v = min(9, 0.5 + go * go * 4.6);
      if (go > 0) {
        s.once('thud', () => {
          fx.slam(s.x, s.y, 1.2, s.calm);
          fx.kick(0.3);
        });
        const [hx, hy] = [sin(a.root.rotation.y), cos(a.root.rotation.y)];
        s.x += hx * v * s.dt;
        s.y += hy * v * s.dt;
        a.body.userData.roll = ((a.body.userData.roll as number) ?? 0) + (v / R) * s.dt;
        if (Math.random() < s.dt * v * 4) fx.dust(s.x - hx * 0.4, s.y - hy * 0.4, 1, '#cfc8ee');
      }
      const roll = tip * (PI / 2) + ((a.body.userData.roll as number) ?? 0);
      const mid = 0.68;
      const hop = go > 0 ? abs(sin(go * 7)) * 0.16 * min(1, go) : 0;
      a.body.rotation.set(roll, 0, 0);
      a.body.position.set(0, mix(mid, R, tip) - cos(roll) * mid + hop, -sin(roll) * mid + tip * 0.2);
      a.rig.pair('wing', 0, 0, 1.3 * tip + sin(t * 25) * 0.4 * tip).turn('legL', sin(t * 30) * 0.8 * tip).turn('legR', -sin(t * 30) * 0.8 * tip).size('belly', 1 + 0.16 * tip);
      if (t > 2.8) a.toy.toy.uFade.value = 1 - seg(t, 2.8, 3.1);
    },
  },

  /* Vex: is fine. Is standing like this on purpose. */
  onPurpose: {
    length: 3.2,
    play(s) {
      const { t, a, fx } = s;
      const cross = out(seg(t, 0, 0.22));
      a.rig.turn('wingL', -0.75 * cross, 0, -0.62 * cross).turn('wingR', -0.75 * cross, 0, 0.62 * cross).turn('wingL2', -0.5 * cross, 0, -1.2 * cross).turn('wingR2', -0.5 * cross, 0, 1.2 * cross);
      a.rig.turn('ribbonL', 0.3 + 0.2 * sin(t * 4)).turn('ribbonR', 0.3 + 0.2 * sin(t * 4 + 1));
      // Bits come off. They are not acknowledged.
      for (const [name, at, k] of [['crest', 0.45, 1], ['tail', 0.75, -1]] as const) if (t > at) {
        s.once(name, () => {
          fx.feathers(s.x, s.y, 0.9, '#6a5bb8', 5, 0, 3);
          s.piece(name);
        });
        const b = a.root.getObjectByName(name);
        if (b) {
          b.userData.y0 ??= b.position.y;
          const q = t - at;
          b.position.y = max(0.06, (b.userData.y0 as number) + 2.2 * q - 7 * q * q);
          if (b.position.y > 0.07) {
            b.position.x += k * 0.7 * s.dt;
            b.rotation.z += 6 * s.dt;
          }
        }
      }
      a.rig.turn('head', 0.05, t > 0.6 && t < 1.05 ? -0.5 : t > 1.05 && t < 1.35 ? 0.5 : 0);
      s.face(t < 1.35 ? 'smug' : 'bored', { open: t < 1.35 ? 0.5 : 0.42 });
      // Then, as a statue would.
      const k = inn(seg(t, 1.35, 2.05));
      a.body.rotation.z = -1.55 * k + (t > 2.05 ? 0.1 * exp(-(t - 2.05) * 7) * abs(sin((t - 2.05) * 20)) : 0);
      a.body.position.y = 0.2 * k;
      if (t > 2.05) s.once('thud', () => {
        fx.slam(s.x, s.y, 1.25, s.calm);
        fx.kick(0.25);
      });
      // One last thing.
      const up = boing(seg(t, 2.35, 2.55), 2) * (t > 2.35 ? 1 : 0);
      a.rig.turn('wingL', -1.4 * up, 0, 1.9 * up).turn('wingL2', 0.5 * up, 0, 1.2 * up);
      if (t > 2.85) a.toy.toy.uFade.value = 1 - seg(t, 2.85, 3.2);
    },
  },

  /* Kevin: gets the news. */
  delayed: {
    length: 3.2,
    play(s) {
      const { t, a, fx } = s;
      const burst = 1.35;
      if (t < burst) {
        // Waves. Looks about. Has the feeling he has forgotten something.
        const wave = seg(t, 0.15, 0.3) * (1 - seg(t, 0.85, 0.95));
        a.rig.turn('wingL', -2.7 * wave, 0, 0.3 * wave + sin(t * 22) * 0.4 * wave).turn('head', 0, t > 0.95 ? 0.5 : 0, t > 0.95 ? 0.5 : 0.15);
        const know = seg(t, 1.12, 1.18);
        a.rig.size('eyeR', 1 + 1.2 * know).size('eyeL', 1 + 0.5 * know);
        a.body.scale.set(1 + 0.12 * know, 1 - 0.14 * know, 1 + 0.12 * know);
        s.face(know ? 'scared' : 'happy', { jaw: know ? 1.2 : 0.4 });
        return;
      }
      s.once('all of it', () => {
        fx.pow(s.x, s.y, 0.9, 1.5, '#ffd23f');
        fx.ring(s.x, s.y, 2.2, '#ffffff', 0.4);
        for (const [c, n] of [['#8fb070', 16], ['#d9a85a', 9], ['#6fb7b0', 7]] as const) fx.feathers(s.x, s.y, 0.9, c, n, Math.random() * TAU, 7);
        fx.kick(0.35);
        for (const n of ['ring', 'eyeL', 'eyeR']) s.piece(n);
        a.rig.get('hips')?.scale.setScalar(0.001);
      });
      a.rig.size('hips', 0.001);
      // The ring goes round and round on its edge, faster and flatter, the way a coin does.
      const q = t - burst;
      const ring = a.root.getObjectByName('ring');
      if (ring) {
        const hop = 1.3 * arc(seg(q, 0, 0.42));
        const flat = seg(q, 0.42, 1.45);
        const lean = q < 0.42 ? 0.7 : 0.7 * (1 - flat) ** 1.2;
        const w = q < 0.42 ? q * 14 : 6 + (q - 0.42) * 16 + 20 * flat * flat;
        ring.rotation.set(lean * cos(w), 0, lean * sin(w));
        ring.position.set(0, 0.14 + abs(sin(lean)) * 0.42 + hop, 0);
        if (q > 0.42) s.once('tap', () => fx.dust(s.x, s.y, 3));
      }
      // The eyes come down later. They would.
      for (const [n, k, at] of [['eyeL', 1, 0.95], ['eyeR', -1, 1.2]] as const) {
        const b = a.root.getObjectByName(n);
        if (!b) continue;
        const f = seg(q, 0, at);
        const bounce = q > at ? 0.35 * abs(sin((q - at) * 11)) * exp(-(q - at) * 5) : 0;
        const r = n === 'eyeL' ? 0.158 : 0.078;
        b.position.set(k * (0.12 + 0.62 * f), r + 5.2 * arc(f * 0.5 + 0.5) * (f < 1 ? 1 : 0) + bounce, 0.35);
        b.rotation.set(q > at ? 0 : t * 14, 0, 0);
        b.scale.setScalar(1);
      }
      if (t > 2.9) a.toy.toy.uFade.value = 1 - seg(t, 2.9, 3.2);
    },
  },

  /* Windows 98: it is now safe to turn off your owl. */
  shutdown: {
    length: 3,
    play(s) {
      const { t, a, fx } = s;
      const n = floor(t * 14);
      if (t < 1.35) {
        // Has stopped responding. Has been asked twice.
        a.rig.pair('wing', 0, 0, 1.15);
        a.rig.turn('crest', 0, 0, (n % 8) * (PI / 4));
        a.body.position.x = n % 6 === 0 ? 0.13 : n % 7 === 0 ? -0.1 : 0;
        a.body.rotation.y = t > 0.8 && n % 2 ? 0.5 : 0;
        a.body.scale.set(t > 0.8 && n % 3 === 0 ? 1.35 : 1, t > 0.8 && n % 3 === 0 ? 0.8 : 1, 1);
        s.placard('NOT RESPONDING').position.set(0, 2.55, 0);
        s.face(t < 0.8 ? 'normal' : 'dead', { open: 1 });
        return;
      }
      s.face('dead');
      // Off, the way televisions used to go off: a line, then a dot, then a small regret.
      const line = seg(t, 1.35, 1.47);
      const dot = seg(t, 1.56, 1.7);
      a.body.scale.set(max(0.02, mix(mix(1, 2.3, line), 0.05, dot)), max(0.012, mix(1, 0.02, line)), max(0.02, mix(1, 0.05, line)));
      a.body.position.y = 0.85 * line;
      a.body.rotation.y = PI / 4 - a.root.rotation.y;
      a.toy.toy.uFlashAmount.value = line;
      if (t > 1.7) {
        a.body.visible = t < 1.95;
        s.once('blip', () => fx.sparks(s.x, s.y, 0.85, 5, '#bff4ff', 2));
        s.placard('SAFE TO TURN OFF').position.set(0, 0.95 + 0.04 * sin(t * 3), 0);
      }
    },
  },

  /* Pablo: is a pigeon, and is leaving. */
  resigned: {
    length: 3.3,
    play(s) {
      const { t, a, fx } = s;
      if (t < 0.35) {
        a.rig.turn('hood', 0, sin(t * 40) * 0.3).pair('wing', 0, 0, 1.2);
        s.face('scared', { jaw: 1 });
        return;
      }
      s.once('out', () => {
        fx.pow(s.x, s.y, 1.1, 0.9, '#bfe6ff');
        fx.feathers(s.x, s.y, 1.2, '#9aa6c2', 9, 0, 4);
        for (const n of ['head', 'legL', 'legR']) s.piece(n);
      });
      // The suit folds up where it stood.
      const sag = boing(seg(t, 0.35, 0.75), 1.4);
      a.body.scale.set(1 + 0.24 * sag, max(0.05, 1 - 0.62 * sag), 1 + 0.24 * sag);
      a.rig.turn('hood', 0.75 * sag, 0.4 * sag, 0.3 * sag).shift('hood', 0.04 * sag, -0.12 * sag, 0.14 * sag).pair('wing', 0, 0, 0.7 * sag).turn('tail', 0.4);
      // He pops up, lands beside it, looks both ways, and walks off as if he had been a pigeon all along.
      const up = seg(t, 0.35, 0.85);
      const walk = max(0, t - 1.65);
      const far = walk * 2.1;
      const step = far * 11;
      const x = 0.95 * out(up) + far;
      const y = 1.5 * arc(up);
      const head = a.root.getObjectByName('head');
      const bob = walk > 0 ? abs(sin(step / 2)) * 0.06 : 0;
      if (head) {
        head.scale.setScalar(1.15);
        head.position.set(x, 0.24 + y + mix(0.7, 0, up) + bob, 0);
        const glance = t > 0.95 && t < 1.65 ? (t < 1.28 ? 0.9 : -0.9) : 0;
        head.rotation.set(walk > 0 ? 0.16 * sin(step) : 0, PI / 2 * seg(t, 1.6, 1.7) + glance, up < 1 ? sin(t * 40) * 0.2 : 0);
      }
      for (const [n, k] of [['legL', 1], ['legR', -1]] as const) {
        const b = a.root.getObjectByName(n);
        if (!b) continue;
        b.position.set(x, 0.24 + y * 0.98, k * 0.075);
        b.scale.setScalar(0.92);
        b.rotation.set(0, PI / 2, 0);
        b.rotateX(walk > 0 ? sin(step) * 0.8 * k : up < 1 ? sin(t * 44) * 0.8 * k : 0);
      }
      if (t > 0.86) s.once('tap', () => fx.dust(s.x + (head ? spot(s, head).x : 0), s.y + (head ? spot(s, head).z : 0), 2));
      s.face(t < 0.9 ? 'scared' : t < 1.65 ? 'strain' : 'normal', { open: 1 });
      if (t > 2.95) a.toy.toy.uFade.value = 1 - seg(t, 2.95, 3.3);
    },
  },
};
