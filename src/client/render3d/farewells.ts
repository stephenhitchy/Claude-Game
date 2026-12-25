import { Color, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, Vector3 } from 'three';
import type { Film3, Scene3 } from './demise.ts';
import { arc, boing, inn, mix, out, seg, TAU } from './ease.ts';
import { contour, ribbon } from './outline.ts';
import { ELEVATION } from './view.ts';

/** Endings with a name on them: five more people who would rather do it their way. */
const { sin, cos, min, max, abs, exp, floor, PI } = Math;
const spot = (s: Scene3, o: Object3D) => o.position.clone().applyAxisAngle(o.up.set(0, 1, 0), s.a.root.rotation.y);

/** Turn to the audience, whichever way the blow came from. */
const present = (s: Scene3, k: number) => {
  const { root, body } = s.a;
  const from = (body.userData.yaw ??= Math.atan2(sin(root.rotation.y - PI / 4), cos(root.rotation.y - PI / 4))) as number;
  root.rotation.y = PI / 4 + from * (1 - k);
};
const flat = (color: string | Color, opacity: number) => new MeshBasicMaterial({ color, opacity, transparent: true, side: DoubleSide, depthWrite: false, fog: false, toneMapped: typeof color === 'string' });
const still = new Matrix4();
const point = new Vector3();

export const FAREWELLS: Record<string, Film3> = {
  /* Anyone: somebody draws round him before he has fallen over. He would hate to be a bother. */
  chalk: {
    length: 3.7,
    play(s) {
      const { t, a, fx } = s;
      const shape = contour(a.skin.geometry);
      present(s, out(seg(t, 0, 0.2)));
      const { thick } = a.persona;
      const gap = Math.max(...shape.map(([x]) => x)) * 2 + 0.25;
      const line = s.keep('line', () => {
        const m = new Mesh(ribbon(shape, 0.075, 0.5), flat('#f7f3ff', 0.95));
        m.rotation.x = -PI / 2;
        m.renderOrder = 1;
        return m;
      }) as Mesh;
      line.position.set(gap, 0.03, 0.1);
      const drawn = seg(t, 0.22, 1.2);
      line.geometry.setDrawRange(0, Math.floor(shape.length * drawn) * 6);
      if (drawn > 0 && drawn < 1) {
        const [px, py] = shape[Math.min(shape.length - 1, Math.floor(shape.length * drawn))]!;
        // Watches the chalk go round. It is quite good, actually.
        a.rig.turn('head', 0.4 - 0.12 * py, 0.75 + 0.35 * px, 0).turn('neck', 0.1);
        if (Math.random() < s.dt * 30) {
          const p = point.set(gap + px, 0, -py).applyAxisAngle(a.root.up, a.root.rotation.y);
          fx.dust(s.x + p.x, s.y + p.z, 1, '#f4f0ff');
        }
      }
      // Down at the drawing. Out at you. Oh, all right then.
      if (t > 1.2 && t < 1.65) a.rig.turn('head', -0.05, 0);
      s.face(t < 0.2 ? 'ouch' : t < 1.2 ? 'normal' : t < 1.95 ? 'bored' : 'dead');
      const j = seg(t, 1.65, 2.05);
      const fall = out(j);
      a.body.rotation.x = (-PI / 2) * fall;
      a.body.position.set(gap * j, 1.25 * arc(j) + thick * 0.85 * fall, 0.1 * j);
      if (j > 0) a.rig.pair('wing', 0, 0, 1.2 * arc(j));
      if (t > 2.05) {
        s.once('fits', () => {
          const p = point.set(gap, 0, -a.persona.tall / 2).applyAxisAngle(a.root.up, a.root.rotation.y);
          fx.slam(s.x + p.x, s.y + p.z, 0.9, s.calm);
          fx.kick(0.2);
        });
        // Budges up. There. Exactly.
        const w = seg(t, 2.3, 2.75);
        a.body.position.x = gap + 0.09 * (1 - w) * (w > 0 ? 1 + sin(w * 30) * 0.5 : 1);
        a.body.rotation.y = 0.1 * (1 - w);
        const sign = s.placard('EXHIBIT A');
        sign.position.set(gap, t > 2.85 ? 0.42 * boing(seg(t, 2.85, 3.05), 2) : -3, 0.75);
        sign.scale.setScalar(0.72);
      }
      if (t > 3.35) {
        a.toy.toy.uFade.value = 1 - seg(t, 3.35, 3.7);
        (line.material as MeshBasicMaterial).opacity = 0.95 * (1 - seg(t, 3.35, 3.7));
      }
    },
  },

  /* Anyone, about once in a thousand: promoted to the sky. One star is not up to it. */
  constellation: {
    length: 3.9,
    play(s) {
      const { a, fx } = s;
      const t = s.t * 1.18;
      const n = 15;
      const shape = contour(a.skin.geometry, n);
      present(s, out(seg(t, 0, 0.3)));
      const eyes = (a.body.userData.eyes ??= ['eyeL', 'eyeR'].map((e) => {
        const p = a.root.worldToLocal((a.root.getObjectByName(e) as Object3D).getWorldPosition(new Vector3()));
        return [p.x, p.y] as const;
      })) as Array<readonly [number, number]>;
      const glow = seg(t, 0.15, 0.7);
      a.toy.toy.uFlashAmount.value = glow;
      a.body.scale.setScalar(max(0.001, (1 + 0.12 * sin(glow * PI)) * (1 - inn(seg(t, 0.62, 0.78)))));
      a.rig.pair('wing', 0, 0, 1.5 * glow).turn('head', -0.5 * glow);
      s.face('happy', { open: 1 });
      if (t > 0.7) s.once('up', () => {
        fx.ring(s.x, s.y, 1.5, '#c9d5ff', 0.5);
        fx.sparks(s.x, s.y, 0.9, 14, '#e8eeff', 4);
      });
      const sky = s.keep('sky', () => {
        const g = new Group();
        const stars = new InstancedMesh(new IcosahedronGeometry(1, 1), flat(new Color(2.1, 2.2, 2.9), 1), n + 2);
        stars.frustumCulled = false;
        g.add(stars, new Mesh(ribbon(shape, 0.028), flat(new Color(0.75, 0.85, 1.5), 0.7)));
        return g;
      });
      const [stars, lines] = sky.children as [InstancedMesh, Mesh];
      const rise = out(seg(t, 0.7, 2.0));
      const gone = 1 - seg(t, 4.1, 4.6);
      sky.visible = t > 0.62;
      sky.position.set(0, rise * 1.5, 0);
      sky.scale.setScalar(1 + rise * 0.55);
      sky.rotation.x = -ELEVATION * rise;
      lines.geometry.setDrawRange(0, Math.floor(n * seg(t, 1.9, 2.7)) * 6);
      (lines.material as MeshBasicMaterial).opacity = 0.7 * gone;
      // It winks. Then somebody up there lets go.
      const wink = 1 - 0.9 * sin(seg(t, 2.95, 3.25) * PI);
      const drop = max(0, t - 3.35);
      [...shape, ...eyes].forEach(([x, y], i) => {
        const pulse = 0.8 + 0.2 * sin(t * 7 + i * 1.9);
        const r = (i >= n ? 0.085 : 0.055) * pulse * gone * seg(t, 0.62, 0.8);
        const fell = i === 4 ? min(y - 0.02 + rise * 0.9, 5 * drop * drop) : 0;
        still.makeScale(max(0.0001, r), max(0.0001, r * (i === n ? wink : 1)), max(0.0001, r)).setPosition(x, y - fell, 0.02);
        stars.setMatrixAt(i, still);
      });
      stars.instanceMatrix.needsUpdate = true;
      if (drop > 0.62) s.once('tink', () => {
        const [x] = shape[4]!;
        const p = point.set(x * 1.55, 0, 0).applyAxisAngle(a.root.up, a.root.rotation.y);
        fx.sparks(s.x + p.x, s.y + p.z, 0.1, 9, '#e8eeff', 3);
        fx.ring(s.x + p.x, s.y + p.z, 0.4, '#e8eeff', 0.25);
      });
    },
  },

  /* What hitting the camera looks like to everybody else: a window nobody had noticed. */
  pane: {
    length: 3,
    play(s) {
      const { t, a, fx } = s;
      present(s, 1);
      a.root.rotation.y = PI / 4;
      const { thick, tall } = a.persona;
      const pane = s.keep('pane', () => {
        const g = new Group();
        const h = tall + 1.5;
        const glass = new Mesh(new PlaneGeometry(2.3, h), flat('#bfe2ff', 0.13));
        glass.position.y = h / 2;
        g.add(glass);
        // Two streaks of shine, the international sign for glass.
        for (const [x, w] of [[-0.45, 0.2], [-0.12, 0.07]] as const) {
          const m = new Mesh(new PlaneGeometry(w, h * 0.8), flat('#ffffff', 0.2));
          m.position.set(x, h * 0.55, 0.01);
          m.rotation.z = -0.32;
          g.add(m);
        }
        return g;
      });
      const smash = 2.3;
      pane.position.set(0, 0, 0.16);
      pane.rotation.x = 0.9 * inn(seg(t, smash - 0.3, smash));
      pane.visible = t < smash;
      if (t < 0.02 || t > 0.02) s.once('hit', () => {
        fx.ring(s.x, s.y, 0.9, '#e8f6ff', 0.25, 1.4);
        fx.kick(0.25);
      });
      // Arrives, all of him, in two dimensions.
      const slide = seg(t, 0.75, 1.75);
      const peel = inn(seg(t, 1.8, 2.05));
      s.z = 0.95 * (1 - slide ** 1.6);
      const jig = 1 + exp(-t * 7) * sin(t * 42) * 0.14;
      a.body.scale.set(mix(1.28 * jig + 0.12 * slide, 1, peel), mix(1.02 / jig, 1, peel), mix(0.2, 1, peel));
      a.body.rotation.set(-1.52 * peel, 0, 0.09 * sin(slide * 9) * (1 - peel));
      a.body.position.set(0, thick * 0.8 * peel, -0.05);
      a.rig.pair('wing', 0, 0, mix(1.8, 0.8, peel) + 0.1 * sin(slide * 40)).turn('legL', 0, 0, 0.6 * (1 - peel)).turn('legR', 0, 0, -0.6 * (1 - peel)).turn('head', 0, 0.5 * sin(slide * 5) * (1 - peel));
      if (peel >= 1) s.once('thud', () => fx.slam(s.x, s.y, 0.8, s.calm));
      if (t > smash) s.once('crash', () => fx.glass(s.x, s.y, 0.8, 20, PI / 4));
      s.face(t < 0.6 ? 'ouch' : t < 1.8 ? 'dizzy' : t < smash ? 'dead' : 'ouch', { jaw: 0.9 * (1 - peel) });
      if (t > 2.7) a.toy.toy.uFade.value = 1 - seg(t, 2.7, 3);
    },
  },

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
