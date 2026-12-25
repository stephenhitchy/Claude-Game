import { type AnimationAction, AnimationMixer, BackSide, type BufferGeometry, Color, EqualStencilFunc, GreaterDepth, Group, KeepStencilOp, AlwaysStencilFunc, Mesh, MeshBasicMaterial, type Object3D, Quaternion, ReplaceStencilOp, SkinnedMesh, Vector3 } from 'three';
import { type BirdId, colorHex, type Look } from '../../shared/looks.ts';
import type { WeaponId } from '../../shared/sim/chaos/weapons.ts';
import type { OwlView } from '../net/game.ts';
import { Animator, type Surroundings } from '../render/animator.ts';
import type { Mood } from '../render/owl.ts';
import { type Library, skinOf } from './library.ts';
import { type Motion, type Persona, PERSONAS } from './personas.ts';
import { Rig } from './rig.ts';
import { type ToyMaterial, toyMaterial } from './toy.ts';

/** Simulation heading (0 along +x) to a turn about the vertical axis. */
export const facing = (a: number): number => Math.PI / 2 - a;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a = -1, b = 1) => Math.max(a, Math.min(b, v));
const DOWN = new Vector3(0, -1, 0);

/** How open the eyes are, how high and how angry the brows, how open the beak. */
export const FACES: Record<Mood, { open: number; brow: number; anger: number; jaw: number; squint: number }> = {
  normal: { open: 0, brow: 0, anger: 0, jaw: 0, squint: 0 },
  angry: { open: -0.16, brow: -0.035, anger: 0.85, jaw: 0.15, squint: 0.35 },
  scared: { open: 0.35, brow: 0.055, anger: -0.4, jaw: 0.35, squint: 0 },
  smug: { open: -0.38, brow: 0.02, anger: 0.12, jaw: 0, squint: 0.35 },
  ouch: { open: -0.9, brow: -0.02, anger: -0.45, jaw: 0.8, squint: 0.9 },
  dizzy: { open: -0.35, brow: 0.03, anger: -0.2, jaw: 0.3, squint: 0 },
  happy: { open: -0.06, brow: 0.05, anger: -0.12, jaw: 0.6, squint: 0.78 },
  dead: { open: -1, brow: 0, anger: 0, jaw: 0.4, squint: 1 },
  strain: { open: -0.6, brow: -0.02, anger: 0.3, jaw: 0.25, squint: 0.6 },
  bored: { open: -0.45, brow: -0.005, anger: -0.1, jaw: 0, squint: 0 },
};

/** Only where scenery hides you, and only for you. */
const ghostMaterial = (color: string) =>
  new MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthFunc: GreaterDepth, depthWrite: false, stencilWrite: true, stencilFunc: EqualStencilFunc, stencilRef: 0, stencilFail: KeepStencilOp, stencilZFail: KeepStencilOp, stencilZPass: KeepStencilOp, fog: false });

/**
 * One owl on the street. The 2D `Animator` still decides what it is doing and
 * how it feels, and keeps the springs; this gives that a skeleton, a face and
 * a way of walking that belongs to one character and nobody else.
 */
export class Actor {
  /** Position and heading. */
  readonly root = new Group();
  /** Squash, tumble and recoil happen here, about the middle of the body. */
  readonly body = new Group();
  readonly model: Group;
  readonly rig: Rig;
  readonly skin: SkinnedMesh;
  readonly toy: ToyMaterial;
  readonly persona: Persona;
  readonly brain: Animator;
  private readonly hat: Mesh | null = null;
  private readonly hand = new Group();
  private weapon: { id: WeaponId; mesh: Mesh } | null = null;
  private ghost: SkinnedMesh | null = null;
  private readonly mixer: AnimationMixer | null = null;

  private yaw = 0;
  private step = 0;
  private last = { x: 0, y: 0, vx: 0, vy: 0, started: false };
  private readonly recoil = { x: 0, z: 0, vx: 0, vz: 0 };
  private flash = 0;
  private ouch = 0;
  private act = '';
  private actT = 0;
  private actFor = 0;
  private actIn = 1;
  private tumble = 0;
  private blink = 1.5;
  private time: number;
  /** Tears, feathers and dust are the stage's business; this says when. */
  crying = 0;
  footfall = false;

  constructor(
    private readonly lib: Library,
    readonly look: Look,
    seed: number,
    private readonly propToy: ToyMaterial,
  ) {
    this.persona = PERSONAS[look.bird];
    this.brain = new Animator(seed);
    this.time = seed * 7.3;
    this.model = lib.owl(look.bird);
    this.skin = skinOf(this.model);
    this.toy = toyMaterial({ accent: colorHex(look.color), rim: 0.62 });
    if (this.persona.tone) this.toy.color.set(this.persona.tone);
    this.toy.stencilWrite = true;
    this.toy.stencilRef = 1;
    this.toy.stencilFunc = AlwaysStencilFunc;
    this.toy.stencilZPass = ReplaceStencilOp;
    this.skin.material = this.toy;
    this.skin.castShadow = this.skin.receiveShadow = true;
    // The bind-pose bounds are wrong once it moves; eight owls are never worth culling.
    this.skin.frustumCulled = false;
    this.rig = new Rig(this.model, this.persona.dangles);
    this.body.add(this.model);
    this.root.add(this.body);
    this.root.add(this.hand);
    const hatGeo = look.hat !== 'none' ? lib.props.get(`hat_${look.hat}`) : undefined;
    if (hatGeo && look.hat === 'shades') {
      this.hat = this.sunglasses(hatGeo);
    } else if (hatGeo) {
      const { bone, y, z, size, rx = 0 } = this.persona.hat;
      this.hat = new Mesh(hatGeo, propToy);
      this.hat.castShadow = true;
      const b = this.rig.get(bone)!;
      const at = new Vector3();
      this.model.updateMatrixWorld(true);
      b.getWorldPosition(at);
      this.model.worldToLocal(at);
      this.hat.position.set(-at.x, y - at.y, z - at.z);
      this.hat.rotation.x = rx;
      this.hat.scale.setScalar(size);
      b.add(this.hat);
    }
    // A clip named after a state, animated in Blender, takes over the bones it touches.
    if (this.model.animations.length) this.mixer = new AnimationMixer(this.model);
  }
  /** Glasses go on the eyes, wherever this character keeps them. */
  private sunglasses(geo: BufferGeometry): Mesh {
    const at = (n: string) => {
      const v = new Vector3();
      this.rig.get(n)!.getWorldPosition(v);
      return this.model.worldToLocal(v);
    };
    this.model.updateMatrixWorld(true);
    const [l, r, h] = [at('eyeL'), at('eyeR'), at('head')];
    const { z, size } = this.persona.shades;
    const m = new Mesh(geo, this.propToy);
    m.castShadow = true;
    m.position.set(0, (l.y + r.y) / 2 - h.y, (l.z + r.z) / 2 - h.z + z);
    m.scale.setScalar((Math.abs(l.x - r.x) / 0.2) * size);
    this.rig.get('head')!.add(m);
    return m;
  }
  get bird(): BirdId {
    return this.look.bird;
  }

  /** Show through walls, in the player's own colour. */
  reveal(on: boolean): void {
    if (on && !this.ghost) {
      this.ghost = new SkinnedMesh(this.skin.geometry, ghostMaterial(colorHex(this.look.color)));
      this.ghost.bind(this.skin.skeleton, this.skin.bindMatrix);
      this.ghost.frustumCulled = false;
      this.ghost.renderOrder = 5;
      this.skin.parent!.add(this.ghost);
    }
    if (this.ghost) this.ghost.visible = on;
  }

  /** A thin bright edge, so you never lose yourself in a crowd. */
  outline(on: boolean): void {
    if (on && !this.edge) {
      const m = new MeshBasicMaterial({ color: new Color(colorHex(this.look.color)).lerp(new Color('#ffffff'), 0.7), side: BackSide, fog: false });
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(objectNormal) * 0.017;');
      };
      m.customProgramCacheKey = () => 'edge';
      this.edge = new SkinnedMesh(this.skin.geometry, m);
      this.edge.bind(this.skin.skeleton, this.skin.bindMatrix);
      this.edge.frustumCulled = false;
      this.skin.parent!.add(this.edge);
    }
    if (this.edge) this.edge.visible = on;
  }
  private edge: SkinnedMesh | null = null;

  onHit(amount: number, force: number, kind: string, a: number): void {
    this.brain.onHit(amount, force, kind);
    this.flash = 1;
    this.ouch = 1;
    this.toy.toy.uFlash.value.set(kind === 'burn' || kind === 'blast' ? '#ffd9a0' : kind === 'shock' ? '#bfe6ff' : '#ffffff');
    const rel = facing(a) - this.yaw;
    const k = Math.min(9, 2 + force * 0.55);
    this.recoil.vx += Math.cos(rel) * k;
    this.recoil.vz -= Math.sin(rel) * k;
    this.rig.jolt(Math.cos(rel) * force * 0.9, Math.sin(rel) * force * 0.9);
    if (this.bird === 'mochi' && amount < 34) this.crying = 1.7;
    this.act = '';
  }
  reset(): void {
    this.last.started = false;
    this.flash = this.ouch = this.crying = this.tumble = 0;
    this.recoil.x = this.recoil.z = this.recoil.vx = this.recoil.vz = 0;
  }

  update(dt: number, o: OwlView, around: Surroundings, fixedYaw?: number): void {
    const pose = this.brain.update(dt, o, around);
    const p = this.persona;
    const { state } = this.brain;
    this.time += dt;
    const t = this.time;
    const { last } = this;
    if (!last.started) {
      Object.assign(last, { x: o.x, y: o.y, vx: 0, vy: 0, started: true });
      this.yaw = fixedYaw ?? facing(o.a);
    }
    const inv = 1 / Math.max(dt, 0.004);
    let vx = (o.x - last.x) * inv;
    let vy = (o.y - last.y) * inv;
    // A jump of several tiles is a correction or a respawn, not a sprint.
    if (Math.hypot(vx, vy) > 40) vx = vy = 0;
    const ax = clamp((vx - last.vx) * inv, -90, 90);
    const ay = clamp((vy - last.vy) * inv, -90, 90);
    Object.assign(last, { x: o.x, y: o.y, vx: vx * 0.5 + last.vx * 0.5, vy: vy * 0.5 + last.vy * 0.5 });
    const speed = Math.hypot(vx, vy);

    /* Facing: the feet go where you go, the rest of you watches the cursor. */
    const busy = state === 'attacking' || state === 'throwing' || state === 'pressing';
    const goal = fixedYaw ?? (busy || (o.combat && pose.run < 0.15) ? facing(o.aim) : speed > 0.4 ? Math.atan2(vx, vy) : facing(o.a));
    this.yaw = wrap(this.yaw + wrap(goal - this.yaw) * (1 - Math.exp(-dt * (busy ? 26 : 13))));
    const twist = o.combat && !busy && fixedYaw === undefined ? clamp(wrap(facing(o.aim) - this.yaw), -1.15, 1.15) * Math.min(1, pose.run * 2) : 0;
    this.root.position.set(o.x, o.z, o.y);
    this.root.rotation.y = this.yaw;

    /* Stride follows distance, so feet never skate. */
    const before = this.step;
    this.step += (speed * dt * Math.PI * 2) / p.stride;
    this.footfall = pose.run > 0.3 && o.z < 0.05 && Math.floor(before / Math.PI) !== Math.floor(this.step / Math.PI);
    const [fs, fc] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const push = ax * fs + ay * fc;
    const side = ax * fc - ay * fs;
    this.rig.jolt(push * dt * 0.9, side * dt * 0.9);

    /* Little bits of business when nothing is trying to kill you. */
    const idle = state === 'idle' || state === 'holding' || state === 'recovering' || state === 'walking';
    if (!idle) this.act = '';
    else if (this.act) {
      this.actT += dt;
      if (this.actT > this.actFor) {
        this.act = '';
        this.actIn = p.every * (0.6 + Math.random() * 0.8);
      }
    } else if ((this.actIn -= dt) < 0 && pose.run < 0.2) {
      this.act = p.acts[Math.floor(Math.random() * p.acts.length)]!;
      this.actT = 0;
      this.actFor = 1.9 + Math.random() * 1.3;
    }
    const m: Motion = {
      t, dt, state, age: 0, mood: pose.mood ?? 'normal', run: pose.run, step: this.step, push, side, swing: pose.swing ?? 0, ouch: this.ouch, leading: around.leading,
      act: this.act, actT: this.actT, actK: this.act ? Math.min(1, this.actT * 4, (this.actFor - this.actT) * 4) : 0, calm: around.calm,
    };
    m.age = this.stateAge(state, dt);
    this.rig.loose += ((state === 'launched' ? 0.85 : state === 'stunned' ? 0.25 : 0) - this.rig.loose) * Math.min(1, dt * 10);
    p.pose(this.rig, m);
    this.rig.turn('spine', 0, twist * 0.35).turn('head', 0, twist * 0.45);
    if (state === 'dashing') this.rig.turn('hips', 0.42).pair('wing', 0.9, 0, 0.7);
    if (pose.sleepy || pose.asleep) this.rig.turn('head', 0.34 + 0.04 * Math.sin(t * 1.4));
    this.face(dt, m, pose, o, twist);
    this.rig.settle(dt, busy ? 24 : 15);
    this.arm(o, pose, busy);

    /* The whole body: squash, recoil, tumble. */
    const q = clamp(pose.squash ?? 0, -0.55, 1.25);
    const sy = q > 0 ? 1 / (1 + q * 0.95) : 1 - q * 0.42;
    const sx = 1 / Math.sqrt(sy);
    for (const [a, v] of [['x', 'vx'], ['z', 'vz']] as const) {
      this.recoil[v] += (-this.recoil[a] * 150 - this.recoil[v] * 11) * dt;
      this.recoil[a] = clamp(this.recoil[a] + this.recoil[v] * dt, -0.95, 0.95);
    }
    const flying = o.z > 0.12;
    if (flying) this.tumble += dt * (6 + Math.min(11, speed)) * (around.calm ? 0.25 : 1);
    else this.tumble = wrap(this.tumble) * Math.exp(-dt * 14);
    const mid = p.tall * 0.45;
    this.body.scale.set(sx, sy, sx);
    this.body.rotation.set(0, 0, 0);
    this.body.position.set(0, (pose.hop ?? 0) * 0.8, 0);
    if (Math.abs(this.tumble) > 0.01) {
      // Head over heels, away from whatever did this.
      const dir = speed > 0.5 ? wrap(Math.atan2(vx, vy) - this.yaw) : 0;
      this.body.rotation.set(this.tumble * Math.cos(dir), 0, -this.tumble * Math.sin(dir));
      this.body.position.y += mid - mid * Math.cos(this.tumble);
      this.body.position.z -= mid * Math.sin(this.tumble) * Math.cos(dir);
      this.body.position.x -= mid * Math.sin(this.tumble) * Math.sin(dir);
    }
    this.body.rotation.x += this.recoil.x * 0.7;
    this.body.rotation.z += this.recoil.z * 0.7;

    /* Skin. */
    this.flash = Math.max(0, this.flash - dt * 7.5);
    this.ouch = Math.max(0, this.ouch - dt * 1.9);
    this.crying = Math.max(0, this.crying - dt);
    const u = this.toy.toy;
    u.uFlashAmount.value = this.flash > 0.35 ? 0.75 : this.flash;
    u.uSoot.value = (pose.soot ?? 0) * 0.85;
    u.uFade.value = o.away ? 0.5 : o.safe && !o.stun && Math.sin(t * 24) > 0.1 ? 0.55 : 1;
    this.mixer?.update(dt);
  }

  private stateWas = '';
  private stateFor = 0;
  private clip: AnimationAction | null = null;
  private stateAge(state: string, dt: number): number {
    if (state !== this.stateWas) {
      this.stateWas = state;
      const next = this.mixer && this.model.animations.find((c) => c.name === state);
      this.clip?.fadeOut(0.15);
      this.clip = next ? this.mixer!.clipAction(next).reset().fadeIn(0.15).play() : null;
      this.stateFor = 0;
    } else this.stateFor += dt;
    return this.stateFor;
  }

  /** Eyes, lids, brows and beak. Most of the acting happens here. */
  face(dt: number, m: Motion, pose: { gaze?: { x: number; y: number }; wide?: number; pop?: number; beak?: number; sleepy?: boolean; asleep?: boolean }, o: OwlView | null, twist = 0): void {
    const { rig } = this;
    const base = this.persona.face;
    const f = FACES[m.mood];
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 1.4 + Math.random() * 3.6;
    let open = this.blink < 0 ? 0 : clamp(base.open + f.open * (f.open > 0 ? 1.4 : base.open + 0.25), 0, 1.25);
    let squint = f.squint;
    if (this.crying > 0) [open, squint] = [0.12, 0.8];
    if (pose.asleep) open = 0;
    else if (pose.sleepy) open = Math.min(open, 0.35);
    if (this.act === 'sigh') open = Math.min(open, 0.2);
    const wide = pose.wide ?? 0;
    // Pupils: from screen directions to the world, then into the head.
    const g = pose.gaze ?? { x: 0, y: 0 };
    const [wx, wz] = [(g.x + g.y * 1.4) * 0.7071, (-g.x + g.y * 1.4) * 0.7071];
    const len = Math.hypot(wx, wz);
    const look = o && len > 0.15 ? wrap(Math.atan2(wx, wz) - this.yaw - twist * 0.8) : 0;
    const gy = clamp(Math.abs(look) > 2.2 ? 0 : look, -0.5, 0.5) * Math.min(1, len);
    for (const pre of ['', 'low_']) {
      if (!rig.has(`${pre}eyeL`)) continue;
      const own = pre ? { open: Math.min(open, 0.72), brow: 0, tilt: 0.12 } : { open, brow: base.brow, tilt: base.tilt };
      rig.turn(`${pre}eyeL`, 0.02, gy).turn(`${pre}eyeR`, 0.02, gy);
      const lift = 0.42 - own.open * 1.5;
      rig.turn(`${pre}lidL`, lift, 0, 0).turn(`${pre}lidR`, lift, 0, 0);
      // Inner ends down is cross. Inner ends up is about to cry.
      rig.pair(`${pre}lid`, 0, 0, f.anger * 0.55 + own.tilt * 0.6);
      rig.pair(`${pre}bag`, 0.95 - squint * 0.85, 0, 0);
      const b = (own.brow + f.brow + (this.crying > 0 ? 0.03 : 0)) * (base.lift ?? 1);
      rig.shift(`${pre}browL`, 0, b, 0).shift(`${pre}browR`, 0, b, 0);
      rig.pair(`${pre}brow`, 0, 0, (this.crying > 0 ? -0.6 : 0) + f.anger * 0.75 + own.tilt * 0.4);
      const big = 1 + wide * 0.24 + (pose.pop ?? 0) * 0.3;
      for (const s of ['L', 'R']) {
        for (const q of ['eye', 'lid', 'bag']) rig.size(`${pre}${q}${s}`, big);
        rig.shift(`${pre}eye${s}`, 0, 0, (pose.pop ?? 0) * 0.16);
      }
    }
    rig.turn('jaw', Math.max(pose.beak ?? 0, f.jaw) * 0.6).turn('low_jaw', f.jaw * 0.4);
  }

  /** Put the weapon where the swing says, then make the wing reach for it. */
  private readonly v = new Vector3();
  private readonly w = new Vector3();
  private readonly q = new Quaternion();
  private readonly q2 = new Quaternion();
  private arm(o: OwlView, pose: { swing?: number; weapon?: WeaponId | null }, busy: boolean): void {
    const id = pose.weapon ?? null;
    if ((this.weapon?.id ?? null) !== id) {
      if (this.weapon) this.hand.remove(this.weapon.mesh);
      this.weapon = null;
      const geo = id && id !== 'wing' ? this.lib.props.get(id) : undefined;
      if (geo) {
        const mesh = new Mesh(geo, this.propToy);
        mesh.castShadow = true;
        this.hand.add(mesh);
        this.weapon = { id: id!, mesh };
      }
    }
    const { grip } = this.persona;
    const aim = wrap(facing(o.aim) - this.yaw);
    const swing = pose.swing ?? -0.35;
    const live = busy && Math.abs(swing) > 0.4;
    const yaw = busy ? aim + swing : clamp(aim, -0.7, 0.7) - 1.3;
    this.hand.visible = !!this.weapon;
    if (!this.weapon && !(busy && !id)) return;
    const r = grip.r * (live ? 1.05 : 0.9);
    this.hand.position.set(Math.sin(yaw) * r, grip.y + (live ? 0.06 : 0) + this.body.position.y, Math.cos(yaw) * r);
    if (this.weapon) {
      const { mesh, id: w } = this.weapon;
      const k = (o.giant ? 1.65 : 1) * grip.size;
      mesh.scale.setScalar(mesh.scale.x + (k - mesh.scale.x) * 0.3);
      this.hand.rotation.set(0, yaw, 0);
      if (w === 'duck' || w === 'button') {
        mesh.rotation.set(0, 0, 0);
        mesh.position.set(0, -0.12, 0.1);
      } else {
        // Up beside the shoulder at rest, flat through the target.
        const tilt = live ? 1.42 : 0.24;
        mesh.rotation.x += (tilt - mesh.rotation.x) * 0.4;
        mesh.rotation.y = w === 'pan' && live ? Math.PI / 2 : 0;
        mesh.position.set(0, 0, 0);
      }
    }
    // Reach. The wing points from its own shoulder at the grip.
    this.model.updateMatrixWorld(true);
    this.reach('R');
    if (this.weapon?.id === 'bat' && live) this.reach('L');
  }
  private reach(side: 'L' | 'R'): void {
    const b = this.rig.get(`wing${side}`);
    if (!b?.parent) return;
    this.hand.getWorldPosition(this.v);
    b.getWorldPosition(this.w);
    this.v.sub(this.w);
    b.parent.getWorldQuaternion(this.q).invert();
    this.v.applyQuaternion(this.q).normalize();
    this.q2.setFromUnitVectors(DOWN, this.v);
    b.quaternion.slerp(this.q2, this.bird === 'mochi' ? 0.75 : 0.92);
    const e = this.rig.get(`wing${side}2`);
    if (e) e.rotation.set(-0.12, 0, 0);
  }

  /** Let go of one bone, so it can be moved around on its own. */
  detach(name: string, to: Object3D = this.root): Object3D | null {
    const b = this.rig.get(name);
    if (b) to.attach(b);
    this.rig.drop(name);
    return b ?? null;
  }
  disarm(): void {
    this.hand.visible = false;
  }
  dispose(): void {
    this.toy.dispose();
    for (const m of [this.ghost, this.edge]) (m?.material as MeshBasicMaterial | undefined)?.dispose();
    this.skin.skeleton.dispose();
    this.root.removeFromParent();
  }
}
export const tintOf = (look: Look): Color => new Color(colorHex(look.color));
