import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import type { BirdId } from '../../shared/looks.ts';
import type { Rig } from './rig.ts';

/**
 * What everybody does with themselves outside The Roost. Each owl has a place
 * of its own (`homes.ts`) and one thing it does there and nowhere else. The
 * everyday habits in its persona rest while this is on.
 *
 * `k` fades it in and out, `t` is seconds since it settled.
 */
export type Hang = (r: Rig, t: number, k: number, calm: boolean) => void;
const { sin, cos, max, min, abs, floor, PI } = Math;
const ease = (k: number) => k * k * (3 - 2 * k);
const ramp = (a: number, b: number, t: number) => ease(max(0, min(1, (t - a) / (b - a))));
/** In for a while, then out again, once every `every` seconds. */
const spell = (t: number, every: number, from: number, to: number, soft = 0.3) => {
  const q = t % every;
  return ramp(from, from + soft, q) * (1 - ramp(to - soft, to, q));
};

export const HANGS: Record<BirdId, Hang> = {
  /** On the kerb, feet in the road, waving at traffic. */
  mochi(r, t, k, calm) {
    const swing = calm ? 0 : sin(t * 3.1);
    r.shift('hips', 0, -0.17 * k, -0.03 * k).turn('hips', -0.1 * k, 0, 0.05 * sin(t * 0.9) * k);
    r.turn('legL', (-1.35 + swing * 0.3) * k).turn('legR', (-1.35 - swing * 0.3) * k).turn('footL', 0.25 * k).turn('footR', 0.25 * k);
    const wave = spell(t, 7, 1.6, 4) * k;
    r.turn('wingR', 0, 0, -1.9 * wave + sin(t * 15) * 0.45 * wave).turn('head', 0.05 * k, (0.45 * sin(t * 0.8) * (1 - wave)) * k, -0.16 * wave + 0.1 * sin(t * 1.6) * k);
    r.shift('hips', 0, wave * abs(sin(t * 7)) * 0.05, 0);
    // Something interesting about her own feet.
    const look = spell(t + 3.4, 11, 0, 2.6) * k;
    r.turn('head', 0.45 * look).turn('spine', 0.18 * look);
  },
  /** The watch. The door. The watch. The door has not changed. */
  greg(r, t, k) {
    const q = t % 6.4;
    const check = ramp(0, 0.35, q) * (1 - ramp(2.1, 2.4, q)) * k;
    r.turn('wingL', -1.15 * check, 0.3 * check, 0.2 * check).turn('wingL2', -1.35 * check, 0, -0.85 * check).turn('head', 0.42 * check, 0.42 * check, 0).turn('neck', 0.2 * check);
    // Taps it, in case it has stopped. It has not.
    const tap = ramp(0.9, 1.05, q) * (1 - ramp(1.8, 1.95, q)) * k;
    r.turn('wingR', -0.95 * tap, -0.3 * tap, -0.35 * tap).turn('wingR2', (-1.5 + 0.25 * sin(t * 22)) * tap, 0, 0.7 * tap);
    const door = ramp(2.5, 2.9, q) * (1 - ramp(4, 4.4, q)) * k;
    r.turn('head', -0.14 * door, 1.0 * door).turn('spine', 0, 0.35 * door);
    // The sigh takes his whole body and some of tomorrow's.
    const up = ramp(4.4, 4.9, q) * (1 - ramp(4.95, 5.35, q)) * k;
    const down = ramp(5, 5.4, q) * (1 - ramp(6, 6.4, q)) * k;
    r.shift('chest', 0, 0.05 * up - 0.06 * down, 0).size('chest', 1 + 0.07 * up).turn('spine', -0.12 * up + 0.3 * down).turn('neck', 0.3 * down).turn('head', -0.25 * up + 0.3 * down).pair('wing', 0, 0, 0.2 * up - 0.12 * down);
    r.turn('footR', -max(0, sin(t * 9)) * 0.42 * k * (1 - down));
  },
  /** The top half would like to leave. The bottom half has not been told. */
  twoguys(r, t, k, calm) {
    const pull = calm ? 0.3 : sin(t * 1.7) + 0.5 * sin(t * 4.1);
    r.turn('hips', 0, 0.12 * pull * k, 0.1 * pull * k).shift('hips', 0.05 * pull * k, abs(sin(t * 4.1)) * 0.035 * k, 0);
    r.turn('spine', 0, 0, -0.24 * pull * k).turn('chest', 0, -0.2 * pull * k, -0.1 * pull * k).turn('head', 0, 0.3 * pull * k, 0.22 * pull * k);
    r.turn('low_head', 0.1 * k, -0.4 * pull * k, 0);
    // The great wobble, and the save, about twice a minute.
    const q = t % 9;
    const go = ramp(3, 3.9, q) * (1 - ramp(4.5, 4.72, q)) * k;
    const back = ramp(4.55, 4.75, q) * (1 - ramp(5, 5.6, q)) * k;
    r.turn('hips', 0, 0, 0.36 * go - 0.12 * back).turn('spine', 0.1 * go, 0, 0.42 * go - 0.2 * back);
    r.pair('wing', 0, 0, (1.5 + (calm ? 0 : sin(t * 27) * 0.5)) * go).turn('legR', 0, 0, 0.7 * go).turn('low_jaw', 0.6 * go).turn('jaw', 0.5 * go);
    // Coat straightened. Nothing happened.
    const tidy = ramp(5.6, 5.9, q) * (1 - ramp(6.9, 7.2, q)) * k;
    r.pair('wing', -0.7 * tidy, 0, -0.1 * tidy).turn('wingL2', (-1.1 + sin(t * 12) * 0.18) * tidy, 0, -0.7 * tidy).turn('wingR2', (-1.1 + sin(t * 12) * 0.18) * tidy, 0, 0.7 * tidy).turn('head', -0.12 * tidy);
  },
  /** Dinner, or the meal after it. */
  tony(r, t, k) {
    const q = t % 4.6;
    const bite = ramp(0.2, 0.7, q) * (1 - ramp(1.15, 1.6, q)) * k;
    const chew = ramp(1.2, 1.5, q) * (1 - ramp(4, 4.4, q)) * k;
    // The slice stays up. It has right of way.
    r.turn('wingR', -0.62 * k - 0.4 * bite, 0, -0.12 * k).turn('wingR2', -1.35 * k - 0.62 * bite, 0, 0.62 * k + 0.3 * bite);
    r.turn('head', 0.2 * bite - 0.14 * chew, 0, 0.06 * sin(t * 1.4) * k).turn('jaw', 0.75 * bite * (q < 1 ? 1 : 0) + (0.2 + 0.2 * sin(t * 13)) * chew);
    r.turn('spine', -0.09 * k + 0.06 * bite).size('belly', 1 + 0.05 * chew + 0.02 * sin(t * 13) * chew);
    // Approval, addressed to the stomach.
    r.turn('wingL', -0.62 * chew, 0, -0.18 * chew).turn('wingL2', -1.0 * chew, 0, (-0.75 + 0.22 * sin(t * 6.5)) * chew);
    r.shift('hips', 0, 0.012 * abs(sin(t * 6.5)) * chew, 0);
  },
  /** The lamp post is not going anywhere, and neither is she. */
  vex(r, t, k) {
    r.turn('root', 0, 0, 0.25 * k).turn('hips', 0, 0, 0.06 * k).turn('spine', -0.06 * k, 0.12 * k, -0.12 * k);
    // One ankle over the other.
    r.turn('legL', 0, 0, -0.12 * k).turn('legR', -0.24 * k, 0, 0.4 * k).turn('shinR', 0.35 * k).turn('footR', 0.35 * k, 0, 0);
    r.pair('wing', -0.72 * k, 0, 0.02 * k).turn('wingL2', -0.75 * k, 0, -1.35 * k).turn('wingR2', -0.6 * k, 0, 1.35 * k);
    const glance = spell(t, 8, 3, 5.4) * k;
    r.turn('head', (0.3 - 0.4 * glance) * k, (-0.3 + 0.85 * glance) * k, 0.12 * k).turn('neck', 0.1 * k);
    r.turn('tail', 0, 0.35 * sin(t * 1.9) * k).turn('tail2', 0, 0.45 * sin(t * 1.9 - 0.9) * k);
    r.turn('footR', -0.22 * max(0, sin(t * 5.2)) * k * (1 - glance));
  },
  /** He has been winning for some time. */
  kevin(r, t, k, calm) {
    const q = t % 12;
    r.turn('hips', 0.1 * k).turn('neck', -0.05 * k).turn('neck2', 0.06 * k);
    // Closer.
    const near = ramp(2.4, 4.4, q) * (1 - ramp(6.6, 7, q)) * k;
    r.turn('hips', 0.2 * near).turn('neck', 0.22 * near).turn('head', -0.36 * near);
    // Beak to brick, twice, thoughtfully.
    for (const at of [4.7, 5.6]) {
      const b = ramp(at, at + 0.08, q) * (1 - ramp(at + 0.08, at + 0.3, q)) * k;
      r.turn('neck', 0.34 * b).turn('neck2', 0.3 * b).turn('head', 0.1 * b);
    }
    // His head goes all the way round to see whether you are still there. The rest of him stays with the wall.
    const round = ramp(7.6, 9.4, q) * (1 - ramp(10.9, 11.25, q)) * k;
    r.turn('head', 0, (calm ? 0.8 : 2.75) * round, 0.2 * round).turn('jaw', 0.16 * round);
    r.pair('wing', 0, 0, 0.02 * sin(t * 1.1) * k);
  },
  /** A dance, as far as the hardware allows. */
  win98(r, t, k, calm) {
    // Every so often everything stops, and then catches up all at once.
    const q = t % 9;
    const lost = q > 5 && q < 7.4;
    const beat = lost ? 5 : q > 7.4 && q < 7.9 ? 5 + ((q - 7.4) / 0.5) * 2.9 : q;
    const step = floor(beat * 2.4);
    const odd = step % 2 ? 1 : -1;
    const hop = calm ? 0 : max(0, sin(beat * 2.4 * PI));
    if (lost) {
      r.turn('head', 0, 0, 0.12 * k).turn('jaw', 0.35 * k);
      if (!calm) r.shift('head', (floor(t * 24) % 5 === 0 ? 0.03 : 0) * k, 0, 0);
    }
    r.shift('hips', 0, 0.05 * hop * k, 0).turn('hips', 0, 0, 0.13 * odd * k).turn('chest', 0, 0.2 * odd * k, -0.12 * odd * k).turn('head', 0.06 * k, -0.2 * odd * k, 0);
    // Up, up, across, across. It is on step two of a video.
    const arms = step % 4;
    r.turn('wingL', arms === 0 || arms === 1 ? -2.3 * k : -0.9 * k, 0, arms > 1 ? -0.4 * k : 0.3 * k).turn('wingR', arms === 1 || arms === 0 ? (arms ? -2.3 : -0.4) * k : -0.9 * k, 0, arms > 1 ? 0.4 * k : -0.3 * k);
    r.turn('wingL2', arms > 1 ? -1.1 * k : -0.2 * k).turn('wingR2', arms === 3 ? -1.1 * k : -0.2 * k);
  },
  /** Bushes. Moustache. Bushes. */
  pablo(r, t, k) {
    const q = t % 7.5;
    const up = ramp(1.1, 1.7, q) * (1 - ramp(4.6, 4.75, q)) * k;
    const down = k - up;
    r.shift('hips', 0, -0.24 * down, 0).turn('spine', 0.28 * down).turn('head', -0.22 * down).pair('leg', -0.55 * down).pair('foot', 0.5 * down);
    // Left. Right. Left again, because of what he saw on the right.
    const look = q < 2.5 ? -1 : q < 3.4 ? 1 : -1;
    r.turn('head', 0, 0.75 * look * up, 0).turn('chest', 0, 0.22 * look * up);
    const tash = ramp(3.5, 3.75, q) * (1 - ramp(4.4, 4.6, q)) * k;
    r.turn('wingR', -1.1 * tash, 0, 0.1 * tash).turn('wingR2', -1.95 * tash, 0, (0.75 + 0.2 * sin(t * 18)) * tash);
    // Two leaves' worth of camouflage, held in front of the beak.
    r.pair('wing', -0.7 * down, 0, 0.02 * down);
    r.turn('wingL2', -1.5 * down, 0, -0.55 * down).turn('wingR2', -1.5 * down, 0, 0.55 * down);
  },
};

/** Something to hold. Only Tony needs one, and he would not call it a prop. */
let pizza: BufferGeometry | null = null;
export function slice(): Mesh {
  if (!pizza) {
    const g = new BufferGeometry();
    const pos: number[] = [];
    const col: number[] = [];
    const paint: Record<string, [number, number, number]> = { cheese: [1, 0.6, 0.12], crust: [0.62, 0.3, 0.09], sauce: [0.75, 0.08, 0.04], base: [0.85, 0.52, 0.2] };
    const tri = (a: number[], b: number[], c: number[], p: string) => {
      pos.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) col.push(...paint[p]!);
    };
    const quad = (a: number[], b: number[], c: number[], d: number[], p: string) => (tri(a, b, c, p), tri(a, c, d, p));
    const [w, l, h] = [0.15, 0.4, 0.022];
    // The point droops. It is a proper one.
    const tip = [0, -0.07, l];
    const [a, b] = [[-w, h, 0], [w, h, 0]];
    const mid = [[-w * 0.52, h * 0.8, l * 0.48], [w * 0.52, h * 0.8, l * 0.48]];
    quad(a, mid[0]!, mid[1]!, b, 'cheese');
    tri(mid[0]!, tip, mid[1]!, 'cheese');
    quad([-w, -h, 0], [w, -h, 0], [w * 0.52, -h, l * 0.48], [-w * 0.52, -h, l * 0.48], 'base');
    tri([-w * 0.52, -h, l * 0.48], [w * 0.52, -h, l * 0.48], [0, -0.1, l], 'base');
    for (const s of [-1, 1]) {
      quad([s * w, -h, 0], [s * w, h, 0], [s * w * 0.52, h * 0.8, l * 0.48], [s * w * 0.52, -h, l * 0.48], 'sauce');
      quad([s * w * 0.52, -h, l * 0.48], [s * w * 0.52, h * 0.8, l * 0.48], tip, [0, -0.1, l], 'sauce');
    }
    // Crust: a six-sided roll across the back.
    for (let i = 0; i < 6; i++) {
      const [p, q] = [(i / 6) * PI * 2, ((i + 1) / 6) * PI * 2];
      const r = 0.042;
      quad([-w * 1.1, cos(p) * r, sin(p) * r - 0.02], [-w * 1.1, cos(q) * r, sin(q) * r - 0.02], [w * 1.1, cos(q) * r, sin(q) * r - 0.02], [w * 1.1, cos(p) * r, sin(p) * r - 0.02], 'crust');
    }
    // Pepperoni.
    for (const [x, z, r] of [[-0.05, 0.09, 0.034], [0.055, 0.15, 0.032], [-0.015, 0.23, 0.028]] as const) {
      for (let i = 0; i < 7; i++) {
        const [p, q] = [(i / 7) * PI * 2, ((i + 1) / 7) * PI * 2];
        tri([x, h + 0.012, z], [x + sin(q) * r, h + 0.006, z + cos(q) * r], [x + sin(p) * r, h + 0.006, z + cos(p) * r], 'sauce');
      }
    }
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    pizza = g;
  }
  const m = new Mesh(pizza, new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: 2 }));
  m.castShadow = true;
  return m;
}
/** Into the right wing, point first. */
export function hold(bone: Object3D, m: Mesh): void {
  m.position.set(-0.11, -0.4, 0.09);
  m.rotation.set(PI * 0.5, 0.5, 0);
  m.scale.setScalar(1.35);
  bone.add(m);
}
