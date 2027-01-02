import { AdditiveBlending, type AnimationAction, AnimationMixer, BackSide, BufferGeometry, Color, CylinderGeometry, DoubleSide, Euler, Float32BufferAttribute, EqualStencilFunc, GreaterDepth, Group, KeepStencilOp, Matrix4, AlwaysStencilFunc, Mesh, NotEqualStencilFunc, MeshBasicMaterial, type Object3D, Quaternion, ReplaceStencilOp, SkinnedMesh, Vector3 } from 'three';
import { type BirdId, colorHex, type Look } from '../../shared/looks.ts';
import { aimed, weapon, type WeaponId } from '../../shared/sim/chaos/weapons.ts';
import { LONG } from './street.ts';
import { lifted, type OwlView } from '../net/game.ts';
import { belly, HOPS, PANIC_FOR } from './hops.ts';
import { Animator, type Surroundings } from '../render/animator.ts';
import type { Mood } from '../render/owl.ts';
import { dropShadow, lean, throwShadow } from './lean.ts';
import { FEEL } from './feel.ts';
import { type Library, skinOf } from './library.ts';
import { type Motion, type Persona, PERSONAS } from './personas.ts';
import { HANGS, hold, slice } from './hangs.ts';
import { SwagBag } from './swag.ts';
import { Limp } from './limp.ts';
import { type Arm, reachFor, rested } from './arms.ts';
import { Handling, type Doing } from './handling.ts';
import { HOLDS } from './holds.ts';
import { Spring } from './spring.ts';
import { Built } from './parts.ts';
import { Rig } from './rig.ts';
import { seg } from './ease.ts';
import { type Body, type CueKind, type Moment, stillBody, type Strike, STUNTS, type Stunt } from './stunts.ts';
import { crowd, type Cutaway, type ToyMaterial, toyMaterial } from './toy.ts';

/** Simulation heading (0 along +x) to a turn about the vertical axis. */
export const facing = (a: number): number => Math.PI / 2 - a;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a = -1, b = 1) => Math.max(a, Math.min(b, v));
const UP = new Vector3(0, 1, 0);
const FORWARD = new Vector3(0, 0, 1);
const TAU = Math.PI * 2;

/** A strip of air behind a swing. `u` runs from where it started to where it is now. */
const ribbon = (() => {
  const g = new BufferGeometry();
  const [pos, idx]: [number[], number[]] = [[], []];
  for (let i = 0; i <= 36; i++) for (const e of [0, 1]) pos.push(i / 36, e, 0);
  for (let i = 0; i < 36; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
})();
/** How far in front of the grip the end of it is. */
const REACH: Record<string, number> = { sniper: 1.24, lance: 0.94, magnum: 0.74, aurum: 0.76, graviton: 0.6, piston: 0.42 };
/** What a bow is strung with, if it is this one: moonlight. */
const cord = new CylinderGeometry(0.009, 0.009, 1, 5);
const moonlight = new MeshBasicMaterial({ color: '#e4f3ff' });
const trailMaterial = (color: string) => {
  const m = new MeshBasicMaterial({ color: new Color(color).lerp(new Color('#ffffff'), 0.62), transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false });
  const u = { uFrom: { value: 0 }, uTo: { value: 0 }, uIn: { value: 0.4 }, uOut: { value: 1 }, uTilt: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uFrom, uTo, uIn, uOut, uTilt;\nvarying vec2 vSweep;').replace('#include <begin_vertex>', `float a = mix(uFrom, uTo, position.x);
float r = mix(mix(uOut * 0.86, uIn, position.x), uOut, position.y);
vec3 transformed = vec3(sin(a) * r, uTilt * r * sin((a - uTo) * 0.6), cos(a) * r);
vSweep = position.xy;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSweep;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= vSweep.x * vSweep.x * smoothstep(0.0, 0.5, vSweep.y);');
  };
  m.customProgramCacheKey = () => 'trail';
  return { m, u };
};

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

/** Stencil bits: 1 is any owl's body, 2 is everywhere you are, seen or not. */
const YOURS = 2;
const claim = <T extends ToyMaterial | MeshBasicMaterial>(m: T): T => Object.assign(m, { stencilWrite: true, stencilFunc: AlwaysStencilFunc, stencilRef: YOURS, stencilWriteMask: YOURS, stencilZFail: ReplaceStencilOp, stencilZPass: ReplaceStencilOp });
/** Only where scenery hides you, and only for you. */
const ghostMaterial = (color: string) =>
  new MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthFunc: GreaterDepth, depthWrite: false, stencilWrite: true, stencilFunc: EqualStencilFunc, stencilRef: 0, stencilFuncMask: 1, stencilFail: KeepStencilOp, stencilZFail: KeepStencilOp, stencilZPass: KeepStencilOp, fog: false });

/**
 * One owl on the street. The 2D `Animator` still decides what it is doing and
 * how it feels, and keeps the springs; this gives that a skeleton, a face and
 * a way of walking that belongs to one character and nobody else.
 */
export class Actor {
  /** Position and heading. */
  readonly root = new Group();
  /** Stretch along the way it is going: scaled in one group, turned back in the next. */
  private readonly smear = new Group();
  private readonly counter = new Group();
  /** Squash, tumble and stunts happen here, about the middle of the body. */
  readonly body = new Group();
  readonly model: Group;
  readonly rig: Rig;
  readonly skin: SkinnedMesh;
  private readonly full: BufferGeometry;
  readonly toy: ToyMaterial;
  readonly persona: Persona;
  readonly brain: Animator;
  private readonly hat: Mesh | null = null;
  private readonly hand = new Group();
  private weapon: { id: WeaponId; mesh: Object3D; up: boolean } | null = null;
  readonly handling: Handling;
  private readonly arms: { L: Arm; R: Arm } | null;
  private ghost: SkinnedMesh | null = null;
  private readonly mixer: AnimationMixer | null = null;
  readonly limp: Limp;
  private readonly trail: ReturnType<typeof trailMaterial>;
  private readonly sweep: Mesh;

  private yaw = 0;
  private step = 0;
  private last = { x: 0, y: 0, z: 0, vx: 0, vy: 0, started: false };
  private readonly recoil = { x: 0, z: 0, vx: 0, vz: 0 };
  private flash = 0;
  private ouch = 0;
  private act = '';
  private actT = 0;
  private actFor = 0;
  private actIn = 1;
  private tumble = 0;
  /** The big moment being performed, if any. */
  private stunt: { s: Stunt; t: number; power: number; side: number; going: number; done: Set<string> } | null = null;
  private b: Body = stillBody();
  private eased: Body = stillBody();
  private air = { t: 0, peak: 0, side: 1, going: 0, done: new Set<string>() };
  /** Everything stops on contact, on this screen only. */
  private freeze = 0;
  /** Where it was when it was hit. Drawn there for a few frames, then catches up. */
  private lag: { t: number; len: number; x: number; y: number; z: number; k: number } | null = null;
  private readonly jab = { x: 0, v: 0, hold: 0 };
  private readonly along = new Vector3(0, 0, 1);
  private lean = { x: 0, z: 0 };
  private scramble = 0;
  private tick = 0;
  private acting: { mood: Mood; wide: number; jaw: number } | null = null;
  /** Bangs, stars and paperwork for the stage to put on screen. Emptied by whoever reads it. */
  readonly cues: Array<{ k: CueKind; n: number }> = [];
  private blink = 1.5;
  private time: number;
  /** Tears, feathers and dust are the stage's business; this says when. */
  crying = 0;
  /** Seconds of stars still to see. */
  dazed = 0;
  footfall = false;
  /** Standing in its own place outside The Roost, with nothing else to do. */
  home = false;
  private settled = 0;
  private hangK = 0;
  private snack: Mesh | null = null;
  private readonly bag: SwagBag;

  constructor(
    private readonly lib: Library,
    readonly look: Look,
    seed: number,
    private propToy: ToyMaterial,
  ) {
    this.persona = PERSONAS[look.bird];
    this.brain = new Animator(seed);
    this.time = seed * 7.3;
    this.model = lib.owl(look.bird);
    this.skin = skinOf(this.model);
    this.toy = toyMaterial({ accent: colorHex(look.color), rim: 0.62, cutaway: this.gives, airy: true });
    if (this.persona.tone) this.toy.color.set(this.persona.tone);
    if (this.persona.lit) {
      this.toy.color.multiplyScalar(this.persona.lit[0]);
      this.toy.toy.uRim.value = this.persona.lit[1];
    }
    this.toy.stencilWrite = true;
    this.toy.stencilRef = 1;
    this.toy.stencilFunc = AlwaysStencilFunc;
    this.toy.stencilZPass = ReplaceStencilOp;
    this.skin.material = this.toy;
    this.skin.castShadow = this.skin.receiveShadow = true;
    // Nobody checks a shadow for feathers.
    this.full = this.skin.geometry;
    throwShadow(this.skin, lean(this.full, 0.075));
    // The bind-pose bounds are wrong once it moves; eight owls are never worth culling.
    this.skin.frustumCulled = false;
    this.rig = new Rig(this.model, this.persona.dangles);
    this.limp = new Limp(this.rig);
    this.handling = new Handling(this.rig, this.skin, this.model, this.root, this.persona.thick, seed);
    this.arms = this.handling.arms;
    for (const n of ['wingL', 'wingR', 'wingL2', 'wingR2', 'legL', 'legR', 'shinL', 'shinR', 'footL', 'footR']) this.rig.weighted.add(n);
    this.body.add(this.model);
    this.counter.add(this.body);
    this.smear.add(this.counter);
    this.root.add(this.smear);
    this.root.add(this.hand);
    this.trail = trailMaterial(colorHex(look.color));
    this.sweep = new Mesh(ribbon, this.trail.m);
    this.sweep.frustumCulled = false;
    this.sweep.visible = false;
    this.sweep.renderOrder = 4;
    this.root.add(this.sweep);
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
    this.bag = new SwagBag(lib.props.get('swag')!, propToy, this.persona);
    this.body.add(this.bag.hold);
    if (look.bird === 'tony') {
      hold(this.rig.get('wingR2')!, (this.snack = slice()));
      this.snack.visible = false;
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
  /** Settled in, so the way it faces is its own business. */
  get hanging(): boolean {
    return this.home && this.settled > 0.35;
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

  /**
   * A bright edge that nobody else has, drawn over everything: other owls,
   * smoke, whatever you are standing behind. First everything of yours claims
   * its pixels, seen or not; then a slightly larger you is drawn round them.
   * The same width on screen at any distance. `wide` is in tiles.
   */
  outline(on: boolean, wide = 0.025): void {
    this.edgeWide.value = wide;
    if (on && !this.edge) {
      // Before the first frame, while the shader has yet to be told.
      this.gives.uHoleRadius = { value: 0 };
      const m = new MeshBasicMaterial({ color: new Color(colorHex(this.look.color)).lerp(new Color('#ffffff'), 0.82).multiplyScalar(1.3), side: BackSide, fog: false, transparent: true, depthTest: false, depthWrite: false, stencilWrite: true, stencilFunc: NotEqualStencilFunc, stencilRef: YOURS, stencilFuncMask: YOURS, stencilWriteMask: 0 });
      m.onBeforeCompile = (s) => {
        s.uniforms.uWide = this.edgeWide;
        s.vertexShader = `uniform float uWide;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(objectNormal) * uWide;')}`;
      };
      m.customProgramCacheKey = () => 'edge';
      const shape = lean(this.full, 0.034, true);
      this.edge = new SkinnedMesh(shape, m);
      this.claimed = new SkinnedMesh(shape, claim(new MeshBasicMaterial({ colorWrite: false, transparent: true, depthTest: false, depthWrite: false })));
      for (const [i, e] of [this.claimed, this.edge].entries()) {
        e.bind(this.skin.skeleton, this.skin.bindMatrix);
        e.frustumCulled = false;
        e.renderOrder = 10 + i;
        this.skin.parent!.add(e);
      }
      // Hats, bags and frying pans are part of you, and the line goes round them.
      const shared = this.propToy;
      this.propToy = this.kit = claim(toyMaterial({ rim: shared.toy.uRim.value }));
      this.root.traverse((o) => {
        if (o instanceof Mesh && o.material === shared) o.material = this.kit;
      });
    }
    if (this.edge) this.edge.visible = this.claimed!.visible = on && this.here > 0.6;
  }
  /** You never make room for yourself. */
  private readonly gives: Cutaway = { ...crowd };
  private claimed: SkinnedMesh | null = null;
  /** The same material as everybody's hats, for somebody whose hat has to be found in a crowd. */
  private kit: ToyMaterial | null = null;
  private edge: SkinnedMesh | null = null;
  private readonly edgeWide = { value: 0.025 };

  /** Where they were hit: over it, round it, and the wing on that side of it. Straight into the bones, on springs. */
  private readonly ow = { bend: new Spring(4.2, 0.42), tilt: new Spring(4.2, 0.42), twist: new Spring(3.6, 0.4), head: new Spring(5.4, 0.34), nod: new Spring(5.4, 0.34), wingL: new Spring(3.4, 0.38), wingR: new Spring(3.4, 0.38), knee: new Spring(4, 0.55) };
  /** `up` is how high on them it was: 0 is the feet, 1 is the hat. */
  private hurtAt(rel: number, k: number, up: number, side: number): void {
    const [go, left] = [Math.cos(rel), Math.sin(rel)];
    const { ow } = this;
    this.sore = 2.5;
    // The middle goes with it, and the head finds out afterwards.
    ow.bend.kick(go * 0.34 * k * (1.3 - up));
    ow.tilt.kick(-left * 0.3 * k);
    ow.twist.kick(side * (0.42 + 0.3 * Math.abs(left)) * k);
    ow.head.kick((up > 0.75 ? 0.62 : -0.44) * go * k);
    ow.nod.kick(-left * 0.4 * k);
    // It is one wing or the other that was in the way.
    (side > 0 ? ow.wingR : ow.wingL).kick(0.95 * k);
    ow.knee.kick(0.3 * k * (1.2 - up));
  }
  /** Seconds until all of that has stopped moving. */
  private sore = 0;
  private flinch(dt: number, posed: boolean): void {
    if (this.sore <= 0) return;
    this.sore -= dt;
    const { ow, rig } = this;
    const v = Object.fromEntries(Object.entries(ow).map(([n, s]) => [n, s.step(dt)])) as Record<keyof typeof ow, number>;
    if (!posed) return;
    const add = (name: string, x: number, y: number, z: number) => {
      const b = rig.get(name);
      if (b) b.rotation.set(b.rotation.x + x, b.rotation.y + y, b.rotation.z + z);
    };
    add('spine', v.bend, v.twist * 0.6, v.tilt);
    if (rig.has('chest')) add('chest', v.bend * 0.4, v.twist * 0.4, 0);
    add('head', v.head, -v.twist * 0.5, v.nod);
    if (!this.weapon || !this.held) {
      add('wingL', -v.wingL * 0.5, 0, Math.abs(v.wingL));
      add('wingR', -v.wingR * 0.5, 0, -Math.abs(v.wingR));
    }
    add(ow.twist.x > 0 ? 'legR' : 'legL', -Math.abs(v.knee) * 0.7, 0, 0);
    add(ow.twist.x > 0 ? 'shinR' : 'shinL', Math.abs(v.knee) * 1.3, 0, 0);
  }

  onHit(amount: number, force: number, kind: string, a: number, heavy = false): void {
    this.brain.onHit(amount, force, kind);
    this.flash = 1;
    this.ouch = 1;
    this.toy.toy.uFlash.value.set(kind === 'burn' || kind === 'blast' ? '#ffd9a0' : kind === 'shock' ? '#bfe6ff' : '#ffffff');
    const rel = facing(a) - this.yaw;
    const k = Math.min(9, 2 + force * 0.55);
    this.recoil.vx += Math.cos(rel) * k;
    this.recoil.vz -= Math.sin(rel) * k;
    this.rig.jolt(Math.cos(rel) * force * 1.5, Math.sin(rel) * force * 1.5);
    // Never the same place twice.
    if (amount > 2) this.hurtAt(rel, Math.min(1.25, 0.2 + amount / 90) * (heavy ? 1.15 : 0.8), 0.35 + 0.65 * Math.random(), Math.random() < 0.5 ? -1 : 1);
    // Squashed flat against whatever hit it, then flung out long.
    const hard = Math.min(1.3, amount / 42 + force / 26);
    this.jab.x = -0.62 * Math.min(1, hard);
    this.jab.v = 0;
    this.jab.hold = 0.16;
    this.along.set(Math.sin(rel), 0.12, Math.cos(rel)).normalize();
    if (amount >= 12) {
      const len = Math.min(0.13, 0.035 + hard * 0.085);
      this.freeze = len;
      this.lag = { t: 0, len, x: this.last.x, y: this.last.y, z: this.last.z, k: hard };
    }
    if (amount >= 14 || force > 7) this.perform('reel', hard, rel);
    if (this.bird === 'mochi' && amount < 34) this.crying = 1.7;
    this.act = '';
  }
  /** That did not get as far as them. */
  shrug(): void {
    this.flash = Math.min(this.flash, 0.22);
    this.freeze = 0;
  }
  /** Start a big moment. `going` is the way it is thrown, seen from its own front. */
  perform(id: 'slip' | 'land' | 'reel', power: number, going: number): void {
    this.stunt = { s: STUNTS[this.bird][id], t: 0, power, side: Math.sin(going) >= 0 ? 1 : -1, going, done: new Set() };
    this.eased = stillBody();
  }
  /** Your swing landed on somebody. Both of you feel it. */
  onConnect(force: number): void {
    this.brain.onConnect(force);
    this.pause(Math.min(0.09, 0.02 + force * 0.004));
    this.handling.connect(Math.min(2, force / 12));
  }
  /** Their half of the moment of contact. They stop. They do not flash: nothing happened to them. */
  pause(seconds: number): void {
    this.stopped = Math.max(this.stopped, seconds);
  }
  private stopped = 0;
  /** Set for everybody at once, for somebody who would rather nothing flickered. */
  static gentle = false;
  /** Is somebody looking at the heat of things, and not at things? 0 to 1. */
  static warm = 0;
  /** Something big went off nearby. Clothes notice. */
  gust(x: number, y: number, k: number): void {
    const rel = facing(Math.atan2(this.last.y - y, this.last.x - x)) - this.yaw;
    this.rig.jolt(Math.cos(rel) * k * 12, Math.sin(rel) * k * 12);
    this.recoil.vx += Math.cos(rel) * k * 7;
    this.recoil.vz -= Math.sin(rel) * k * 7;
  }
  private moment(dt: number, t: number, o: { power: number; side: number; going: number; done: Set<string> }, calm: boolean): Moment {
    return {
      t, dt, r: this.rig, b: this.b, power: o.power, side: o.side, going: o.going, calm,
      face: (mood, wide = 0, jaw = 0) => (this.acting = { mood, wide, jaw }),
      cue: (k, n = 1) => void this.cues.push({ k, n }),
      once: (name, fn) => {
        if (o.done.has(name)) return;
        o.done.add(name);
        fn();
      },
    };
  }

  reset(): void {
    this.last.started = false;
    this.stunt = this.lag = null;
    this.freeze = this.jab.x = this.jab.v = this.air.t = this.air.peak = 0;
    this.eased = stillBody();
    this.limp.reset();
    this.flash = this.ouch = this.crying = this.tumble = 0;
    this.recoil.x = this.recoil.z = this.recoil.vx = this.recoil.vz = 0;
  }

  update(frame: number, o: OwlView, around: Surroundings, fixedYaw?: number): void {
    // Contact: this owl, and only this owl, holds its breath. The world does not.
    this.freeze = Math.max(0, this.freeze - frame);
    this.stopped = Math.max(0, this.stopped - frame);
    const dt = (this.freeze > 0 || this.stopped > 0) && !around.calm ? frame * 0.05 : frame;
    this.dt = frame;
    const pose = this.brain.update(frame, o, around);
    // Wings full. Whatever else it was holding can wait.
    const laden = (o.carry ?? -1) >= 0;
    if (laden) pose.weapon = null;
    const p = this.persona;
    const rep = STUNTS[this.bird];
    const { state } = this.brain;
    this.time += dt;
    const t = this.time;
    const { last } = this;
    if (!last.started) {
      Object.assign(last, { x: o.x, y: o.y, z: o.z, vx: 0, vy: 0, started: true });
      this.yaw = fixedYaw ?? facing(o.a);
    }
    const inv = 1 / Math.max(frame, 0.004);
    let vx = (o.x - last.x) * inv;
    let vy = (o.y - last.y) * inv;
    // A jump of several tiles is a correction or a respawn, not a sprint.
    if (Math.hypot(vx, vy) > 40) vx = vy = 0;
    const vz = clamp((o.z - last.z) * inv, -30, 30);
    const ax = clamp((vx - last.vx) * inv, -90, 90);
    const ay = clamp((vy - last.vy) * inv, -90, 90);
    const was = Math.hypot(last.vx, last.vy);
    Object.assign(last, { x: o.x, y: o.y, z: o.z, vx: vx * 0.5 + last.vx * 0.5, vy: vy * 0.5 + last.vy * 0.5 });
    /** In something, or on it. The legs have the evening off. */
    const riding = (o.aboard ?? -1) >= 0;
    const speed = riding ? 0 : Math.hypot(vx, vy);
    /** Off whatever is underneath, which may be a roof. */
    const up = lifted(o);
    /** Up there on purpose, and able to do something about it. */
    // A flap is a thing that happens once: from the moment it is spent, for as long as this one makes of it.
    this.panic = o.flapped && up > 0.12 ? (this.flapped ? Math.max(0, this.panic - dt) : PANIC_FOR(this.bird)) : 0;
    if (this.panic > 0 && !this.flapped) this.cues.push({ k: 'flap', n: 1 });
    this.flapped = !!o.flapped;
    const willing = up > 0.12 && !o.stun && !o.floating && (!!o.hopping || !!o.gliding || !!o.flopping || this.panic > 0);

    /* Facing: the feet go where you go, the rest of you watches the cursor. */
    const busy = state === 'attacking' || state === 'throwing' || state === 'pressing';
    // Somebody with something to point points all of themselves.
    const level = o.combat && !o.taunting && aimed(o.weapon) && !laden;
    const goal = fixedYaw ?? (riding && o.seated ? facing(o.a) : busy || level || (o.combat && pose.run < 0.15) ? facing(o.aim) : speed > 0.4 ? Math.atan2(vx, vy) : facing(o.a));
    const was0 = this.yaw;
    // Nobody steers while they are upside down.
    if (riding && o.seated) this.yaw = goal;
    else if (!this.stunt && (up < 0.12 || willing)) this.yaw = wrap(this.yaw + wrap(goal - this.yaw) * (1 - Math.exp(-dt * (busy ? 26 : 13))));
    const twist = o.combat && !busy && fixedYaw === undefined ? clamp(wrap(facing(o.aim) - this.yaw), -1.15, 1.15) * Math.min(1, pose.run * 2) : 0;
    this.root.position.set(o.x, o.z, o.y);
    this.root.rotation.y = this.yaw;
    this.late(frame, o, around.calm);

    const turned = was0;

    /* Stride follows distance, so feet never skate. Except on the way out of a standing start. */
    const before = this.step;
    this.step += (speed * dt * TAU) / p.stride;
    if (was < 1 && speed > 1.6 && up < 0.05) {
      this.scramble = 0.26;
      this.cues.push({ k: 'skid', n: 0.8 });
    }
    this.scramble = Math.max(0, this.scramble - dt);
    this.step += dt * 34 * (this.scramble / 0.26);
    this.footfall = pose.run > 0.3 && up < 0.05 && Math.floor(before / Math.PI) !== Math.floor(this.step / Math.PI);
    const [fs, fc] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const push = ax * fs + ay * fc;
    const side = ax * fc - ay * fs;
    this.rig.jolt(push * dt * 1.1, side * dt * 1.1);

    /* Little bits of business when nothing is trying to kill you. */
    this.settled = this.home && speed < 0.25 && up < 0.05 && !this.stunt && !o.taunting && !around.won && (state === 'idle' || state === 'holding' || state === 'recovering' || state === 'walking') ? this.settled + dt : 0;
    this.hangK += ((this.settled > 0.35 ? 1 : 0) - this.hangK) * (1 - Math.exp(-dt * (this.settled > 0.35 ? 5 : 16)));
    const idle = this.hangK < 0.3 && (state === 'idle' || state === 'holding' || state === 'recovering' || state === 'walking');
    if (!idle || this.stunt) this.act = '';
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
    const run = Math.min(1, pose.run + this.scramble * 3);
    const known = this.held;
    const m: Motion = {
      t, dt, state: known && state === 'attacking' ? 'holding' : state, age: 0, mood: this.handling.swinging ? 'angry' : (pose.mood ?? 'normal'), run, step: this.step, push, side, swing: known ? 0 : (pose.swing ?? 0), ouch: this.ouch, leading: around.leading,
      act: this.act, actT: this.actT, actK: this.act ? Math.min(1, this.actT * 4, (this.actFor - this.actT) * 4) : 0, calm: around.calm,
    };
    m.age = this.stateAge(state, dt);
    p.pose(this.rig, m);
    if (this.hangK > 0.01) HANGS[this.bird](this.rig, this.settled, this.hangK, around.calm);
    if (this.snack) this.snack.visible = this.hangK > 0.5;
    if (laden) this.rig.pair('wing', -2.55, 0, 0.28).turn('head', -0.1);
    if (riding && !this.stunt) {
      // Holding on at the back, or holding on to nothing at the front.
      const fast = Math.min(1, Math.hypot(vx, vy) / 9);
      const flail = around.calm ? 0 : Math.sin(t * 17) * 0.22 * fast;
      if (!busy) this.rig.pair('wing', -1.1 - 1.15 * fast, 0, 0.42 + flail);
      this.rig.turn('spine', -0.14 * fast).turn('head', 0.1 * fast);
    }
    if (o.fizzing) this.rig.pair('wing', -1.5, 0, -0.2).turn('spine', 0.35);
    this.rig.turn('spine', 0, twist * 0.35).turn('head', 0, twist * 0.45);

    /* The big stuff. */
    const b = (this.b = stillBody());
    this.acting = null;
    const flying = !o.taunting && up > 0.12 && !willing;
    const strike = busy && !known ? this.brain.strike() : null;
    if (willing) {
      const { hop } = this;
      const how = o.flopping ? 'flop' : this.panic > 0 ? 'panic' : o.gliding ? 'glide' : 'jump';
      if (hop.how !== how) Object.assign(hop, { how, t: 0, side: Math.random() < 0.5 ? 1 : -1, done: new Set() });
      hop.t += dt;
      hop.peak = Math.max(hop.peak, up);
      this.stunt = null;
      // Sent up there, and since then taken charge: the tumbling stops here.
      this.air.t = this.air.peak = 0;
      const now = this.moment(dt, hop.t, { power: 1, going: 0, ...hop }, around.calm);
      if (how === 'flop') belly(now);
      else if (!busy) HOPS[this.bird][how](now, clamp(vz / 6, -1, 1));
    } else if (this.hop.how) {
      // Down again. From a kerb it is a step, from a roof it is a landing.
      if (up < 0.12 && !around.calm) {
        if (this.hop.how === 'flop' || this.hop.peak > 2.1) this.perform('land', Math.min(1.3, 0.35 + this.hop.peak * 0.2), 0);
        else this.cues.push({ k: 'thump', n: 0.28 });
      }
      Object.assign(this.hop, { how: '', t: 0, peak: 0 });
    }
    if (flying) {
      if (this.air.t === 0) Object.assign(this.air, { side: Math.random() < 0.5 ? 1 : -1, done: new Set() });
      this.air.t += dt;
      this.air.peak = Math.max(this.air.peak, up);
      if (speed > 1) this.air.going = wrap(Math.atan2(vx, vy) - this.yaw);
      // A wallop finishes in the air. It does not start again there.
      if (this.stunt && this.stunt.t > 0.18) this.stunt = null;
      rep.fly(this.moment(dt, this.air.t, { power: this.air.peak, ...this.air }, around.calm));
    } else if (this.air.t > 0) {
      const { t: aloft, peak, going } = this.air;
      if (aloft > 0.12 && peak > 0.35 && !around.calm) this.perform('land', Math.min(1.35, Math.sqrt(peak) * 0.72), going);
      this.air.t = this.air.peak = 0;
    }
    if (this.stunt) {
      const q = this.stunt;
      q.t += dt;
      // Back in control means back in control.
      const free = !o.stun && !flying && q.t > 0.16 && (speed > 1.2 || busy || o.dash);
      if (free || q.t > q.s.length) this.stunt = null;
      else q.s.play(this.moment(dt, q.t, q, around.calm));
    } else if (strike && !o.flopping) {
      rep.strike(this.moment(dt, 0, { power: 1, side: 1, going: 0, done: new Set() }, around.calm), strike);
      this.followThrough(b, strike);
    } else if (willing) {
      // Already seen to.
    } else if (state === 'throwing') {
      b.pitch = 0.55 * Math.sin(Math.min(1, m.age * 7) * Math.PI);
      b.ahead = 0.18;
      b.tall = 1.08;
    } else if (state === 'doomed') {
      // It has done the maths. Long, thin, and off the ground.
      const k = Math.min(1, m.age * 14);
      b.tall = 1 + 0.36 * k + 0.03 * Math.sin(t * 90);
      b.wide = 1 - 0.16 * k;
      b.lift = 0.14 * k;
      this.acting = { mood: 'scared', wide: 2.2 * k, jaw: 0.4 };
    } else if (state === 'panicking') {
      b.lift = 0.1 * Math.abs(Math.sin(t * 19));
      b.roll = 0.14 * Math.sin(t * 19);
    } else rep.gait?.(this.moment(dt, t, { power: 1, side: 1, going: 0, done: new Set() }, around.calm), { run, step: this.step, state, age: m.age });
    if (around.calm) Object.assign(b, { spin: 0, roll: b.roll * 0.3, lift: b.lift * 0.3, limp: b.limp * 0.4 });
    if (state === 'dashing') this.rig.turn('hips', 0.5).pair('wing', 1.1, 0, 0.9);
    if (pose.sleepy || pose.asleep) this.rig.turn('head', 0.34 + 0.04 * Math.sin(t * 1.4));
    const seen = this.acting as { mood: Mood; wide: number; jaw: number } | null;
    if (seen) m.mood = seen.mood;
    this.face(dt, m, seen ? { ...pose, wide: seen.wide, beak: seen.jaw } : pose, o, twist);
    const staged = !!this.stunt || flying || !!strike || willing;
    const loose = o.stun || flying || !!this.stunt || !!o.floating;
    const doing = this.doing(o, pose, run, wrap(this.yaw - turned) / Math.max(dt, 0.004), loose, around.calm);
    this.handling.pose(dt, doing);
    this.limp.held = this.held && !loose;
    // A character from a slower age moves the same and is only redrawn less often.
    this.tick += dt;
    const posed = !p.frames || this.tick >= 1 / p.frames;
    if (posed) {
      this.rig.settle(p.frames ? 1 : dt, staged ? 42 : busy ? 24 : 15);
      this.tick = 0;
      rested(this.arms);
    } else this.rig.forget();
    this.handling.jolt(dt, posed);
    this.flinch(dt, posed);

    /* The whole body. A stunt sets it outright; afterwards it eases home. */
    const e = this.eased;
    const k = staged ? 1 : 1 - Math.exp(-dt * 17);
    e.pitch = staged ? b.pitch : wrap(e.pitch);
    e.spin = staged ? b.spin : wrap(e.spin);
    for (const n of Object.keys(e) as Array<keyof Body>) e[n] += (b[n] - e[n]) * k;
    const q = clamp(pose.squash ?? 0, -0.6, 1.3) * (this.stunt ? 0.35 : 1);
    const sy = (q > 0 ? 1 / (1 + q * 1.25) : 1 - q * 0.6) * e.tall;
    const sx = (1 / Math.sqrt(q > 0 ? 1 / (1 + q * 1.25) : 1 - q * 0.6)) * e.wide;
    for (const [a, v] of [['x', 'vx'], ['z', 'vz']] as const) {
      this.recoil[v] += (-this.recoil[a] * 150 - this.recoil[v] * 9) * dt;
      this.recoil[a] = clamp(this.recoil[a] + this.recoil[v] * dt, -1.25, 1.25);
    }
    // Leaning into the start and sitting back on the brakes.
    const grounded = up < 0.05 && !this.stunt ? 1 : 0;
    this.lean.x += (clamp(push * 0.013, -0.5, 0.42) * p.sway * grounded - this.lean.x) * Math.min(1, dt * 10);
    this.lean.z += (clamp(-side * 0.012, -0.4, 0.4) * p.sway * grounded - this.lean.z) * Math.min(1, dt * 10);
    if (push < -32 && was > 3.4 && grounded) this.cues.push({ k: 'skid', n: 0.5 });
    if (flying) this.tumble += dt * (6 + Math.min(12, speed)) * rep.tumble * (around.calm ? 0.2 : 1);
    else this.tumble = wrap(this.tumble) * Math.exp(-dt * 24);
    const dir = this.air.going;
    this.q.setFromAxisAngle(this.v.set(Math.cos(dir), 0, -Math.sin(dir)), this.tumble);
    this.q2.setFromEuler(this.e.set(e.pitch + this.lean.x + this.recoil.x * 0.8, 0, e.roll + this.lean.z + this.recoil.z * 0.8));
    this.body.quaternion.copy(this.q).multiply(this.q2).multiply(this.q2.setFromAxisAngle(UP, e.spin));
    // Sitting down, with your knees somewhere about your ears.
    this.squeeze += ((riding && o.seated ? 0.84 : 1) - this.squeeze) * Math.min(1, dt * 12);
    this.body.scale.set(sx * this.squeeze, sy * this.squeeze, sx * this.squeeze);
    const mid = p.tall * 0.45;
    this.w.set(0, mid * sy, 0).applyQuaternion(this.body.quaternion);
    const flat = Math.sqrt(Math.max(0, 1 - (this.w.y / (mid * sy || 1)) ** 2));
    const drop = e.lay * flat * Math.max(0, mid * sy - p.thick * sx);
    this.body.position.set(e.left, mid * sy + e.lift + (pose.hop ?? 0) * 1.1 - drop, e.ahead).sub(this.w);
    this.paper(o, t);
    this.stretch(frame, speed, vx * fc - vy * fs, vz, vx * fs + vy * fc, flying || o.dash, mid, around.calm);
    // The body is where it is going to be. Now the hands.
    this.arm(o, pose, busy && !this.stunt, strike, doing, dt);
    if (!p.frames) this.limp.step(dt, Math.min(1, e.limp + this.rig.loose));

    this.bag.update(dt, o.score, { run, step: this.step, push, side, wild: flying || !!this.stunt, t, calm: around.calm });

    /* Skin. */
    this.flash = Math.max(0, this.flash - frame * 7.5);
    this.ouch = Math.max(0, this.ouch - dt * 1.9);
    this.crying = Math.max(0, this.crying - dt);
    const u = this.toy.toy;
    u.uFlashAmount.value = Actor.gentle ? Math.min(0.4, this.flash) : this.freeze > 0 ? (Math.floor(this.freeze * 45) % 2 ? 0.72 : 0.22) : this.flash > 0.35 ? 0.6 : this.flash;
    if (Actor.warm > 0) {
      // Seen from a gunship, everybody is the brightest thing on the street.
      u.uFlash.value.set('#ffffff');
      u.uFlashAmount.value = Math.max(u.uFlashAmount.value, 0.86 * Actor.warm);
    }
    u.uSoot.value = (pose.soot ?? 0) * 0.85;
    u.uFade.value = (o.away ? 0.5 : o.safe && !o.stun && Math.sin(t * 24) > 0.1 ? 0.55 : 1) * this.here * this.veil;
    if (this.kit) this.kit.toy.uFade.value = this.here;
    this.mixer?.update(dt);
  }
  private readonly e = new Euler();
  /** 1, or less when the camera has been backed into you and you are in your own way. */
  here = 1;
  /** Seconds left of making a scene about a second jump, and whether it has been had. */
  panic = 0;
  private flapped = false;
  private readonly hop = { how: '' as '' | 'jump' | 'panic' | 'glide' | 'flop', t: 0, peak: 0, side: 1, done: new Set<string>() };

  /** What a big swing does to whoever is on the other end of it, on top of their own way of doing it. */
  private followThrough(b: Body, s: Strike): void {
    const { wind, through, rest } = s;
    if (weapon(s.id).upward) {
      // Down behind the knees, and then up through the ceiling, feet and all.
      const go = through > 0 ? 1 - rest : 0;
      b.pitch = b.pitch * 0.3 + (through > 0 ? -0.42 * go : 0.4 * wind);
      b.spin *= 0.35;
      b.tall *= through > 0 ? 1 + 0.2 * go : 1 - 0.2 * wind;
      b.lift += 0.34 * Math.sin(Math.min(1, through) * Math.PI * 0.5) * go;
    } else if (s.id === 'bat') {
      // The whole owl goes into it, and most of the way round afterwards.
      b.spin += through > 0 ? 1.25 * Math.min(1, through) * (1 - rest) ** 1.4 : -0.6 * wind;
      b.ahead += through > 0 ? 0.16 * (1 - rest) : -0.1 * wind;
    }
  }

  /**
   * Hit lag. For a tenth of a second a struck owl is drawn, shaking, where it
   * was struck, then snaps to where it has really got to. The simulation went
   * on without waiting.
   */
  private late(dt: number, o: OwlView, calm: boolean): void {
    const l = this.lag;
    if (!l) return;
    l.t += dt;
    const k = seg(l.t, l.len, l.len + 0.075);
    if (k >= 1 || calm) {
      this.lag = null;
      return;
    }
    const shake = l.t < l.len ? 0.09 * l.k * (Math.floor(l.t * 60) % 2 ? 1 : -1) : 0;
    const c = k * k;
    this.root.position.set(l.x + (o.x - l.x) * c + shake * this.along.z, l.z + (o.z - l.z) * c, l.y + (o.y - l.y) * c - shake * this.along.x);
  }

  /** Rubber. Longer the faster it goes, and for a moment flat against whatever hit it. */
  private stretch(dt: number, speed: number, left: number, up: number, ahead: number, wild: boolean, mid: number, calm: boolean): void {
    const { jab, along } = this;
    if (this.freeze <= 0) {
      for (let i = 0; i < 2; i++) {
        jab.v += (-jab.x * 620 - jab.v * 15) * (dt / 2);
        jab.x += jab.v * (dt / 2);
      }
    }
    jab.hold = Math.max(0, jab.hold - dt);
    const v = Math.hypot(speed, up);
    if (jab.hold <= 0 && v > 3) along.lerp(this.v.set(left, up, ahead).divideScalar(v), Math.min(1, dt * 22)).normalize();
    const long = jab.hold > 0 ? 0 : wild ? clamp((v - 5) * 0.05, 0, 0.75) : clamp((v - 4.5) * 0.035, 0, 0.2);
    const s = calm ? 1 : clamp(1 + long + jab.x, 0.36, 2.1);
    this.smear.position.y = mid;
    this.smear.quaternion.setFromUnitVectors(FORWARD, along);
    this.smear.scale.set(1 / Math.sqrt(s), 1 / Math.sqrt(s), s);
    this.counter.quaternion.copy(this.smear.quaternion).invert();
    this.body.position.y -= mid;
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
      // Eyes leave the head when the head has had enough.
      const big = 1 + wide * 0.3 + (pose.pop ?? 0) * 0.45;
      for (const s of ['L', 'R']) {
        for (const q of ['eye', 'lid', 'bag']) rig.size(`${pre}${q}${s}`, big);
        for (const q of ['eye', 'lid', 'bag']) rig.shift(`${pre}${q}${s}`, 0, 0, (pose.pop ?? 0) * 0.2 + Math.max(0, wide - 0.8) * 0.06);
      }
    }
    rig.turn('jaw', Math.max(pose.beak ?? 0, f.jaw) * 0.95).turn('low_jaw', f.jaw * 0.4);
  }

  /** Put the weapon where the swing says, then make the wing reach for it. */
  private readonly v = new Vector3();
  private readonly w = new Vector3();
  private readonly q = new Quaternion();
  private readonly q2 = new Quaternion();
  private readonly side = new Vector3();
  private readonly basis = new Matrix4();
  /** Two things that are not swung: an umbrella with somebody behind it, and a cart with somebody pushing it. */
  private brace(w: { mesh: Object3D }, o: OwlView, aim: number, up: boolean): void {
    const { grip } = this.persona;
    const { mesh } = w;
    this.sweep.visible = false;
    const k = up ? 1.05 * grip.size * (o.giant ? 1.35 : 1) : 0.92 * (o.giant ? 1.3 : 1);
    mesh.scale.setScalar(mesh.scale.x + (k - mesh.scale.x) * 0.38);
    if (up) {
      // Between them and whatever it is. Coming down, it goes where umbrellas go.
      const over = lifted(o) > 0.5 && (o.vz ?? 0) < 0 ? 1 : 0;
      this.canopy += (over - this.canopy) * 0.2;
      const turn = clamp(aim, -1.5, 1.5);
      this.hand.position.set(Math.sin(turn) * grip.r * 0.62, grip.y + 0.02 + 0.3 * this.canopy + this.eased.lift, Math.cos(turn) * grip.r * 0.62);
      this.hand.rotation.set(0, turn, 0, 'YXZ');
      mesh.rotation.set(1.22 - 1.12 * this.canopy, 0, 0);
      mesh.position.set(0, 0, 0);
    } else {
      this.hand.position.set(0, 0, 0);
      this.hand.rotation.set(0, 0, 0);
      mesh.rotation.set(0, -Math.PI / 2, 0);
      mesh.position.set(0, 0.02, 0.62 + grip.r * 0.45);
    }
    this.model.updateMatrixWorld(true);
    if (up) this.reach('R');
    else this.rig.pair('wing', -1.35, 0, 0.12);
  }
  /** What somebody has stuck on them. On both sides, if it was their own idea, and on the back, if it was not. */
  private stickers: Mesh[] | null = null;
  private paper(o: OwlView, t: number): void {
    const on = o.labelled || o.tagged;
    if (!on && !this.stickers) return;
    const { persona: p } = this;
    if (!this.stickers) {
      const geo = this.lib.props.get('label');
      if (!geo) return;
      // Some of them are mostly coat. How far out that goes, at the height of a tie, on each side.
      const at = this.full.attributes.position!;
      const [low, high] = [p.tall * 0.3, p.tall * 0.62];
      const deep = [p.thick, p.thick];
      this.model.updateMatrixWorld(true);
      const home = this.body.matrixWorld.clone().invert().multiply(this.model.matrixWorld);
      for (let i = 0; i < at.count; i++) {
        this.v.fromBufferAttribute(at, i).applyMatrix4(home);
        if (this.v.y < low || this.v.y > high || Math.abs(this.v.x) > 0.16) continue;
        deep[0] = Math.max(deep[0]!, this.v.z);
        deep[1] = Math.max(deep[1]!, -this.v.z);
      }
      this.stickers = [1, -1].map((s, i) => {
        const m = new Mesh(geo, this.propToy);
        m.userData.deep = deep[i]! + 0.03;
        m.castShadow = true;
        m.scale.setScalar(0.62 * Math.min(1.1, p.tall / 1.3));
        m.userData.side = s;
        this.body.add(m);
        return m;
      });
    }
    for (const m of this.stickers) {
      const s = m.userData.side as number;
      m.visible = s > 0 ? !!o.labelled : !!on;
      const flutter = Math.sin(t * 9 + s) * 0.05;
      m.position.set(0, p.tall * 0.27, s * (m.userData.deep as number));
      m.rotation.set(-s * 0.1 + flutter, s > 0 ? 0 : Math.PI, s * 0.13);
    }
  }
  /** How much of them there is to see. Their hat has not been told. */
  veil = 1;
  /** Whatever is on the end of the spring is out, and somebody else is drawing it. */
  sprung = false;
  /** Seconds they have been looking down it, or pulling it back. */
  aiming = 0;
  /** Where the end of whatever they are holding is, in the picture. */
  readonly muzzle = new Vector3();
  /** Holding something that is pointed at people. */
  get armed(): boolean {
    return this.hand.visible && !!this.weapon && aimed(this.weapon.id);
  }
  private dt = 0;
  private level = 0;
  private string: { up: Mesh; down: Mesh; arrow: Mesh } | null = null;
  /** Something that is pointed. It stays where they are looking, and pushes back. */
  private point(w: { id: WeaponId; mesh: Object3D }, o: OwlView, aim: number): void {
    const { grip } = this.persona;
    const { mesh, id } = w;
    this.sweep.visible = false;
    const up = !!o.aiming && id !== 'lance' ? 1 : 0;
    this.level += (up - this.level) * 0.25;
    const back = this.brain.recoil;
    const k = 0.98 * grip.size * (o.giant ? 1.5 : 1);
    mesh.scale.setScalar(mesh.scale.x + (k - mesh.scale.x) * 0.38);
    const heavy = weapon(id).primary === 'charge' && o.aiming ? Math.min(1, this.aiming / weapon(id).windup) : 0;
    const shake = heavy * 0.035;
    const turn = aim + (Math.random() - 0.5) * shake;
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    // In front, and a little to the right, until they are looking down it.
    const out = grip.r * (id === 'bow' ? 0.55 : 0.36) - back * 0.17;
    const side = grip.r * (0.98 - this.level * 0.12);
    this.hand.position.set(s * out - c * side, grip.y + 0.06 + 0.13 * this.level + this.eased.lift + back * 0.03, c * out + s * side);
    this.hand.rotation.set(-back * 0.5, turn, 0, 'YXZ');
    mesh.rotation.set(0, 0, 0);
    mesh.position.set(0, (id === 'bow' ? -0.28 : -0.2) * k, 0);
    if (id === 'bow') this.pull(mesh, o);
    this.model.updateMatrixWorld(true);
    this.muzzle.set(0, id === 'bow' ? 0.28 : 0.35, REACH[id] ?? 0.62).applyMatrix4(mesh.matrixWorld);
    this.reach('R');
    this.reach('L');
  }
  /** The string goes back as far as it has been pulled, and the arrow goes with it. */
  private pull(mesh: Object3D, o: OwlView): void {
    if (!this.string || this.string.up.parent !== mesh) {
      const thread = (): Mesh => {
        const m = new Mesh(cord, moonlight);
        mesh.add(m);
        return m;
      };
      const arrow = new Mesh(this.lib.props.get('arrow'), this.propToy);
      mesh.add(arrow);
      this.string = { up: thread(), down: thread(), arrow };
    }
    const k = o.aiming ? Math.min(1, this.aiming / weapon('bow').windup) : 0;
    const eased = 1 - (1 - k) ** 2;
    const shake = k >= 1 ? (Math.random() - 0.5) * 0.012 : 0;
    const back = -0.05 - 0.46 * eased + this.handling.twang;
    const { up, down, arrow } = this.string;
    for (const [m, y] of [[up, 0.455], [down, -0.455]] as const) {
      m.position.set(0, 0.28 + y / 2, back / 2);
      m.scale.set(1, Math.hypot(y, back), 1);
      m.rotation.x = Math.atan2(back, -y);
    }
    arrow.visible = this.brain.recoil < 0.05;
    arrow.position.set(shake, 0.28 + shake, back + 0.32);
  }
  private canopy = 0;
  private squeeze = 1;
  private inHand: Object3D | null = null;
  /** There is something in their hands that they know how to hold. */
  private get held(): boolean {
    return !!this.weapon && !this.weapon.up && !this.brain.sip && this.handling.able && Handling.knows(this.weapon.id);
  }
  /** What the hands need to know. */
  private doing(o: OwlView, pose: { weapon?: WeaponId | null }, run: number, turning: number, loose: boolean, calm: boolean): Doing {
    const id = pose.weapon ?? null;
    const slow = id ? weapon(id).primary : null;
    const charge = o.aiming && (slow === 'charge' || slow === 'draw') ? Math.min(1, this.aiming / weapon(id!).windup) : 0;
    this.charge = Math.max(charge, id === 'graviton' ? this.pulling * 0.7 : 0);
    return { id, aim: wrap(facing(o.aim) - this.yaw), aiming: !!o.aiming, charge, run, step: this.step, turning, loose, size: this.persona.grip.size * (o.giant ? 1.5 : 1), pull: id === 'graviton' ? this.pulling : 0, away: this.sprung, calm };
  }
  /** How much of what it needs it has had, 0 to 1. */
  charge = 0;
  /** What a Graviton Caster is up to: 0 nothing, some of the way for looking, 1 for having got something. */
  pulling = 0;
  /** It went off, whatever it was: `hit` is how long until it lands, for the ones that have to come down first. */
  fired(id: WeaponId): void {
    if (!Handling.knows(id)) return;
    if (id === 'maul') this.handling.heaveUp(weapon(id).windup);
    else if (HOLDS[id]?.lob) this.handling.windUp(weapon(id).windup);
    else {
      this.handling.fire();
      // All of them goes back, not just the arm.
      const { rock } = FEEL[id].body;
      this.recoil.vx -= rock * 26;
    }
  }
  /** Whatever it was, it is not theirs any more. */
  released(): void {
    this.handling.release();
  }
  private arm(o: OwlView, pose: { swing?: number; weapon?: WeaponId | null }, busy: boolean, strike: Strike | null, doing: Doing, dt: number): void {
    const sip = this.brain.sip;
    // An arm that is half way through a throw finishes it, whether or not that was the last one.
    const id = sip ? sip.id : (pose.weapon ?? (this.handling.throwing ? (this.weapon?.id ?? null) : null));
    const up = (!!o.sheltered && id === 'umbrella') || (this.sprung && id === 'piston' && !this.handling.able);
    this.aiming = o.aiming ? this.aiming + this.dt : 0;
    if ((this.weapon?.id ?? null) !== id || (this.weapon && this.weapon.up !== up)) {
      if (this.weapon) this.hand.remove(this.weapon.mesh);
      this.weapon = null;
      const geo = id && id !== 'wing' ? this.lib.props.get(id === 'bow' ? 'bow_bare' : up ? (id === 'piston' ? 'piston_box' : 'umbrella_open') : id) : undefined;
      const held = !!geo && !up && !sip && Handling.knows(id) && this.handling.able;
      if (geo) {
        const mesh = held ? new Built(id!, geo, this.propToy) : new Mesh(geo, this.propToy);
        mesh.castShadow = true;
        this.hand.add(mesh);
        this.weapon = { id: id!, mesh, up };
        if (held) mesh.scale.setScalar(0.5);
        // It opens all at once.
        if (up && id === 'umbrella') mesh.scale.setScalar(0.35);
      }
    }
    if (this.held && this.weapon) {
      const w = this.weapon;
      if (this.inHand !== w.mesh) {
        this.inHand = w.mesh;
        this.handling.take(w.id, w.mesh as Built);
      }
      this.hand.visible = true;
      this.sweep.visible = false;
      this.handling.place(dt, doing, this.hand);
      this.muzzle.copy(this.handling.muzzle);
      if (w.id === 'bow') this.pull(w.mesh, o);
      return;
    }
    if (this.inHand) {
      this.inHand = null;
      this.handling.take(null, null);
    }
    this.root.updateMatrixWorld(true);
    const { grip } = this.persona;
    const aim = wrap(facing(o.aim) - this.yaw);
    const swing = pose.swing ?? -0.35;
    const over = !!id && !!weapon(id).upward;
    const live = busy && Math.abs(swing) > 0.4;
    // Across, for most things. For an uppercut the sideways part is over at once, and the rest of it is height.
    const rests = id === 'bat' ? 0.72 : 1.3;
    const yaw = busy ? aim + (over ? clamp(swing, -0.5, 0.35) * 0.5 : swing) : clamp(aim, -0.7, 0.7) - rests;
    const steep = over && live ? clamp(swing * 0.95 + 0.3, -1.05, 1.5) : 0;
    if (!this.weapon && !(busy && !id)) {
      this.hand.visible = this.sweep.visible = false;
      return;
    }
    // Air, displaced.
    const u = this.trail.u;
    const cutting = !!strike && strike.through > 0 && strike.rest < 0.8 && weapon(strike.id).primary === 'swing';
    this.sweep.visible = cutting;
    if (cutting) {
      const from = aim - 1.5;
      u.uFrom.value = from + 0.5 * strike.rest;
      u.uTo.value = Math.max(from + 0.1, yaw);
      u.uOut.value = grip.r + (strike.id === 'bat' ? 1.15 : strike.id === 'pan' ? 0.85 : 0.6);
      u.uIn.value = grip.r * 0.9;
      u.uTilt.value = over ? 0 : 0.35;
      this.sweep.position.y = grip.y + 0.06;
      if (over) {
        // The same ribbon, stood on its edge: up is what used to be sideways.
        u.uFrom.value = -0.95 + 0.6 * strike.rest;
        u.uTo.value = Math.max(u.uFrom.value + 0.1, steep);
        this.v.set(0, 1, 0);
        this.w.set(Math.sin(aim), 0, Math.cos(aim));
        this.sweep.quaternion.setFromRotationMatrix(this.basis.makeBasis(this.v, this.side.crossVectors(this.w, this.v), this.w));
      } else this.sweep.quaternion.identity();
      this.trail.m.opacity = 0.85 * (1 - strike.rest) ** 1.5;
    }
    this.hand.visible = !!this.weapon;
    if (this.weapon && sip) return this.sipping(this.weapon, sip.t / sip.of, o);
    if (this.weapon && aimed(id)) return this.point(this.weapon, o, aim);
    if (this.weapon && (up || id === 'trolley' || id === 'chair')) return this.brace(this.weapon, o, aim, up);
    const r = grip.r * (live ? 1.05 : 0.9);
    const out = Math.cos(steep);
    this.hand.position.set(Math.sin(yaw) * r * out, grip.y + (live ? 0.06 : 0) + this.eased.lift + Math.sin(steep) * r * 1.15, Math.cos(yaw) * r * out);
    if (this.weapon) {
      const { mesh, id: w } = this.weapon;
      // Small going back, enormous coming through.
      const swell = strike ? (strike.through > 0 ? 1 + 0.5 * (1 - strike.rest) : 1 - 0.12 * strike.wind) : 1;
      const k = (o.giant ? 1.65 : 1) * grip.size * swell;
      mesh.scale.setScalar(mesh.scale.x + (k - mesh.scale.x) * (strike?.through ? 0.7 : 0.3));
      this.hand.rotation.set(-steep, yaw, 0, 'YXZ');
      if (!LONG.has(w)) {
        mesh.rotation.set(0, 0, 0);
        mesh.position.set(0, -0.12, 0.1);
      } else {
        // Up beside the shoulder at rest, flat through the target.
        const tilt = live ? 1.42 : 0.24;
        mesh.rotation.x += (tilt - mesh.rotation.x) * 0.4;
        // Flat of the pan to the front, or edge on for anything swung across.
        mesh.rotation.y = w === 'pan' && live && !over ? Math.PI / 2 : 0;
        mesh.position.set(0, 0, 0);
      }
    }
    // Reach. The wing points from its own shoulder at the grip.
    this.model.updateMatrixWorld(true);
    this.reach('R');
    if (this.weapon?.id === 'bat') this.both(live);
  }
  /** Bats have room on them for another hand. */
  private both(live: boolean): void {
    if (!this.arms) return;
    this.hand.updateMatrixWorld(true);
    this.w.set(0, live ? 0.02 : 0.11, live ? 0.12 : 0).applyMatrix4(this.hand.matrixWorld);
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    this.v.set(0.5 * c + 0.6 * s, -0.8, -0.5 * s + 0.6 * c);
    reachFor(this.arms.L, this.w, this.v, this.bird === 'mochi' ? 0.7 : 0.94);
  }
  /** Out of the pocket, up to the beak, and gone. */
  private sipping(w: { id: WeaponId; mesh: Object3D }, k: number, o: OwlView): void {
    const { grip } = this.persona;
    const { mesh, id } = w;
    this.sweep.visible = false;
    const size = (id === 'zerohour' ? 0.95 : 0.8) * (o.giant ? 1.3 : 1);
    mesh.scale.setScalar(size * Math.min(1, k * 7 + 0.2, (1 - k) * 9 + 0.1));
    const lift = Math.min(1, k * 4);
    // A potion is drunk. The other two are held out in front, where both hands can get at them.
    const drunk = id === 'aegis' || id === 'veil';
    const tip = drunk ? 0.75 * Math.min(1, Math.max(0, k * 5 - 1)) : 0;
    this.hand.position.set(-0.1 * (1 - lift), grip.y - (drunk ? 0.05 : 0.2) + 0.24 * lift + this.eased.lift, grip.r * (drunk ? 0.8 : 0.95));
    this.hand.rotation.set(-tip * 0.6, drunk ? 0 : Math.PI, 0, 'YXZ');
    mesh.rotation.set(0, 0, 0);
    mesh.position.set(0, -0.1, 0);
    this.model.updateMatrixWorld(true);
    this.reach('R');
    this.reach('L');
  }
  /** The wing goes to the handle, and the elbow goes wherever that leaves it: out, and a little behind. */
  private reach(side: 'L' | 'R'): void {
    if (!this.arms) return;
    this.hand.getWorldPosition(this.w);
    const k = side === 'R' ? -1 : 1;
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    this.v.set(k * 0.7 * c - -0.35 * s, -0.6, -k * 0.7 * s + -0.35 * c);
    reachFor(this.arms[side], this.w, this.v, this.bird === 'mochi' ? 0.8 : 0.94);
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
  /** Seen from far enough away that nobody could count the feathers. */
  distant(far: boolean): void {
    this.skin.geometry = far ? lean(this.full, 0.034, true) : this.full;
  }
  dispose(): void {
    dropShadow(this.skin);
    this.toy.dispose();
    this.trail.m.dispose();
    for (const m of [this.ghost, this.edge, this.claimed]) (m?.material as MeshBasicMaterial | undefined)?.dispose();
    this.kit?.dispose();
    this.skin.skeleton.dispose();
    this.root.removeFromParent();
  }
}
export const tintOf = (look: Look): Color => new Color(colorHex(look.color));
