import { Euler, type Group, Matrix4, type Object3D, Quaternion, type SkinnedMesh, Vector3 } from 'three';
import type { WeaponId } from '../../shared/sim/chaos/weapons.ts';
import { type Arm, armsOf, handAt, lengthOf, reachFor } from './arms.ts';
import { FEEL, type Feel, PLAIN } from './feel.ts';
import { type Frame, type Hold, HOLDS, type Place, still, type Stance } from './holds.ts';
import type { Built } from './parts.ts';
import type { Rig } from './rig.ts';
import { heave, part, settle, smooth, Spring, wander } from './spring.ts';

/**
 * Having hold of something. This decides where a weapon is, how the owl stands to use it, and what happens to both when it
 * goes off; then it puts the hands on it, elbows and all. The weapon leads and the hands follow, except when nobody is in
 * charge of the owl any more, and then it is the other way round.
 *
 * In three layers, so that legs run while arms aim: a stance goes on top of whatever the persona is doing (`pose`), kicks go
 * straight into the bones and are never smoothed (`jolt`), and the hands are placed last, on the finished body (`place`).
 */
export interface Doing {
  id: WeaponId | null;
  /** Which way it is pointed, next to which way they are facing. */
  aim: number;
  /** Sights up, or holding it back; and for how long, 0 to 1 of what it needs. */
  aiming: boolean;
  charge: number;
  run: number;
  /** Radians through the stride. */
  step: number;
  /** How fast they are turning, radians a second. */
  turning: number;
  /** Nobody at the controls: stunned, thrown, upside down. */
  loose: boolean;
  size: number;
  /** How hard a Graviton Caster is pulling: 0 not at all, 1 it has something. And whether the end of it is somewhere else. */
  pull: number;
  away: boolean;
  calm: boolean;
}

const NONE: Place = { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0 };
const KEYS = ['x', 'y', 'z', 'pitch', 'yaw', 'roll'] as const;
const STANCE = Object.keys(still()) as Array<keyof Stance>;
/** How far through the maul's wind-up it starts to come down. */
const TIP = 0.7;
/** After letting go of something: the arm goes through, the hand is empty, and there is another one. */
const [THROUGH, EMPTY, AGAIN] = [0.075, 0.4, 0.68];
const { sin, cos, min, max, PI, abs, exp } = Math;

export class Handling {
  readonly arms: { L: Arm; R: Arm } | null;
  readonly frame: Frame;
  private readonly now: Place = { ...NONE };
  private readonly stance: Stance = still();
  private hold: Hold | null = null;
  private feel: Feel = PLAIN;
  private id: WeaponId | null = null;
  private built: Built | null = null;
  /** Seconds since it was picked up, since it last went off, and since anything happened at all. */
  private held = 0;
  private since = 9;
  private quiet = 0;
  private shots = 0;
  /** Through the swing: seconds, and how long until it lands. */
  private swing: { t: number; hit: number; landed: boolean } | null = null;
  /** Through a throw: seconds, how long until it is let go of, and how long ago that was. */
  private pitch: { t: number; hit: number; gone: number } | null = null;
  private limp = 0;
  /** How open the end of it is, for the one that opens. */
  private wide = 0;
  private time: number;
  /** Heat in it, 0 to 1: how long somebody has been leaning on the trigger. */
  hot = 0;
  /** The kick, on springs: back, up, round, over. And the owl's: chest, shoulder. And weight, which arrives late. */
  private readonly back = new Spring();
  private readonly up = new Spring();
  private readonly round = new Spring();
  private readonly over = new Spring();
  private readonly chest = new Spring(4, 0.6);
  private readonly shoulder = new Spring(3.6, 0.6);
  private readonly drag = new Spring(3, 0.55);
  private readonly bob = new Spring(4, 0.5);
  private readonly drum = new Spring(7, 0.45);
  private drumAt = 0;
  private readonly live = { L: new Vector3(), R: new Vector3() };
  private readonly rest = { L: new Vector3(), R: new Vector3() };
  private readonly at = new Vector3();
  private readonly to = new Vector3();
  private readonly pole = new Vector3();
  private readonly q = new Quaternion();
  private readonly q2 = new Quaternion();
  private readonly e = new Euler();
  private readonly m = new Matrix4();
  readonly muzzle = new Vector3();
  /** Both ends of the head of a maul, for whatever is coming off it. */
  readonly head = { a: new Vector3(), b: new Vector3() };

  constructor(
    private readonly rig: Rig,
    skin: SkinnedMesh,
    model: Object3D,
    private readonly root: Group,
    deep: number,
    seed: number,
  ) {
    this.arms = armsOf(rig, skin, model);
    this.time = seed * 3.1;
    const s = new Vector3();
    if (this.arms) for (const k of ['L', 'R'] as const) this.rest[k].copy(model.worldToLocal(this.arms[k].upper.getWorldPosition(s)));
    this.frame = { wide: abs(this.rest.R.x), high: this.rest.R.y, deep, arm: this.arms ? lengthOf(this.arms.R) : 0.5 };
  }
  /** Can it be held properly? If not, somebody older does it. */
  static knows(id: WeaponId | null): boolean {
    return !!id && !!HOLDS[id];
  }
  get able(): boolean {
    return !!this.arms;
  }
  /** Seconds since it went off. */
  get after(): number {
    return this.since;
  }
  /** 0 on the way up, 1 the moment it lands, and still 1 while they get their breath back. */
  get falling(): number {
    return this.swing && !this.swing.landed ? part(this.swing.t, this.swing.hit * TIP, this.swing.hit) : 0;
  }
  /** A string that has just been let go of: how far forward of straight it is, this instant. */
  get twang(): number {
    return this.id === 'bow' && this.since < 0.5 ? 0.09 * sin(this.since * 120) * exp(-this.since * 11) : 0;
  }
  /** How far up it has been got, 0 to 1. Down again counts as nothing. */
  get lifted(): number {
    return this.swing && !this.swing.landed ? min(1, this.swing.t / (this.swing.hit * TIP)) : 0;
  }
  get swinging(): boolean {
    return !!this.swing;
  }
  /** An arm is on its way through, whether or not there is still anything in the hand. */
  get throwing(): boolean {
    const p = this.pitch;
    return !!p && (p.gone < 0 ? p.t < p.hit + 0.3 : p.gone < EMPTY);
  }
  /** What it weighs right now, for the legs. */
  get heft(): number {
    return this.hold ? this.feel.heft : 0;
  }

  take(id: WeaponId | null, built: Built | null): void {
    this.id = id;
    this.built = built;
    this.hold = id ? (HOLDS[id] ?? null) : null;
    this.feel = id ? FEEL[id] : PLAIN;
    this.held = 0;
    this.since = 9;
    this.quiet = 0;
    this.shots = 0;
    this.hot = 0;
    this.swing = this.pitch = null;
    this.drumAt = this.wide = 0;
    for (const s of [this.back, this.up, this.round, this.over, this.drum]) s.still();
    if (!this.hold) return;
    const { kick } = this.feel;
    for (const s of [this.back, this.up, this.round, this.over]) s.tune(kick.hz, kick.ring);
    // Out from behind them, already moving.
    const r = this.hold.ready(this.frame);
    Object.assign(this.now, r, { x: r.x * 1.25, y: r.y - this.frame.arm * 0.7, z: r.z * 0.35, pitch: r.pitch - 1.5, yaw: r.yaw + 0.5 });
    this.bob.kick(0.05 + 0.1 * this.feel.heft);
  }
  /** It went off. */
  fire(): void {
    const { kick, body } = this.feel;
    const side = this.shots++ % 2 ? 1 : -1;
    const vary = 0.8 + 0.4 * Math.random();
    // The first of a burst is the worst of it, and leaning on it climbs.
    this.back.kick(kick.back * vary);
    this.up.kick(kick.up * vary * (1 + this.hot * 0.3));
    this.round.kick(kick.side * side * (0.4 + Math.random()));
    this.over.kick(kick.roll * side * vary);
    this.chest.kick(body.chest * vary);
    this.shoulder.kick(body.shoulder * vary);
    this.hot = min(1, this.hot + (this.id === 'aurum' ? 0.12 : 0.35));
    this.since = this.quiet = 0;
  }
  /** It has started to come round, and will be there in `hit` seconds. */
  heaveUp(hit: number): void {
    this.swing = { t: 0, hit, landed: false };
    this.since = 9;
    this.quiet = 0;
  }
  /** Back it goes, to be let go of in `hit` seconds. */
  windUp(hit: number): void {
    this.pitch = { t: 0, hit: max(0.05, hit), gone: -1 };
    this.since = 9;
    this.quiet = 0;
  }
  /** And it is gone. */
  release(): void {
    if (!this.hold?.lob) return;
    this.pitch ??= { t: 0.1, hit: 0.1, gone: -1 };
    if (this.pitch.gone >= 0) return;
    this.pitch.gone = this.since = this.quiet = 0;
    this.chest.kick(-0.12 - 0.1 * this.feel.heft);
  }
  /** Somebody walked into the other end of it. */
  connect(k: number): void {
    this.chest.kick(-0.05 * k);
    this.back.kick(0.04 * k);
  }

  /** What they stand like. Before the skeleton settles, on top of everything else it has been told. */
  pose(dt: number, d: Doing): void {
    this.time += dt;
    this.held += dt;
    this.since += dt;
    this.quiet = d.aiming || d.run > 0.2 || d.loose || this.swing ? 0 : this.quiet + dt;
    this.hot = max(0, this.hot - dt * (this.since > 0.2 ? 0.55 : 0));
    const { hold, rig } = this;
    this.limp += ((d.loose ? 1 : 0) - this.limp) * (1 - exp(-dt * (d.loose ? 22 : 9)));
    if (this.swing) {
      this.swing.t += dt;
      if (!this.swing.landed && this.swing.t >= this.swing.hit) {
        this.swing.landed = true;
        this.since = 0;
        this.up.kick(this.feel.kick.up);
        this.over.kick(this.feel.kick.roll * (Math.random() < 0.5 ? 1 : -1));
        this.chest.kick(this.feel.body.chest);
      }
      if (this.swing.t > this.swing.hit + this.feel.rest) this.swing = null;
    }
    if (this.pitch) {
      const p = this.pitch;
      if (p.gone < 0) {
        // Nobody has said it went. They have been wrong before.
        if ((p.t += dt) > p.hit + 0.35) this.pitch = null;
      } else if ((p.gone += dt) > AGAIN) this.pitch = null;
    }
    const s = this.stance;
    const live = hold && !d.loose;
    const using = live && (d.aiming || this.since < this.feel.rest + 0.25);
    const quick = 1 - exp(-dt * (this.since < 0.12 ? 34 : using ? 16 : 9));
    const strain = live ? d.charge ** 1.5 : 0;
    for (const k of STANCE) {
      const want = !live ? 0 : ((using ? hold.using[k] : undefined) ?? hold.stance[k] ?? 0) * (k === 'legs' || k === 'crouch' ? 1 - 0.75 * d.run : 1);
      s[k] += (want - s[k]) * quick;
    }
    const over: Stance = { ...s };
    if (this.swing) this.lifting(over);
    if (this.pitch) this.pitching(over);
    if (!live && this.limp > 0.9 && !hold) return;
    // Leaning into something that will not stop pushing back.
    const lean = this.id === 'aurum' ? this.hot * 0.13 : 0;
    // A thing with weight pulls them off line when they turn, and puts a roll in the walk.
    const { heft } = this;
    const turn = this.drag.step(dt, max(-1, min(1, d.turning * 0.07 * heft)));
    const roll = heft * d.run * 0.085 * sin(d.step);
    rig.turn('hips', over.hipX + heft * 0.07 * d.run, over.hipY, roll);
    const chest = rig.has('chest');
    rig.turn('spine', over.spineX + lean + strain * 0.05 + (chest ? 0 : over.chestX), over.spineY * (chest ? 0.55 : 1) - turn * 0.4, over.spineZ - roll * 0.6);
    if (chest) rig.turn('chest', over.chestX, over.spineY * 0.45);
    rig.turn('head', over.headX - lean * 0.6, over.headY, over.headZ);
    rig.turn('legL', -over.legs).turn('legR', over.legs).turn('footL', over.legs * 0.8).turn('footR', -over.legs * 0.8);
    rig.turn('shinL', over.crouch * 3).turn('shinR', over.crouch * 3);
    rig.shift('hips', 0, -over.crouch - strain * 0.03, 0);
    if (hold && !hold.other && this.id !== 'bow') rig.turn(hold.hand === 'R' ? 'wingL' : 'wingR', 0.25 * over.spare, 0, (hold.hand === 'R' ? 1 : -1) * over.spare);
    // Everything shakes, more and more, until it goes.
    if (strain > 0.02 && !d.calm && this.feel.brace.shake) {
      const k = strain * this.feel.brace.shake;
      rig.turn('spine', wander(this.time * 7, 1) * k * 0.3, wander(this.time * 6, 2) * k * 0.3).turn('head', wander(this.time * 9, 3) * k * 0.4);
    }
  }
  /** The biggest thing anybody here ever does on purpose: down, up onto their toes, and all of it over the top. */
  private lifting(s: Stance): void {
    const { t, hit } = this.swing!;
    const k = t / hit;
    const [dip, up, down] = [smooth(part(k, 0, 0.2)) * (1 - part(k, 0.2, 0.45)), settle(part(k, 0.18, TIP), 2), heave(part(k, TIP, 1), 2.2)];
    const out = this.swing!.landed ? smooth(part(t - hit, this.feel.rest * 0.35, this.feel.rest)) : 0;
    const bent = down * (1 - out);
    s.crouch += 0.13 * dip - 0.07 * up * (1 - down) + 0.17 * bent;
    s.spineX += 0.22 * dip - 0.42 * up * (1 - down) + 0.74 * bent;
    s.hipX += 0.1 * dip - 0.16 * up * (1 - down) + 0.3 * bent;
    s.spineY += -0.22 * up * (1 - down) + 0.1 * bent;
    s.headX += 0.28 * up * (1 - down) - 0.62 * bent;
    s.legs += 0.1 * up + 0.42 * bent;
  }

  /** How far back, how far through, how far past, and how far home again. */
  private stages(): { back: number; through: number; past: number; home: number } {
    const { t, hit, gone } = this.pitch!;
    return { back: settle(part(t, 0, hit), 1.6), through: gone < 0 ? 0 : settle(part(gone, 0, THROUGH), 1.8), past: gone < 0 ? 0 : smooth(part(gone, THROUGH * 0.8, 0.27)), home: gone < 0 ? 0 : smooth(part(gone, 0.32, AGAIN)) };
  }
  /** Shoulder back, foot forward, and then the whole of them goes after it. */
  private pitching(s: Stance): void {
    const { back, through, home } = this.stages();
    const [a, b] = [back * (1 - through), through * (1 - home)];
    const one = this.hold!.lob === 'one';
    s.spineY += one ? -0.5 * a + 0.75 * b : 0;
    s.hipY += one ? -0.18 * a + 0.22 * b : 0;
    s.headY += one ? 0.45 * a - 0.62 * b : 0;
    s.spineX += (one ? -0.16 : -0.34) * a + (one ? 0.34 : 0.52) * b;
    s.headX += (one ? 0.1 : 0.2) * a - 0.3 * b;
    s.hipX += -0.06 * a + 0.12 * b;
    s.legs += 0.12 * a + 0.32 * b;
    s.crouch += 0.02 * a + 0.055 * b;
    s.spare += 0.5 * a - 0.2 * b;
  }

  /** Straight into the bones, after they have settled. A kick that has been smoothed is a nudge. */
  jolt(dt: number, posed: boolean): void {
    const [c, r] = [this.chest.step(dt), this.shoulder.step(dt)];
    // On top of a pose. Not on top of the last one of these.
    if (!this.hold || !posed) return;
    const bone = this.rig.get('chest') ?? this.rig.get('spine');
    if (bone) {
      bone.rotation.x -= c;
      // The arm it is in goes back with it, and the shoulder goes with the arm.
      bone.rotation.y -= r * (this.hold.hand === 'R' ? 1 : -1);
    }
    const head = this.rig.get('head');
    if (head) {
      head.rotation.x += c * 0.55;
      head.rotation.y += r * 0.7;
    }
  }

  /** Where it goes this moment, before anybody has been kicked by it. */
  private want(d: Doing): Place {
    const { hold, frame: f } = this;
    const using = d.aiming || this.since < this.feel.rest * 0.8 || (d.run < 0.3 && this.held > 0.2 && this.since < 1.4);
    const r = using ? hold!.aim(f) : hold!.ready(f);
    if (!using && d.run > 0.35 && this.id !== 'maul') {
      const w = hold!.run(f);
      const k = smooth(part(d.run, 0.35, 0.9)) * 0.85;
      for (const n of KEYS) r[n] += (w[n] - r[n]) * k;
    }
    return r;
  }
  /** A great deal of steel, going over. Up is slow because it is heavy, and down is fast for the same reason. */
  private overhead(r: Place): void {
    const f = this.frame;
    const { t, hit, landed } = this.swing!;
    const k = t / hit;
    const [dip, up, down] = [smooth(part(k, 0, 0.2)) * (1 - part(k, 0.2, 0.42)), settle(part(k, 0.16, TIP), 2.4), heave(part(k, TIP, 1), 2.6)];
    const back = landed ? smooth(part(t - hit, this.feel.rest * 0.38, this.feel.rest)) : 0;
    const top = { x: -f.wide * 0.35, y: f.high + f.arm * 0.62, z: f.deep * 0.1 - 0.02, pitch: 2.75, yaw: 0, roll: 0.05 };
    const low = { x: -f.wide * 0.15, y: max(0.3, f.high - f.arm * 1.05), z: f.deep * 0.8 + f.arm * 0.62, pitch: 0, yaw: 0, roll: 0 };
    // Its head on the pavement, however tall they are.
    low.pitch = -Math.asin(min(0.9, (low.y - 0.14) / (0.68 * this.hold!.size)));
    for (const n of KEYS) {
      const start = r[n] - (n === 'y' ? dip * 0.14 : 0) - (n === 'pitch' ? dip * 0.25 : 0);
      let v = start + (top[n] - start) * up;
      // Through the front, and not through the owl.
      v += (low[n] - v) * (n === 'pitch' ? down : n === 'z' ? smooth(min(1, down * 1.8)) : down);
      if (n === 'z') v += sin(down * PI) * f.arm * 0.4;
      r[n] = v + (r[n] - v) * back;
    }
  }

  /** Over the shoulder, or over the head, and out of the front of that as far as an arm goes. */
  private pitched(r: Place): void {
    const f = this.frame;
    const both = this.hold!.lob === 'both';
    const { back, through, past, home } = this.stages();
    const from = both ? { x: r.x, y: f.high + f.arm * 0.72, z: -f.deep * 0.1, pitch: 0.7, yaw: 0, roll: 0 } : { x: -f.wide - 0.24, y: f.high + f.arm * 0.4, z: -f.arm * 0.42, pitch: 0.9, yaw: 0.1, roll: -0.25 };
    const to = both ? { x: r.x, y: f.high + f.arm * 0.3, z: f.deep * 0.5 + f.arm * 0.95, pitch: -0.5, yaw: 0, roll: 0 } : { x: -f.wide * 0.4, y: f.high + f.arm * 0.16, z: f.deep * 0.5 + f.arm * 1.05, pitch: -0.35, yaw: 0, roll: 0 };
    const low = both ? { x: r.x, y: f.high - f.arm * 0.65, z: f.deep * 0.8 + f.arm * 0.6, pitch: -1, yaw: 0, roll: 0 } : { x: f.wide * 0.45, y: f.high - f.arm * 0.72, z: f.deep * 0.9 + f.arm * 0.36, pitch: -1, yaw: 0.4, roll: 0 };
    for (const n of KEYS) {
      let v = r[n] + (from[n] - r[n]) * back;
      v += (to[n] - v) * through;
      v += (low[n] - v) * past;
      r[n] = v + (r[n] - v) * home;
    }
    // Up, over and down. A straight line from back there to out here goes through their head.
    r.y += sin(through * PI) * f.arm * 0.3;
  }

  /** Put it where it goes, and then put their hands on it. The body has finished moving. `hand` is a child of the root. */
  place(dt: number, d: Doing, hand: Group): void {
    const { hold, arms, now, feel } = this;
    if (!hold || !arms || !this.built) return;
    const r = this.want(d);
    if (this.id !== 'maul') r.yaw += d.aim;
    else r.yaw += this.swing ? d.aim : max(-0.5, min(0.5, d.aim));
    if (this.swing) this.overhead(r);
    if (this.pitch) this.pitched(r);
    const fast = this.swing || (this.pitch && this.pitch.gone < 0.35) ? 60 : this.since < 0.12 ? 42 : d.aiming ? 20 : 11 - 5 * feel.heft;
    const k = 1 - exp(-dt * fast);
    for (const n of KEYS) now[n] += (r[n] - now[n]) * k;
    const [back, up, round, over] = [this.back.step(dt), this.up.step(dt), this.round.step(dt), this.over.step(dt)];
    const bob = this.bob.step(dt, -0.018 * feel.heft * d.run * abs(sin(d.step)));
    // Never still, not even when they are. More so with something heavy, and a great deal more when it is about to go.
    const strain = d.charge ** 1.6 * feel.brace.shake;
    const [t, live] = [this.time, d.calm ? 0 : 1];
    const sway = (0.006 + 0.012 * feel.heft) * live;
    // The shoulders, wherever they have got to: a crouch or a stagger takes the weapon with it.
    this.root.updateMatrixWorld(true);
    this.live.R.copy(this.root.worldToLocal(arms.R.upper.getWorldPosition(this.at)));
    this.live.L.copy(this.root.worldToLocal(arms.L.upper.getWorldPosition(this.at)));
    const [mx, my, mz] = [(this.live.R.x + this.live.L.x) / 2, (this.live.R.y + this.live.L.y) / 2 - this.frame.high, (this.live.R.z + this.live.L.z) / 2];
    const a = d.aim;
    const [sa, ca] = [sin(a), cos(a)];
    const px = now.x + wander(t * 0.33, 5) * sway;
    const py = now.y + wander(t * 0.41, 6) * sway + bob;
    const pz = now.z - back;
    // Turned with the aim, about the middle of them.
    hand.position.set(px * ca + pz * sa + mx * 0.8 + wander(t * 11, 1) * strain * 0.05, py + my * 0.9 + max(0, up) * 0.05 + wander(t * 13, 2) * strain * 0.05, pz * ca - px * sa + mz * 0.8);
    // What is swung was made standing up. Everything else was made lying down.
    const made = this.id === 'maul' ? PI / 2 : 0;
    hand.rotation.set(made - (now.pitch + up + wander(t * 0.5, 7) * sway * 0.8 + wander(t * 12, 3) * strain * 0.09), now.yaw + round + wander(t * 9, 4) * strain * 0.05, now.roll + over, 'YXZ');
    const size = hold.size * d.size;
    const grown = this.built.scale.x + (size - this.built.scale.x) * (1 - exp(-dt * 16));
    this.built.scale.setScalar(grown);
    const gone = this.pitch?.gone ?? -1;
    if (gone >= 0 && gone < EMPTY) {
      // The next one is on its way up from wherever they keep them.
      this.built.visible = false;
      this.built.scale.setScalar(0.25 * size);
    } else this.built.visible = true;
    this.built.position.set(-hold.main[0] * grown, -hold.main[1] * grown, -hold.main[2] * grown);
    if (this.limp > 0.02) {
      // Nobody is holding this so much as attached to it.
      const arm = arms[hold.hand];
      this.root.worldToLocal(handAt(arm, this.at));
      hand.position.lerp(this.at, this.limp);
      (arm.fore ?? arm.upper).getWorldQuaternion(this.q);
      this.q2.setFromRotationMatrix(this.m.extractRotation(this.root.matrixWorld)).invert().multiply(this.q);
      hand.quaternion.slerp(this.q2, this.limp);
    }
    this.moving(dt, d);
    hand.updateMatrixWorld(true);
    this.muzzle.fromArray(hold.muzzle as unknown as number[]).applyMatrix4(this.built.matrixWorld);
    if (this.id === 'maul') {
      this.head.a.set(0, 0.6, 0).applyMatrix4(this.built.matrixWorld);
      this.head.b.set(0, 1.06, 0).applyMatrix4(this.built.matrixWorld);
    }
    const grip = 1 - this.limp;
    if (grip < 0.03) return;
    const [main, other] = hold.hand === 'R' ? (['R', 'L'] as const) : (['L', 'R'] as const);
    this.grab(main, hold.main, hold, grip);
    const { since: t2 } = this;
    if (this.id === 'bow') {
      // Two of them on the string while there is something to pull; then it is gone, and the hand is still back there.
      const pulled = 1 - (1 - d.charge) ** 2;
      const k = d.aiming ? smooth(part(d.charge, 0, 0.12)) : 1 - smooth(part(t2, 0.12, 0.45));
      if (k > 0.01) this.grab('R', [0, 0.28, -0.07 - 0.46 * (d.aiming ? pulled : 1) - 0.08 * part(t2, 0, 0.1)], hold, grip * k);
    }
    // Off the grip, on to the bolt, back, forward, and home again.
    const working = this.id === 'sniper' ? smooth(part(t2, 0.18, 0.28)) * (1 - smooth(part(t2, 0.74, 0.86))) : 0;
    if (working > 0.02) this.grab(main, [0.12, 0.27, -0.12 - 0.16 * smooth(part(t2, 0.34, 0.46)) * (1 - smooth(part(t2, 0.52, 0.66)))], hold, grip * working);
    if (hold.other && !(this.id === 'maul' && !this.swing && d.run > 0.6)) this.grab(other, hold.other, hold, grip);
  }
  private grab(side: 'L' | 'R', at: readonly [number, number, number], hold: Hold, k: number): void {
    this.to.fromArray(at as unknown as number[]).applyMatrix4(this.built!.matrixWorld);
    this.pole.fromArray(hold.elbows[side === 'R' ? 0 : 1] as unknown as number[]);
    this.e.set(0, this.root.rotation.y, 0);
    this.pole.applyEuler(this.e);
    reachFor(this.arms![side], this.to, this.pole, k);
  }

  /** The works. */
  private moving(dt: number, d: Doing): void {
    const b = this.built!;
    const t = this.since;
    if (this.id === 'magnum') {
      // Back under the thumb while it is being put level again, round one, and forward faster than anybody can see.
      const cock = settle(part(t, 0.2, 0.36), 2);
      b.set('hammer', t < 0.03 ? 0.5 : t > 8 ? 0 : -0.75 * cock);
      b.set('trigger', t < 0.09 ? 0.4 * (1 - t / 0.09) : 0);
      const goal = (this.shots * PI) / 3;
      this.drumAt += ((t > 0.2 || t > 8 ? goal : goal - PI / 3) - this.drumAt) * (1 - exp(-dt * 26));
      b.set('drum', 0, 0, this.drumAt);
    } else if (this.id === 'sniper') {
      const open = smooth(part(t, 0.26, 0.36)) * (1 - smooth(part(t, 0.66, 0.76)));
      const slid = smooth(part(t, 0.34, 0.46)) * (1 - smooth(part(t, 0.52, 0.66)));
      b.set('bolt', 0, 0, -1.05 * open, 0, 0, -0.16 * slid);
    } else if (this.id === 'lance') {
      // It opens as it fills, trembles, and shuts with a bang.
      const k = d.aiming ? smooth(d.charge) : 0;
      const shut = t < 0.9 ? 0.16 * (1 - part(t, 0, 0.9)) : 0;
      const gap = 0.045 * k + shut * 0.5;
      const buzz = d.calm ? 0 : k * k * 0.006 * sin(this.time * 90);
      b.set('top', 0, 0, 0, 0, gap + buzz, -0.05 * k);
      b.set('under', 0, 0, 0, 0, -gap * 0.7 - buzz, -0.05 * k);
      this.drumAt += dt * (k > 0 ? 2 + 26 * k * k : max(0, 14 * (1 - t / 1.4)));
      for (let i = 0; i < 5; i++) b.set(`ring${i}`, 0, 0, this.drumAt * (i % 2 ? -1 : 1), 0, 0, 0.02 * k * sin(this.time * 8 + i));
      b.set('mouth', 0, 0, this.drumAt * 0.25, 0, 0, 0.05 * k - shut * 0.4);
      b.heat(d.aiming ? 0.12 + 0.95 * d.charge ** 1.4 : 0.1 + 0.75 * max(0, 1 - t / 1.6));
    } else if (this.id === 'graviton') {
      // It opens for what is coming, trembles while it has it, and shuts behind it on the way out.
      const shut = t < 0.5 ? 0.24 * exp(-t * 9) * cos(t * 40) : 0;
      this.wide += (d.pull - this.wide) * (1 - exp(-dt * 13));
      const k = this.wide;
      const buzz = d.calm ? 0 : k * 0.016 * sin(this.time * 80);
      const open = 0.24 * k - shut + buzz;
      b.set('left', 0, open).set('right', 0, -open);
      this.drumAt += dt * (1 + 11 * k + 16 * exp(-t * 3));
      const tip = 0.1 + 0.5 * k;
      b.set('inner', tip * sin(this.drumAt), tip * cos(this.drumAt), 0, 0, 0, 0.03 * k);
      b.set('outer', -tip * 0.8 * cos(this.drumAt * 1.3), tip * 0.8 * sin(this.drumAt * 1.3), 0, 0, 0, 0.05 * k - shut * 0.2);
      b.set('core', this.drumAt, this.drumAt * 0.7, 0);
      // What is at the end of it now is darker than that.
      b.show('core', k < 0.5);
    } else if (this.id === 'piston') {
      b.show('fist', !d.away);
      // Home, with a bang.
      b.set('fist', 0, 0, 0, 0, 0, t > 0.5 && t < 0.8 ? -0.06 * sin(part(t, 0.5, 0.8) * PI) : 0);
    } else if (this.id === 'maul') {
      this.drumAt += dt * (1.2 + (this.swing ? 16 : 0));
      b.set('core', 0, 0, this.drumAt);
    }
  }
}
