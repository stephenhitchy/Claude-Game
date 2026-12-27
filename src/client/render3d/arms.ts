import { type BufferGeometry, type Object3D, Quaternion, type SkinnedMesh, Vector3 } from 'three';
import type { Rig } from './rig.ts';

/**
 * An arm with an elbow in it. Told where the hand should be and which way the elbow should stick out, it works out the
 * two joints between. Some of them have very short arms, so an arm may also get a little longer than it is.
 */
export interface Arm {
  upper: Object3D;
  fore: Object3D | null;
  /** Shoulder to elbow, and elbow to the middle of the hand, as the model stands. */
  a: Vector3;
  b: Vector3;
  /** How big the wing is before anybody stretches it. Whoever poses the skeleton says so, with `rested`, whenever they have. */
  base: number;
}
/** As much longer as an arm gets before it gives up. */
const GIVE = 1.5;
/** And one that is all hand. */
const GIVE_ALL = 2.1;

/** Where the hand is on a wing: near the far end of whatever the last bone moves. */
function handOf(skin: SkinnedMesh, bone: Object3D, from: Vector3, along: Vector3): Vector3 {
  const g: BufferGeometry = skin.geometry;
  const [p, si, sw] = [g.attributes.position!, g.attributes.skinIndex!, g.attributes.skinWeight!];
  const index = skin.skeleton.bones.findIndex((b) => b === bone);
  const v = new Vector3();
  const reach: Array<[number, Vector3]> = [];
  for (let i = 0; i < p.count; i++) {
    let w = 0;
    for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === index) w += sw.getComponent(i, k);
    if (w < 0.6) continue;
    v.fromBufferAttribute(p, i).applyMatrix4(skin.bindMatrix).sub(from);
    reach.push([v.dot(along), v.clone()]);
  }
  if (reach.length < 8) return along.clone().multiplyScalar(0.3);
  reach.sort((a, b) => b[0] - a[0]);
  const tip = reach.slice(0, Math.max(6, Math.round(reach.length * 0.16)));
  return tip.reduce((s, [, q]) => s.add(q), new Vector3()).divideScalar(tip.length).multiplyScalar(0.92);
}

export function armsOf(rig: Rig, skin: SkinnedMesh, model: Object3D): { L: Arm; R: Arm } | null {
  model.updateMatrixWorld(true);
  const spot = (o: Object3D) => model.worldToLocal(o.getWorldPosition(new Vector3()));
  const make = (s: 'L' | 'R'): Arm | null => {
    const upper = rig.get(`wing${s}`);
    if (!upper) return null;
    const fore = rig.get(`wing${s}2`) ?? null;
    const shoulder = spot(upper);
    const side = s === 'L' ? 1 : -1;
    if (!fore) {
      // One bone, and all of it is hand.
      const b = handOf(skin, upper, shoulder, new Vector3(side * 0.2, -1, 0.15).normalize());
      return { upper, fore, a: b.clone().multiplyScalar(0.5), b: b.clone().multiplyScalar(0.5), base: 1 };
    }
    const elbow = spot(fore);
    const a = elbow.clone().sub(shoulder);
    return { upper, fore, a, b: handOf(skin, fore, elbow, new Vector3(side * 0.12, -1, 0.12).normalize()), base: 1 };
  };
  const [L, R] = [make('L'), make('R')];
  return L && R ? { L, R } : null;
}
/** The skeleton has just been posed. Measure from here. */
export function rested(arms: { L: Arm; R: Arm } | null): void {
  if (arms) for (const k of ['L', 'R'] as const) arms[k].base = arms[k].upper.scale.x;
}
export const lengthOf = (a: Arm): number => a.a.length() + a.b.length();

const S = new Vector3();
const D = new Vector3();
const P = new Vector3();
const E = new Vector3();
const U = new Vector3();
const F = new Vector3();
const Q = new Quaternion();
const Q2 = new Quaternion();
const Z = new Vector3();

/**
 * Put the hand at `at`, in the world, with the elbow out toward `pole`. `k` is how much of it is this and how much is
 * whatever the arm was doing anyway. The bones' world matrices have to be up to date, and the forearm's still is afterwards.
 */
export function reachFor(arm: Arm, at: Vector3, pole: Vector3, k: number): void {
  const { upper, fore } = arm;
  if (k <= 0.001 || !upper.parent) return;
  upper.parent.updateWorldMatrix(true, false);
  upper.getWorldPosition(S);
  const scale = upper.parent.getWorldScale(Z).y || 1;
  const [a, b] = [arm.a.length() * scale, arm.b.length() * scale];
  D.copy(at).sub(S);
  const far = Math.max(0.02, D.length());
  D.divideScalar(far);
  // Too far: a longer arm. Too near: a folded one, or a shorter one if there is nothing to fold.
  const long = Math.min(fore ? GIVE : GIVE_ALL, Math.max(fore ? 1 : 0.55, far / ((a + b) * 0.985)));
  const [al, bl] = [a * long, b * long];
  const d = Math.min((al + bl) * 0.9999, Math.max(Math.abs(al - bl) + 0.01, far));
  const along = (al * al + d * d - bl * bl) / (2 * al * d);
  P.copy(pole).addScaledVector(D, -pole.dot(D));
  if (P.lengthSq() < 1e-4) P.set(0, -1, 0).addScaledVector(D, D.y);
  P.normalize();
  const turned = fore ? along : 1;
  E.copy(D).multiplyScalar(turned).addScaledVector(P, Math.sqrt(Math.max(0, 1 - turned * turned))).normalize();
  // Shoulder.
  upper.parent.getWorldQuaternion(Q).invert();
  U.copy(E).applyQuaternion(Q).normalize();
  Q2.setFromUnitVectors(F.copy(fore ? arm.a : arm.b).normalize(), U);
  upper.quaternion.slerp(Q2, k);
  // Set, never multiplied: not everybody is posed afresh every frame, and an arm that grows a little each time is soon a wing.
  upper.scale.setScalar(arm.base * (1 + (long - 1) * k));
  upper.updateMatrixWorld(true);
  if (!fore) return;
  // Elbow.
  fore.getWorldPosition(S);
  D.copy(at).sub(S).normalize();
  upper.getWorldQuaternion(Q).invert();
  U.copy(D).applyQuaternion(Q).normalize();
  Q2.setFromUnitVectors(F.copy(arm.b).normalize(), U);
  fore.quaternion.slerp(Q2, k);
  fore.updateMatrixWorld(true);
}
/** Where a hand has ended up, in the world. */
export function handAt(arm: Arm, out: Vector3): Vector3 {
  return (arm.fore ?? arm.upper).localToWorld(out.copy(arm.fore ? arm.b : F.copy(arm.a).add(arm.b)));
}
