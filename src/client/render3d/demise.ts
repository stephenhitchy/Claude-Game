import { CanvasTexture, DoubleSide, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';
import type { BirdId, Look } from '../../shared/looks.ts';
import { colorHex } from '../../shared/looks.ts';
import type { Mood } from '../render/owl.ts';
import { Actor, FACES } from './actor.ts';
import { FAREWELLS } from './farewells.ts';
import type { Fx } from './fx.ts';
import { KNOCKOUTS } from './knockouts.ts';
import type { Library } from './library.ts';
import type { Motion } from './personas.ts';
import { type ToyMaterial, toyMaterial } from './toy.ts';
import { type Ground, NOWHERE } from './tumble.ts';

/**
 * Deaths, performed by the actual character on the spot where it happened.
 * They run on their own clock and never hold up a respawn: the owl is already
 * back while its previous self is still falling over.
 *
 * The server picks the ending (`sim/chaos/deaths.ts`). Some characters have
 * strong feelings about how they go, and swap in an ending of their own.
 */
const { sin, cos, min, max, abs, PI } = Math;
const seg = (t: number, a: number, b: number) => max(0, min(1, (t - a) / (b - a)));
const out3 = (k: number) => 1 - (1 - k) ** 3;
const inn = (k: number) => k * k;
const boing = (k: number) => 1 + Math.exp(-k * 5) * sin(k * 19) * 0.55;

export interface Scene3 {
  t: number;
  dt: number;
  a: Actor;
  fx: Fx;
  lib: Library;
  prop: ToyMaterial;
  /** Which way the blow went, unit length, on the ground. */
  dx: number;
  dy: number;
  x: number;
  y: number;
  z: number;
  /** Height at the moment of death. */
  z0: number;
  /** What there is to land on, and to hit. */
  ground: Ground;
  /** Where loose limbs come to rest. */
  floor: number;
  seed: number;
  calm: boolean;
  /** Things to do once, by name. */
  once(name: string, fn: () => void): void;
  /** Something brought in for the occasion. Removed when the film ends. */
  add(name: string, geo: string): Mesh;
  placard(text: string): Mesh;
  /** Something made for this one death. It is thrown away with it. */
  keep(name: string, make: () => Object3D): Object3D;
  /** Where the camera's glass is, for anyone about to hit it. `k` fills the frame nicely. */
  glass(): { x: number; y: number; z: number; k: number; w: number; h: number };
  /** Eyes, brows and beak. */
  face(mood: Mood, o?: { open?: number; jaw?: number; look?: number }): void;
  /** Work on one bone by itself, free of the body. */
  piece(name: string): Object3D | null;
}
export interface Film3 {
  length: number;
  play(s: Scene3): void;
}

/** Shrink everything that is not an eye, so the eyes can carry on alone. */
function justEyes(s: Scene3): void {
  s.once('eyes', () => {
    for (const n of ['eyeL', 'eyeR', 'lidL', 'lidR']) s.piece(n);
    if (s.a.rig.has('hat')) s.piece('hat');
    for (const n of ['hips', 'low_head']) s.a.rig.get(n)?.scale.setScalar(0.001);
  });
  s.a.rig.size('hips', 0.001);
}
function eyesAt(s: Scene3, y: number, gap: number, drop = 0): void {
  for (const [n, k] of [['L', 1], ['R', -1]] as const) for (const p of ['eye', 'lid']) {
    const b = s.a.root.getObjectByName(`${p}${n}`);
    if (b) b.position.set(k * gap, y, 0.12);
  }
  const hat = s.a.root.getObjectByName('hat');
  if (hat && s.a.bird === 'twoguys') hat.position.set(0, y + 0.3 + drop, -0.05);
}
const lids = (s: Scene3, open: number) => {
  for (const n of ['lidL', 'lidR']) {
    const b = s.a.root.getObjectByName(n);
    if (b) b.rotation.x = 0.42 - open * 1.5;
  }
};

export const FILMS3: Record<string, Film3> = {
  /* Flat as a menu, then peels off the road and blows away. */
  pancake: {
    length: 2.7,
    play(s) {
      const { t, a } = s;
      const peel = seg(t, 1.15, 1.5);
      const go = seg(t, 1.5, 2.7);
      const flat = 0.05 + 0.02 * abs(sin(t * 30)) * (1 - seg(t, 0, 0.4));
      a.body.scale.set(1.45 - 0.3 * peel, flat, 1.45 - 0.3 * peel);
      a.body.rotation.set(-peel * 1.25 + sin(t * 13) * 0.16 * go, sin(t * 6) * 0.5 * go, sin(t * 9) * 0.3 * go);
      s.z = go * 2.8 + peel * 0.35;
      s.x += s.dx * s.dt * 2.2 * go;
      s.y += s.dy * s.dt * 2.2 * go;
      s.face('dizzy');
    },
  },
  /* Folded, then walks it off like a concertina. */
  accordion: {
    length: 2.3,
    play(s) {
      const { t, a } = s;
      const hit = seg(t, 0, 0.12);
      const k = t < 0.5 ? 1 - 0.78 * hit : 0.62 + 0.4 * sin((t - 0.5) * 11.5);
      a.body.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
      const w = seg(t, 0.6, 2.3);
      a.body.rotation.set(0, sin(t * 11.5) * 0.3 * w, sin(t * 5.75) * 0.22 * w);
      s.x += s.dt * 0.55 * w * (s.seed % 2 ? 1 : -1);
      s.y += s.dt * 0.4 * w;
      s.face('dizzy');
      if (t > 1.9) a.toy.toy.uFade.value = 1 - seg(t, 1.9, 2.3);
    },
  },
  /* A cloud, a lot of feathers, and two eyes working it out. */
  blinkers: {
    length: 2.5,
    play(s) {
      const { t, a, fx } = s;
      s.once('pop', () => fx.feathers(s.x, s.y, 0.4, colorHex(a.look.color), 26, 0, 9));
      justEyes(s);
      const fall = seg(t, 1.5, 1.72);
      const y = max(0.1, a.persona.tall * 0.72 - inn(fall) * a.persona.tall);
      eyesAt(s, y + (fall >= 1 ? abs(sin((t - 1.72) * 14)) * 0.12 * Math.exp(-(t - 1.72) * 6) : 0), 0.13, fall < 0.2 ? 0 : 0.1 * (1 - fall));
      lids(s, t < 0.35 || (t > 0.75 && t < 0.85) || (t > 1.02 && t < 1.12) || fall > 0.8 ? 0 : 1);
      for (const n of ['eyeL', 'eyeR']) {
        const b = a.root.getObjectByName(n);
        if (b) b.rotation.y = t > 0.45 && t < 1.0 ? 0.5 * (t < 0.72 ? 1 : -1) : 0;
      }
      if (t > 2.1) a.toy.toy.uFade.value = 1 - seg(t, 2.1, 2.5);
    },
  },
  /* Self-inflicted. There is time to hold up a sign. */
  regret: {
    length: 3,
    play(s) {
      const { t, a, fx } = s;
      a.toy.toy.uSoot.value = 0.97;
      s.face('bored', { open: t > 0.3 && t < 0.42 ? 0 : 0.75 });
      if (Math.random() < s.dt * 16) fx.smoke(s.x, s.y, a.persona.tall * 0.9, '#6d6788', 0.22);
      if (t > 0.6 && t < 2.2) {
        const p = s.placard('MY BAD');
        p.position.set(0.55, 0.75 * out3(seg(t, 0.6, 0.8)) + 0.25, 0.4);
        p.rotation.z = -0.1 + sin(t * 6) * 0.03;
      }
      const ash = seg(t, 2.2, 2.5);
      a.body.scale.set(1 + ash * 0.6, max(0.02, 1 - ash), 1 + ash * 0.6);
      if (ash > 0 && ash < 1) fx.dust(s.x, s.y, 2, '#1c1830');
      if (t > 2.5) a.toy.toy.uFade.value = 1 - seg(t, 2.6, 3);
    },
  },
  /* Over the rooftops and away. */
  horizon: {
    length: 1.6,
    play(s) {
      const { t, a, fx } = s;
      const k = seg(t, 0, 1.05);
      s.x += s.dx * s.dt * (17 - 5 * k);
      s.y += s.dy * s.dt * (17 - 5 * k);
      s.z = s.z0 + 15 * t - 3 * t * t;
      a.rig.loose = 1;
      a.body.rotation.set(t * 15, 0, t * 9);
      a.body.scale.setScalar(max(0.02, 1 - k * 0.8));
      s.face('scared', { jaw: 1 });
      if (Math.random() < s.dt * 40 && t < 0.8) fx.smoke(s.x, s.y, s.z + 0.4, '#8f8ac0', 0.26);
      if (t > 1.05) {
        a.body.visible = false;
        s.once('ping', () => fx.sparks(s.x, s.y, s.z, 14, '#ffffff', 4));
      }
    },
  },
  /* Stiff as a board. Something grows. */
  timber: {
    length: 2.6,
    play(s) {
      const { t, a, fx } = s;
      const wob = seg(t, 0, 0.7);
      const fall = inn(seg(t, 0.7, 1.05));
      a.body.rotation.set(0, 0, 0);
      const tip = (sin(t * 9) * 0.09 * wob * (1 - fall) + fall * 1.5) * (1 + Math.exp(-max(0, t - 1.05) * 9) * sin(max(0, t - 1.05) * 30) * 0.05);
      const rel = Math.atan2(s.dx, s.dy) - a.root.rotation.y;
      a.body.rotation.set(cos(rel) * tip, 0, -sin(rel) * tip);
      a.rig.pair('wing', 0, 0, -0.05);
      s.face(t < 0.7 ? 'dizzy' : 'dead', { open: t < 0.7 ? 0.8 : 0 });
      if (t > 1.05) s.once('thud', () => {
        fx.slam(s.x + s.dx * 0.6, s.y + s.dy * 0.6, 1.1, s.calm);
        fx.kick(0.25);
      });
      const grow = seg(t, 1.35, 1.7);
      if (grow > 0) {
        const f = s.add('flower', 'flower');
        f.position.set(sin(rel) * 0.75, 0.32, cos(rel) * 0.75);
        f.scale.setScalar(out3(grow) * boing(grow) * 1.25);
      }
      if (t > 2.2) a.toy.toy.uFade.value = 1 - seg(t, 2.2, 2.6);
    },
  },
  /* Hits the camera. Only the person it happened to sees this one. */
  lens: {
    length: 2.1,
    play(s) {
      const { t, a } = s;
      const g = s.glass();
      s.once('light', () => {
        a.skin.castShadow = false;
      });
      const hit = seg(t, 0, 0.16);
      const slide = inn(seg(t, 0.7, 2.1));
      const side = s.seed % 2 ? 1 : -1;
      // Screen directions, in the world.
      const [rx, ry] = [Math.SQRT1_2 * side * g.w * 0.27, -Math.SQRT1_2 * side * g.w * 0.27];
      s.x = g.x + rx;
      s.y = g.y + ry;
      s.z = g.z - slide * g.h * 0.95;
      a.root.rotation.y = PI / 4;
      const k = g.k * (0.25 + 0.75 * out3(hit));
      const jig = t < 0.7 ? 1 + Math.exp(-t * 7) * sin(t * 40) * 0.1 : 1;
      a.body.scale.set(k * 1.22 * jig, (k * 1.05) / jig, k * 0.3);
      a.body.rotation.set(-0.7, 0, side * -0.12 + slide * 0.3 * side);
      a.rig.pair('wing', 0, 0, 1.7).turn('legL', 0, 0, 0.55).turn('legR', 0, 0, -0.55);
      s.face(t < 0.6 ? 'ouch' : 'dizzy', { jaw: 0.7 });
    },
  },
  /* Drills into the pavement and leaves a hat as a deposit. */
  corkscrew: {
    length: 2.2,
    play(s) {
      const { t, a, fx } = s;
      const down = inn(seg(t, 0.3, 1.0));
      a.body.rotation.set(0, t * t * 30, 0);
      a.body.scale.set(1 - 0.35 * seg(t, 0, 0.3), 1 + 0.3 * seg(t, 0, 0.3), 1 - 0.35 * seg(t, 0, 0.3));
      s.z = 0.25 * seg(t, 0, 0.3) - down * (a.persona.tall * 1.4 + 0.2);
      s.face('scared');
      if (down > 0.05 && t < 1.05 && Math.random() < s.dt * 50) fx.debris(s.x, s.y, 0.05, ['#7d7b9c', '#4a4668'], 3.4, 0.5);
      if (t > 1.0) {
        s.once('hole', () => fx.mark(s.x, s.y, 0.42, '#0c0a18', 0.95));
        const p = s.placard('OW');
        p.position.set(0, -s.z - 0.35 + 0.85 * out3(seg(t, 1.15, 1.35)), 0);
        p.rotation.z = sin(t * 9) * 0.12;
        p.visible = t > 1.15 && t < 2.05;
      }
    },
  },
  /* Meets the scenery face first, and slides. */
  splat: {
    length: 2.3,
    play(s) {
      const { t, a } = s;
      a.root.rotation.y = Math.atan2(s.dx, s.dy);
      const slide = inn(seg(t, 0.55, 1.7));
      a.body.scale.set(1.35, 1.12, 0.16);
      a.body.position.set(0, 0, 0.3);
      s.z = max(0, 1.05 * (1 - slide));
      a.rig.pair('wing', 0, 0, 1.75);
      a.rig.turn('legL', 0, 0, 0.5).turn('legR', 0, 0, -0.5);
      s.face('dizzy');
      if (t > 1.9) a.toy.toy.uFade.value = 1 - seg(t, 1.9, 2.3);
    },
  },
  /* On, off, on, off, ash. */
  skeleton: {
    length: 2.5,
    play(s) {
      const { t, a, fx } = s;
      const live = t < 1.05;
      const bones = s.add('bones', 'skeleton');
      const flick = live && sin(t * (s.calm ? 9 : 52)) > 0;
      bones.visible = flick;
      bones.scale.setScalar(a.persona.tall / 1.35);
      bones.position.x = live ? sin(t * 90) * 0.03 : 0;
      a.body.visible = !flick;
      if (live) {
        a.rig.pair('wing', 0, 0, 1.6).pair('leg', 0, 0, 0.4);
        a.body.position.x = sin(t * 83) * 0.035;
        a.toy.toy.uFlash.value.set('#9fe6ff');
        a.toy.toy.uFlashAmount.value = 0.35;
        s.face('scared', { jaw: 1 });
        if (Math.random() < s.dt * 34) fx.sparks(s.x, s.y, 0.8, 3, '#8fe0ff', 4);
      } else {
        a.toy.toy.uFlashAmount.value = 0;
        a.toy.toy.uSoot.value = 0.98;
        const ash = seg(t, 1.35, 1.6);
        s.face('bored', { open: t < 1.2 ? 0 : 1 });
        a.body.scale.set(1 + ash * 0.5, max(0.03, 1 - ash), 1 + ash * 0.5);
        if (ash > 0 && ash < 1) fx.dust(s.x, s.y, 2, '#17132a');
        if (Math.random() < s.dt * 12) fx.smoke(s.x, s.y, 0.4, '#6d6788', 0.2);
        if (t > 2.1) a.toy.toy.uFade.value = 1 - seg(t, 2.1, 2.5);
      }
    },
  },
  /* Well done. One cough. */
  toast: {
    length: 2.4,
    play(s) {
      const { t, a, fx } = s;
      a.toy.toy.uSoot.value = 0.98;
      const cough = abs(sin(seg(t, 0.8, 1.1) * PI));
      a.body.scale.set(1 + cough * 0.1, 1 - cough * 0.16, 1 + cough * 0.1);
      s.face('bored', { open: cough > 0.2 ? 0 : 0.8, jaw: cough });
      if (cough > 0.5) s.once('cough', () => {
        for (let i = 0; i < 5; i++) fx.smoke(s.x, s.y, a.persona.tall * 0.8, '#57506e', 0.3);
      });
      if (Math.random() < s.dt * 9) fx.smoke(s.x, s.y, a.persona.tall, '#57506e', 0.18);
      const go = seg(t, 1.6, 2.0);
      a.body.scale.y *= max(0.02, 1 - inn(go));
      a.body.scale.x *= 1 + go * 0.5;
      a.body.scale.z *= 1 + go * 0.5;
      if (go > 0 && go < 1) fx.dust(s.x, s.y, 2, '#17132a');
      if (t > 2) a.toy.toy.uFade.value = 1 - seg(t, 2.05, 2.4);
    },
  },
  /* Runs on air until it looks down. */
  cliff: {
    length: 2.3,
    play(s) {
      const { t, a } = s;
      const drop = seg(t, 1.35, 2.3);
      if (t < 0.55) {
        const q = t * 34;
        a.rig.turn('legL', sin(q) * 1.1).turn('legR', -sin(q) * 1.1).pair('wing', 0.6, 0, 0.7).turn('hips', 0.2);
        s.x += s.dx * s.dt * 1.4;
        s.y += s.dy * s.dt * 1.4;
        s.face('normal');
      } else {
        // Turn to camera. Everyone needs a moment with their choices.
        const back = PI / 4;
        a.root.rotation.y += Math.atan2(sin(back - a.root.rotation.y), cos(back - a.root.rotation.y)) * min(1, s.dt * 12);
        s.face(t < 0.95 ? 'normal' : 'scared', { open: t > 0.82 && t < 0.9 ? 0 : 1 });
        if (t > 0.9 && t < 1.7) {
          const p = s.placard(s.seed % 2 ? 'BYE' : 'HELP');
          p.position.set(0.5, 0.9, 0.3);
        }
      }
      s.z = -inn(drop) * 16 + (t > 1.25 && t < 1.35 ? 0.06 : 0);
      if (drop > 0) {
        a.rig.pair('wing', 0, 0, 2.6);
        a.body.scale.set(0.86, 1.3, 0.86);
      }
    },
  },
  /* Leaves the body. The body is briefly relieved. */
  soul: {
    length: 3,
    play(s) {
      const { t, a } = s;
      const fall = inn(seg(t, 0, 0.35));
      // The one actor plays both parts: first it falls, then the light part gets up.
      if (t < 0.7) {
        a.body.rotation.x = -fall * 1.5;
        s.face('dead', { open: 0 });
        return;
      }
      const up = seg(t, 0.7, 2.5);
      const tug = t > 2.5 ? out3(seg(t, 2.5, 2.75)) : 0;
      a.body.rotation.x = 0;
      a.toy.toy.uFade.value = 0.52 * (1 - seg(t, 2.8, 3));
      a.toy.toy.uFlash.value.set('#cfe4ff');
      a.toy.toy.uFlashAmount.value = 0.62;
      s.z = (up * 1.9 + sin(t * 3) * 0.07) * (1 - tug * 0.55);
      a.rig.pair('wing', 0, 0, 1.0 + sin(t * 7) * 0.5);
      a.rig.pair('leg', 0.25, 0, 0);
      const h = s.add('halo', 'halo');
      h.position.set(0, a.persona.tall + 0.18 + sin(t * 4) * 0.02, 0);
      h.rotation.x = 0.2;
      s.face('happy');
    },
  },
  /* Overinflated, underprepared. */
  deflate: {
    length: 2.4,
    play(s) {
      const { t, a, fx } = s;
      const blow = seg(t, 0, 0.75);
      if (t < 0.85) {
        const k = 1 + out3(blow) * 0.62;
        a.body.scale.set(k, 1 + blow * 0.3, k);
        a.rig.pair('wing', 0, 0, 1.3 * blow);
        s.z = blow * 0.2;
        s.face('scared', { jaw: 0.1 });
        return;
      }
      const f = seg(t, 0.85, 2.0);
      const w = 9 + (s.seed % 5);
      const v = 7.5 * (1 - f);
      s.x += (cos(t * w) * v + s.dx * 1.4) * s.dt;
      s.y += (sin(t * w * 1.13) * v + s.dy * 1.4) * s.dt;
      s.z = max(0, s.z + (sin(t * 11) * 3 + (f < 0.7 ? 1.4 : -7)) * s.dt);
      const k = max(0.4, 1.62 - f * 1.3);
      a.body.scale.set(k, f > 0.95 ? 0.16 : k * 0.9, k);
      a.body.rotation.set(t * 11, t * 7, t * 13);
      if (f > 0.95) a.body.rotation.set(0, 1, 0);
      a.rig.loose = 1;
      s.face('scared', { jaw: 1 });
      if (Math.random() < s.dt * 40 && f < 0.9) fx.dust(s.x, s.y, 1, '#cfc8ee');
      if (t > 2.1) a.toy.toy.uFade.value = 1 - seg(t, 2.1, 2.4);
    },
  },
  /* Dinner is served, and it is you. */
  rotisserie: {
    length: 2.6,
    play(s) {
      const { t, a, fx } = s;
      a.body.visible = t < 0.12;
      s.once('puff', () => {
        for (let i = 0; i < 9; i++) fx.smoke(s.x, s.y, 0.5, '#cfc8ee', 0.45);
      });
      const r = s.add('roast', 'roast');
      r.visible = t > 0.12;
      const k = out3(seg(t, 0.12, 0.35));
      r.scale.setScalar(k * boing(seg(t, 0.12, 0.9)) * (1 - seg(t, 2.35, 2.6)));
      r.rotation.y = t * 0.7;
      if (Math.random() < s.dt * 9) fx.smoke(s.x, s.y, 0.55, '#e6dcff', 0.14);
    },
  },
  /* Somebody else's problem now. */
  abduction: {
    length: 3,
    play(s) {
      const { t, a, fx } = s;
      const come = out3(seg(t, 0, 0.6));
      const leave = inn(seg(t, 2.1, 3));
      const u = s.add('ufo', 'ufo');
      u.position.set((1 - come) * -9 + leave * 11, 3.1 + sin(t * 5) * 0.06 + leave * 5, (1 - come) * 4 - leave * 7);
      u.rotation.y = t * 2.2;
      const beam = s.add('beam', 'halo');
      const lift = inn(seg(t, 0.8, 2.0));
      beam.visible = t > 0.6 && t < 2.1;
      beam.position.y = 3 - ((t * 2.6) % 1) * 3;
      beam.scale.setScalar(2.2 + sin(t * 20) * 0.1);
      s.once('ring', () => fx.ring(s.x, s.y, 1, '#6ff2cf', 1.6));
      a.body.position.y = lift * 2.9;
      a.body.rotation.set(sin(t * 3) * 0.3 * min(1, lift * 4), t * 2 * min(1, lift * 3), 0);
      a.body.scale.setScalar(max(0.01, 1 - seg(t, 1.85, 2.05)));
      a.rig.pair('wing', 0, 0, 0.8 + sin(t * 9) * 0.3);
      s.face(t < 0.8 ? 'normal' : 'scared');
    },
  },

  /* ---------- endings with a name on them ---------- */

  /* Mochi: smaller, and smaller, and smaller. */
  compress: {
    length: 2.5,
    play(s) {
      const { t, a, fx } = s;
      const n = min(3, Math.floor(t / 0.34));
      const k = [1, 0.62, 0.34, 0.13][n]!;
      const q = (t % 0.34) / 0.34;
      const sq = n < 3 ? 1 + 0.35 * sin(q * PI) * (1 - q) : 1;
      a.body.scale.set(k * sq, k / sq, k * sq);
      if (n > 0) s.once(`c${n}`, () => fx.ring(s.x, s.y, 0.5 * k + 0.2, '#ffffff', 0.2));
      s.face(n < 2 ? 'scared' : 'normal', { open: 1 });
      if (t > 1.15) {
        // A very small bounce, and then a very small rolling away.
        const r = t - 1.15;
        s.z = abs(sin(r * 9)) * 0.4 * Math.exp(-r * 2.2);
        s.x += s.dt * 1.9 * (s.dx || 1);
        s.y += s.dt * 1.9 * s.dy;
        a.body.rotation.set(r * 15, 0, 0);
        a.body.position.y = 0.07;
      }
      if (t > 2.2) a.toy.toy.uFade.value = 1 - seg(t, 2.2, 2.5);
    },
  },
  /* Greg: checks his watch. Yes. That is about right. */
  onTime: {
    length: 3,
    play(s) {
      const { t, a, fx } = s;
      const look = seg(t, 0.1, 0.4) * (1 - seg(t, 1.05, 1.25));
      a.rig.turn('chest', 0.17).turn('neck', 0.26).turn('head', -0.3);
      a.rig.turn('wingL', -1.05 * look, 0, 0.1 * look).turn('wingL2', -1.25 * look, 0, -0.75 * look).turn('head', 0.42 * look, 0.42 * look);
      const nod = seg(t, 1.05, 1.3) * (1 - seg(t, 1.3, 1.5));
      a.rig.turn('head', 0.4 * nod);
      s.face('bored', { open: t > 1.45 ? 0 : 0.42 });
      const fall = inn(seg(t, 1.5, 1.95));
      a.body.rotation.x = -fall * 1.52;
      if (t > 1.95) s.once('thud', () => {
        fx.slam(s.x, s.y, 1.1, s.calm);
        fx.papers(s.x, s.y, 0.3, 10);
        fx.kick(0.25);
      });
      if (t > 2.6) a.toy.toy.uFade.value = 1 - seg(t, 2.6, 3);
    },
  },
  /* Two Guys: the meeting is adjourned. */
  split: {
    length: 3,
    play(s) {
      const { t, a, fx } = s;
      s.once('apart', () => {
        fx.feathers(s.x, s.y, 0.8, '#d9713a', 8, 0, 6);
        fx.feathers(s.x, s.y, 1.2, '#3d97a0', 8, 2, 6);
      });
      // Ray and the coat come off the top. Lou stays where he was, exposed.
      const up = seg(t, 0, 0.55);
      const arc = sin(up * PI) * 0.75;
      const land = seg(t, 0.55, 0.7);
      a.rig.shift('spine', 0.78 * out3(up), arc - 0.52 * inn(up), 0.12 * up);
      a.rig.turn('spine', 0, 0, -0.5 * sin(up * PI) - 0.12 * land);
      a.rig.pair('wing', 0, 0, 1.9 * (1 - land) + 0.4);
      a.rig.turn('low_head', 0, 0.75 * land, 0.05);
      a.rig.turn('chest', 0, -0.9 * land);
      // Then, naturally, they argue about it.
      const row = t > 0.8 && t < 2.35;
      if (row) {
        const ray = sin(t * 7) > 0;
        a.rig.turn(ray ? 'jaw' : 'low_jaw', 0.7 * abs(sin(t * 26)));
        a.rig.turn('head', ray ? 0.25 : -0.15, 0, sin(t * 21) * 0.1).turn('low_head', ray ? -0.2 : 0.2, 0, sin(t * 19) * 0.12);
        a.rig.turn('wingR', -1.3, 0.5, 0).turn('wingR2', -0.4 + sin(t * 17) * 0.45);
        a.rig.pair('low_brow', 0, 0, 0.6);
        s.face('angry');
      } else s.face('scared');
      // Both notice you.
      if (t > 2.35) {
        a.rig.turn('head', 0, 0.9).turn('low_head', 0, -0.75);
        s.face('scared', { open: 1 });
      }
      if (t > 2.6) a.toy.toy.uFade.value = 1 - seg(t, 2.65, 3);
    },
  },
  ...FAREWELLS,
  ...Object.fromEntries(Object.entries(KNOCKOUTS).map(([id, f]) => [`ko-${id}`, f])),
};
/** Who would rather go their own way, and instead of what. */
const SIGNATURE: Record<BirdId, { film: string; for: readonly string[] }> = {
  mochi: { film: 'compress', for: ['timber', 'deflate', 'accordion'] },
  greg: { film: 'onTime', for: ['timber', 'soul', 'corkscrew'] },
  twoguys: { film: 'split', for: ['timber', 'corkscrew', 'splat', 'soul'] },
  tony: { film: 'rollaway', for: ['timber', 'accordion', 'splat', 'deflate'] },
  vex: { film: 'onPurpose', for: ['timber', 'soul', 'deflate', 'splat'] },
  kevin: { film: 'delayed', for: ['timber', 'corkscrew', 'soul', 'accordion'] },
  win98: { film: 'shutdown', for: ['timber', 'soul', 'corkscrew', 'deflate'] },
  pablo: { film: 'resigned', for: ['timber', 'splat', 'soul', 'accordion'] },
};
/** `what` did it. The serious ones have a way of their own, whoever it happened to. */
export function filmFor(anim: string, bird: BirdId, seed: number, what = ''): string {
  if (what in KNOCKOUTS) return `ko-${what}`;
  const own = SIGNATURE[bird];
  if (own.for.includes(anim) && seed % 3 !== 0) return own.film;
  return FILMS3[anim] ? anim : 'timber';
}

const BOARD = new PlaneGeometry(1.16, 0.58);
const signs = new Map<string, MeshBasicMaterial>();
function signFor(text: string): MeshBasicMaterial {
  let m = signs.get(text);
  if (m) return m;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff8e6';
  g.strokeStyle = '#1a1f3d';
  g.lineWidth = 12;
  g.beginPath();
  g.roundRect(8, 8, 240, 112, 14);
  g.fill();
  g.stroke();
  g.fillStyle = '#1a1f3d';
  g.font = '68px Anton, Impact, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 70, 210);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  m = new MeshBasicMaterial({ map, side: DoubleSide, transparent: true, fog: false });
  signs.set(text, m);
  return m;
}

/** One death, from the last mistake to the last feather. */
export class Demise {
  readonly actor: Actor;
  readonly film: Film3;
  private t = 0;
  private readonly done = new Set<string>();
  private readonly extras = new Map<string, Mesh>();
  private readonly made = new Map<string, Object3D>();
  private readonly s: Scene3;
  private readonly own: ToyMaterial;

  constructor(o: { lib: Library; look: Look; prop: ToyMaterial; fx: Fx; parent: Object3D; film: string; x: number; y: number; z: number; dx: number; dy: number; yaw: number; seed: number; calm: boolean; glass: Scene3['glass']; ground?: Ground }) {
    this.film = FILMS3[o.film]!;
    this.actor = new Actor(o.lib, o.look, o.seed, o.prop);
    this.own = toyMaterial({ rim: 0.4 });
    const { actor } = this;
    actor.disarm();
    actor.root.rotation.y = o.yaw;
    actor.root.position.set(o.x, 0, o.y);
    o.parent.add(actor.root);
    const mood: Motion = { t: 0, dt: 0, state: 'idle', age: 0, mood: 'normal', run: 0, step: 0, push: 0, side: 0, swing: 0, ouch: 0, leading: false, act: '', actT: 0, actK: 0, calm: o.calm };
    this.s = {
      t: 0, dt: 0, a: actor, fx: o.fx, lib: o.lib, prop: o.prop, dx: o.dx, dy: o.dy, x: o.x, y: o.y, z: o.z, z0: o.z, ground: o.ground ?? NOWHERE, floor: 0.03, seed: o.seed, calm: o.calm, glass: o.glass,
      once: (name, fn) => {
        if (this.done.has(name)) return;
        this.done.add(name);
        fn();
      },
      add: (name, geo) => {
        let m = this.extras.get(name);
        if (!m) {
          m = new Mesh(o.lib.props.get(geo)!, this.own);
          m.castShadow = geo !== 'halo';
          actor.root.add(m);
          this.extras.set(name, m);
        }
        return m;
      },
      placard: (text) => {
        let m = this.extras.get('sign');
        if (!m) {
          m = new Mesh(BOARD, signFor(text));
          m.renderOrder = 4;
          this.extras.set('sign', m);
          actor.root.add(m);
        }
        m.material = signFor(text);
        // Signs always face the audience.
        m.rotation.y = PI / 4 - actor.root.rotation.y;
        return m;
      },
      keep: (name, make) => {
        let m = this.made.get(name);
        if (!m) {
          m = make();
          this.made.set(name, m);
          actor.root.add(m);
        }
        return m;
      },
      face: (m, q = {}) => {
        mood.mood = m;
        actor.face(this.s.dt, mood, { beak: q.jaw ?? 0, gaze: { x: q.look ?? 0, y: 0 } }, null);
        if (q.open !== undefined) for (const p of ['', 'low_']) for (const e of ['L', 'R']) {
          const b = actor.rig.get(`${p}lid${e}`);
          if (b) actor.rig.turn(`${p}lid${e}`, 0.42 - q.open * 1.5 - (0.42 - this.lidGuess(m) * 1.5));
        }
      },
      piece: (name) => actor.detach(name),
    };
  }
  /** What `face` will have set the lids to, so an exact opening can replace it. */
  private lidGuess(m: Mood): number {
    const base = this.actor.persona.face.open;
    const f = FACES[m].open;
    return max(0, min(1.25, base + f * (f > 0 ? 1.4 : base + 0.25)));
  }
  /** False once it is over. */
  step(dt: number): boolean {
    this.t += dt;
    const { s, actor } = this;
    s.t = this.t;
    s.dt = dt;
    if (this.t >= this.film.length) return false;
    actor.body.position.set(0, 0, 0);
    const sign = this.extras.get('sign');
    if (sign) sign.visible = false;
    this.film.play(s);
    if (sign && s.t < this.film.length) sign.visible = this.touched(sign);
    actor.rig.settle(dt, 18);
    actor.root.position.set(s.x, s.z, s.y);
    // Limbs only fall as far as the street when there is a street under them.
    actor.limp.step(dt, actor.rig.loose, s.z < -0.2 ? -99 : s.floor);
    return true;
  }
  private at = new Vector3(1e9, 0, 0);
  /** A sign shows only on frames where the film positioned it. */
  private touched(m: Mesh): boolean {
    const moved = !this.at.equals(m.position) || this.t - this.seen < 0.05;
    if (!this.at.equals(m.position)) this.seen = this.t;
    this.at.copy(m.position);
    return moved || this.t - this.seen < 0.9;
  }
  private seen = 0;
  dispose(): void {
    for (const o of this.made.values()) o.traverse((q) => {
      // Some of what they were holding is everybody's.
      if (!(q instanceof Mesh) || q.userData.shared) return;
      q.geometry.dispose();
      (q.material as MeshBasicMaterial).dispose();
    });
    this.own.dispose();
    this.actor.dispose();
  }
}
