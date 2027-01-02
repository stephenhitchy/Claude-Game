import { HEALTH } from '../../shared/sim/chaos/settings.ts';
import { freeArea, panels, strolled } from '../free.ts';
import {
  CanvasTexture, DoubleSide, Fog, HalfFloatType, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, NeutralToneMapping, OrthographicCamera, PerspectiveCamera, PlaneGeometry, RingGeometry, Scene, Shape,
  ShapeGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, Group,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { movementAudio, muffle, sfx } from '../audio.ts';
import { BIRD_IDS, colorHex, type Look } from '../../shared/looks.ts';
import { DOOR as DOOR_AT } from '../../shared/sim/chaos/doorman.ts';
import { chooseMap, type MapId, MAPS, type StreetMap } from '../../shared/sim/chaos/maps.ts';
import { CHAOS } from '../../shared/sim/chaos/settings.ts';
import { THING_KINDS, thingSpec } from '../../shared/sim/chaos/things.ts';
import { homeOf } from '../../shared/sim/homes.ts';
import { BIG } from '../../shared/sim/chaos/tricks.ts';
import { aimed, serious, weapon, weaponFromCode, type WeaponId, type DamageKind } from '../../shared/sim/chaos/weapons.ts';
import { gaze } from '../gaze.ts';
import { doorOpen } from '../music/cue.ts';
import { Chase, solidness } from './chase.ts';
import { depthOf, type Drop, isSea, sinking } from './plunge.ts';
import { Roof } from './roof.ts';
import { Sky } from './sky.ts';
import { playing } from '../music/index.ts';
import { DUCK_PHASE } from '../../shared/sim/chaos/mascot.ts';
import { VAN_PHASE } from '../../shared/sim/chaos/van.ts';
import { actLook } from '../acts.ts';
import { SNAP_WHYS, type KillEvent, type RoundEvent } from '../../shared/sim/round.ts';
import { pointer } from '../input.ts';
import { makeDemo } from '../net/demo.ts';
import { lifted, type OwlView, type WorldView } from '../net/game.ts';
import type { Surroundings } from '../render/animator.ts';
import { nearestOwl, nearestThreat, threatsIn } from '../render/senses.ts';
import type { Quality, Scene as SceneId, StageLike, StageSource } from '../stageTypes.ts';
import { Actor, facing } from './actor.ts';
import { type EffectsLevel, fuses, LEVELS } from './clarity.ts';
import { cityBelow } from './below.ts';
import { Danger } from './danger.ts';
import { Demise, filmFor } from './demise.ts';
import { Fx, sitAt, smudge } from './fx.ts';
import { leanShadows } from './lean.ts';
import { type Library, loadLibrary, PLACES } from './library.ts';
import { Night } from './light.ts';
import { FEEL, PLAIN } from './feel.ts';
import { Handling } from './handling.ts';
import { GRADE, Mood } from './mood.ts';
import { Recoil } from './recoil.ts';
import { Doom } from './doom.ts';
import { Warp } from './warp.ts';
import { Fame, type Hands } from './fame.ts';
import { Doorman, DOORMAN_TALL } from './doorman.ts';
import { BEAT, type Cue, Doorway, ending, Finale, LANDING as LANDED } from './finale.ts';
import { Interiors } from './interiors.ts';
import { Landings } from './landing.ts';
import { Neighbours } from './neighbours.ts';
import { chorus, gigLook, midnightAt } from '../gigs.ts';
import { HOLDS } from './holds.ts';
import { Overlay } from './overlay.ts';
import { Street } from './street.ts';
import { crowd, cutaway, footholds, lid, parting, type ToyMaterial, toyMaterial } from './toy.ts';
import { Director, ELEVATION, Follow, Lens, type Shot, SLOPE, wholeMap } from './view.ts';

const DISTANCE = 60;
const DPR: Record<Quality, number> = { low: 1, medium: 1.5, high: 2 };
const MAX_DEMISES = 7;
/** What an item says when it has gone off, as opposed to when somebody has only pulled the trigger. */
const GOES_OFF: ReadonlySet<string> = new Set(['shot', 'beam', 'loose', 'fling', 'punch']);
/** What gives way first when a machine cannot keep up: sharpness, then glow, then shadows. */
const RELIEF = [{ scale: 1, bloom: true, shadows: true }, { scale: 0.8, bloom: true, shadows: true }, { scale: 0.66, bloom: false, shadows: true }, { scale: 0.55, bloom: false, shadows: false }] as const;
/** The pavement outside The Roost, where everybody waits. */
const DOOR = { x: 3.35, y: 3.2 };

export interface Stats {
  calls: number;
  triangles: number;
  /** Milliseconds of JavaScript per frame, averaged. Says nothing about the graphics card. */
  cpu: number;
  relief: number;
}

/** Out of an upstairs window. */
const UPSTAIRS = ['Some of us work nights! Quietly!', 'SHUT UP!', 'I am calling somebody!', 'Not again.', 'It is a Tuesday!', 'I have a boot and I will use it!', 'Take it to The Roost!'] as const;

/** The street in 3D. Same job as the flat `Stage`, same inputs, same events. */
export class Stage3 implements StageLike {
  private readonly steps = movementAudio();
  readonly slope = SLOPE;
  readonly stats: Stats = { calls: 0, triangles: 0, cpu: 0, relief: 0 };
  readonly lens = new Lens();
  private readonly renderer: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly scene = new Scene();
  private readonly overhead = new OrthographicCamera(-1, 1, 1, -1, 0.1, 220);
  /** Not nearer than it has to be: painted floors lie a hair above plain ones, and from too near a start there is no telling them apart across a street. */
  private readonly shoulder = new PerspectiveCamera(58, 1, 0.3, 300);
  /** Whichever of them is the picture. */
  private camera: OrthographicCamera | PerspectiveCamera = this.overhead;
  private readonly chase = new Chase();
  /** How far down the street a scope has taken the picture, from overhead. */
  private ahead = 0;
  private readonly sky: Sky;
  private readonly roof: Roof;
  private pass: RenderPass | null = null;
  private readonly night: Night;
  private readonly fame: Fame;
  private readonly fx: Fx;
  private readonly street: Street;
  private readonly mood: Mood;
  private readonly danger: Danger;
  private readonly landings: Landings;
  private readonly neighbours: Neighbours;
  private readonly interiors: Interiors;
  private readonly doorman: Doorman;
  private readonly doorway = new Doorway();
  /** The ending being played, while the results are up. */
  private finale: Finale | null = null;
  /** Who has been seen outside, and since when anybody has. */
  private readonly met = new Set<number>();
  private metAt = 0;
  private readonly grade: ShaderPass;
  private readonly overlay: Overlay;
  private readonly follow = new Follow();
  private readonly props: ToyMaterial;
  private readonly actors = new Map<number, { actor: Actor; key: string; gone: boolean }>();
  private demises: Demise[] = [];
  private readonly shadows: InstancedMesh;
  private readonly marker = new Group();
  private readonly arrow: Mesh;
  private readonly dots: Mesh;
  private readonly crown: Mesh;
  private readonly paper: HTMLCanvasElement;
  private readonly ro: ResizeObserver;

  private w = 0;
  private h = 0;
  private free = { x: 0, y: 0, w: 0, h: 0 };
  private measuredAt = -1;
  private raf = 0;
  private last = 0;
  private time = 0;
  private id: SceneId | null = null;
  private quality: Quality = 'high';
  private shadowQuality: StageSource['shadows'] = 'high';
  private show: EffectsLevel = 'clear';
  private relief = 0;
  /** How much of everything there is right now, for whoever is keeping an eye on it. */
  get load(): { bits: number; smoke: number; scars: number } {
    return this.fx.load;
  }
  private slow = 0;
  private demo = makeDemo();
  private readonly hops = new Map<string, number>();
  private readonly wasReady = new Map<string, boolean>();
  private shot: Shot | null = null;
  private readonly m = new Matrix4();
  private readonly v = new Vector3();
  /** The camera takes hits too: shoved along the blow, then sprung back. Screen tiles, zoom and tilt. */
  private readonly punch = { x: 0, y: 0, z: 0, r: 0, vx: 0, vy: 0, vz: 0, vr: 0 };
  private glare = 0;
  /** What weapons and explosions do to a camera that is behind somebody, and what they do to the air. */
  private readonly recoil = new Recoil();
  /** Seconds since you last hit anybody, or they you. */
  private fought = 9;
  /** Seeing heat, 0 to 1, and which way the floor of the thing they are sitting in is lying. */
  private seeing = 0;
  private readonly tip = { roll: 0, dip: 0 };
  private kicked = { up: 0, side: 0, roll: 0, wide: 0, back: 0 };
  readonly warp = new Warp();
  private readonly doom: Doom;
  /** Seconds left of the moment of contact, and since there last was one. Only the picture stops. Nothing that counts does. */
  private pause = 0;
  private sincePause = 9;
  private stop(ms: number, calm: boolean, ...who: number[]): void {
    if (calm || ms <= 0 || (this.sincePause < 0.09 && this.pause <= 0)) return;
    this.pause = Math.max(this.pause, ms / 1000);
    this.sincePause = 0;
    for (const slot of who) this.actors.get(slot)?.actor.pause(ms / 1000);
  }
  /** Set by the film script: hold the camera somewhere, and never trade quality for speed. */
  hold: Shot | null = null;
  /** The same, for a camera with a horizon in it: somewhere to stand, and which way to look. For pictures of places. */
  stand: NonNullable<Lens['eye']> | null = null;
  steady = false;

  /** Resolves once every model is here. Rejects if this browser has no WebGL 2. */
  static async open(canvas: HTMLCanvasElement, source: () => StageSource, onFrame: (dtMs: number) => void, onLost: () => void = () => {}): Promise<Stage3> {
    const renderer = new WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
    try {
      const [lib] = await Promise.all([loadLibrary(), document.fonts.load('20px Anton').catch(() => [])]);
      const stage = new Stage3(renderer, canvas, source, onFrame, onLost, lib);
      await stage.warm();
      stage.raf = requestAnimationFrame(stage.frame);
      return stage;
    } catch (e) {
      renderer.dispose();
      throw e;
    }
  }

  private constructor(
    renderer: WebGLRenderer,
    private readonly canvas: HTMLCanvasElement,
    private readonly source: () => StageSource,
    private readonly onFrame: (dtMs: number) => void,
    private readonly onLost: () => void,
    private readonly lib: Library,
  ) {
    this.renderer = renderer;
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.info.autoReset = false;
    leanShadows(renderer);
    const { scene } = this;
    scene.background = backdrop();
    scene.fog = new Fog('#1d1f4a', 72, 118);
    this.night = new Night(scene, renderer, 'high');
    this.fx = new Fx(scene, lib);
    this.street = new Street(scene, lib, this.fx);
    this.mood = new Mood(scene, this.fx);
    this.doom = new Doom(scene, this.fx, this.warp, this.recoil);
    this.street.power = (x, y) => this.doom.power(x, y);
    this.danger = new Danger(scene);
    this.landings = new Landings(scene);
    cityBelow(scene);
    this.sky = new Sky(scene);
    this.roof = new Roof(scene);
    this.neighbours = new Neighbours(scene);
    this.interiors = new Interiors(scene);
    this.doorman = new Doorman(lib.bouncer, (text, s) => this.overlay.speak(text, DOOR_AT.x, DOOR_AT.y, DOORMAN_TALL + 0.1, s));
    scene.add(this.doorman.root, this.doorway.root);
    this.props = toyMaterial({ rim: 0.45, cutaway: crowd });
    this.fame = new Fame(scene, lib, this.fx, this.props, this.warp);

    const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4, stencilBuffer: true });
    this.composer = new EffectComposer(renderer, target);
    this.composer.addPass((this.pass = new RenderPass(scene, this.camera)));
    // Only what is brighter than white glows: tubes, lamps, sparks.
    this.bloom = new UnrealBloomPass(new Vector2(4, 4), 0.2, 0.45, 1.05);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GRADE);
    this.composer.addPass(this.grade);

    const flat = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.shadows = new InstancedMesh(flat, new MeshBasicMaterial({ map: smudge(0.1, 1.5), color: '#0a0820', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }), 16);
    this.shadows.frustumCulled = false;
    this.shadows.renderOrder = 2;
    scene.add(this.shadows);

    const paint = (opacity: number) => new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 });
    const ring = new Mesh(new RingGeometry(0.5, 0.58, 48).rotateX(-Math.PI / 2), paint(0.92));
    ring.name = 'ring';
    const head = new Shape();
    head.moveTo(1.12, 0);
    head.lineTo(0.76, -0.2);
    head.lineTo(0.84, 0);
    head.lineTo(0.76, 0.2);
    this.arrow = new Mesh(new ShapeGeometry(head).rotateX(-Math.PI / 2), paint(0.92));
    const trail = Array.from({ length: 6 }, (_, i) => {
      const s = new Shape();
      s.absarc(1.55 + i * 0.5, 0, 0.055 - i * 0.005, 0, Math.PI * 2);
      return s;
    });
    this.dots = new Mesh(new ShapeGeometry(trail, 10).rotateX(-Math.PI / 2), paint(0.38));
    this.marker.add(ring, this.arrow, this.dots);
    this.marker.position.y = 0.035;
    this.marker.traverse((o) => (o.renderOrder = 3));
    scene.add(this.marker);
    this.crown = new Mesh(lib.props.get('crown')!, this.props);
    this.crown.visible = false;
    scene.add(this.crown);

    this.paper = document.createElement('canvas');
    this.paper.className = 'city city-words';
    this.paper.setAttribute('aria-hidden', 'true');
    canvas.after(this.paper);
    this.overlay = new Overlay(this.paper);

    canvas.addEventListener('webglcontextlost', this.lost);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    const now = source();
    this.quality = now.quality;
    this.shadowQuality = now.shadows;
    this.show = now.show;
    this.apply(now);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.removeEventListener('webglcontextlost', this.lost);
    this.paper.remove();
    this.reset();
    this.fx.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
  private lost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.raf);
    this.onLost();
  };

  /**
   * Build every shader before the first frame, so the first explosion of the
   * night does not stutter. The browser does it in the background if it can.
   */
  private async warm(): Promise<void> {
    const cast = BIRD_IDS.map((bird, i) => new Actor(this.lib, { bird, color: 'rose', hat: 'none' }, i, this.props));
    cast[0]!.reveal(true);
    cast[0]!.outline(true);
    for (const a of cast) this.scene.add(a.root);
    // Shaders differ slightly when drawing for the glow pass, so ask for the ones we will use.
    this.renderer.setRenderTarget(this.glowing(this.source()) ? this.composer.readBuffer : null);
    const done = this.renderer.compileAsync(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    await done;
    for (const a of cast) a.dispose();
  }

  private resize(): void {
    this.w = this.canvas.clientWidth || innerWidth;
    this.h = this.canvas.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, DPR[this.quality]) * RELIEF[this.relief]!.scale;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.w, this.h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(this.w, this.h);
    this.overlay.resize(this.w, this.h);
    this.measuredAt = -1;
    this.shot = null;
  }

  /** The part of the screen not covered by a panel marked data-panel. */
  private measure(): void {
    if (this.time - this.measuredAt < 0.25 && this.measuredAt >= 0) return;
    this.measuredAt = this.time;
    this.free = freeArea(this.w, this.h);
    this.overlay.panels = this.id === 'arena' ? panels() : [];
  }

  /* ---------- where to look ---------- */

  /** Frame a patch of street `wide` by `tall` tiles inside the free part of the screen. */
  private frameOn(x: number, y: number, z: number, wide: number, tall: number): Shot & { ox: number; oy: number } {
    const f = this.free;
    const scale = Math.min(f.w / wide, f.h / tall);
    return { x, y, z, tall: this.h / scale, ox: f.x + f.w / 2 - this.w / 2, oy: f.y + f.h / 2 - this.h / 2 };
  }
  /** The lobby: near you, but never so far along the street that The Roost is out of the picture. */
  private outside(src: StageSource, world: WorldView, me: OwlView | null): Shot & { ox: number; oy: number } {
    if (me && src.dressing != null) return this.frameOn(me.x, me.y, 0.82, 3, 2.9);
    if (me) {
      const k = strolled(me);
      return this.frameOn(DOOR.x + (me.x - DOOR.x) * k, DOOR.y + (me.y - DOOR.y) * k, 0.9, 10.8, 7.1);
    }
    // Nobody in particular is watching, so take in everybody.
    const xs = world.owls.map((o) => o.x);
    const ys = world.owls.map((o) => o.y);
    if (!xs.length) return this.frameOn(DOOR.x, DOOR.y, 0.9, 10.8, 7.1);
    const [x, y] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    const spread = Math.max(...world.owls.map((o) => Math.hypot(o.x - x, o.y - y)));
    return this.frameOn(x, y, 0.9, Math.max(10.8, spread * 2 + 4), Math.max(7.1, spread * 1.5 + 3.6));
  }
  /** Somebody else's street is drawn from the next frame on. */
  private settle(src: StageSource, world: WorldView): void {
    const map = world.map ?? MAPS.corner;
    if (map !== this.map) {
      this.map = map;
      this.follow.size = map;
      this.street.setMap(map);
      this.mood.setMap(map);
      this.neighbours.setMap(map);
      this.interiors.here = !map.away;
      this.doorway.root.visible = !map.away;
      this.guarded = map.layout.some((p) => p.kind === 'bouncer');
    }
    // In a room, the rest of the city could be needed at any moment.
    // Ahead of time, but only for a room that could end up there.
    if (src.room && this.time > 3 && src.room.settings.mode !== 'classic') for (const id of [src.room.map, chooseMap(src.room.settings.map, src.room.players.length + 1, src.room.round)]) {
      if (MAPS[id]?.strip) this.street.fetch();
      this.street.scout(id);
    }
  }
  private map: StreetMap = MAPS.corner;
  /** There is a door here, and somebody on it. */
  private guarded = true;
  private readonly director = new Director();
  private take = 0;
  private filming = false;
  /** Just cut to here from somewhere else, so the camera has not found you yet. */
  private fresh = false;
  /** For films: resolves once that street can be drawn. */
  async ready(id: MapId): Promise<void> {
    if (MAPS[id].strip) {
      this.street.fetch();
      await this.lib.strip();
    }
    this.street.scout(id);
    if (PLACES.has(id)) await this.lib.place(id);
    await Promise.resolve();
  }
  /** For a TV: the whole corner, or as much of The Strip as has anybody on it. */
  private everybody(world: WorldView): Shot {
    const all = wholeMap(this.w / this.h, this.map);
    const up = world.owls.filter((o) => o.dead <= 0);
    if (this.map.id === 'corner' || !up.length) return all;
    const [x0, x1] = [Math.min(...up.map((o) => o.x)), Math.max(...up.map((o) => o.x))];
    const [y0, y1] = [Math.min(...up.map((o) => o.y)), Math.max(...up.map((o) => o.y))];
    const [x, y] = [(x0 + x1) / 2, (y0 + y1) / 2];
    let wide = 0;
    let tall = 0;
    for (const o of up) {
      wide = Math.max(wide, Math.abs(o.x - x - (o.y - y)) * Math.SQRT1_2);
      tall = Math.max(tall, Math.abs(o.x - x + o.y - y) * Math.SQRT1_2 * Math.sin(ELEVATION));
    }
    return { x, y, z: 0.4, tall: Math.min(all.tall, Math.max(13, tall * 2 + 5, ((wide * 2 + 5) * this.h) / this.w)) };
  }
  private aimCamera(src: StageSource, world: WorldView, dt: number): void {
    const { lens } = this;
    lens.w = this.w;
    lens.h = this.h;
    lens.eye = null;
    const mine = this.slotOf(src);
    const me = world.owls.find((o) => o.slot === mine) ?? null;
    const phase = src.room?.phase;
    let want: Shot & { ox?: number; oy?: number };
    let ease = 3.2;
    const champ = phase === 'results' && !this.finale?.staged ? world.owls.find((o) => o.slot === src.room!.players.find((p) => src.room!.results?.winners.includes(p.id))?.slot) : null;
    if (this.stand) {
      const e = this.stand;
      lens.eye = e;
      lens.offX = lens.offY = 0;
      lens.shot = this.shot = { x: e.x + Math.cos(e.yaw) * e.dist, y: e.y + Math.sin(e.yaw) * e.dist, z: 0, tall: 22 };
      return;
    }
    if (this.hold) {
      want = this.hold;
      ease = 1e3;
    } else if (src.film) {
      const at = (slot: number) => world.owls.find((o) => o.slot === slot) ?? null;
      lens.offX = lens.offY = 0;
      lens.shot = this.shot = this.director.update(dt, at(src.film.who[0]), at(src.film.who[1]), this.w / this.h) ?? lens.shot;
      return;
    } else if (src.scene === 'title') want = this.frameOn(0.2, 0.2, 2.1, 12.4, 13.2);
    else if (src.scene === 'lobby') want = this.outside(src, world, me);
    else if (this.finale?.staged) want = this.frameOn(2.85, 2.75, 0.95, 7.8, 6);
    else if (champ) want = this.frameOn(champ.x, champ.y, champ.z + 0.65, 5.4, 4.2);
    else if (src.scene === 'tv' || !me) want = this.everybody(world);
    else {
      const p = pointer.at;
      const cap = (v: number) => Math.max(-1, Math.min(1, v));
      const [nx, ny] = p ? [cap((p.x - this.w / 2) / (this.h / 2)), cap((p.y - this.h / 2) / (this.h / 2))] : [0, 0];
      const cursor = p && phase === 'playing' ? { x: (nx + ny) * Math.SQRT1_2, y: (ny - nx) * Math.SQRT1_2 } : null;
      if (this.fresh) this.follow.cut(me.x, me.y, src.zoom);
      // On the telephone to a helicopter, what matters is where the helicopter is.
      const up = me.calling && me.dead <= 0 ? world.things?.find((t) => t.kind === 'chopper' && t.mode === me.slot + 1) : null;
      const held = me.weapon ? weapon(me.weapon) : null;
      const sight = !up && me.aiming && held?.secondary === 'scope' ? (held.gun?.zoom ?? 1) : 1;
      // Up it goes, and it is already where you were pointing.
      if (sight > 1 && gaze.zoom === 1 && src.camera === 'behind') gaze.yaw = me.aim;
      gaze.zoom = src.camera === 'behind' ? sight : 1;
      if (up && src.camera === 'behind' && world.solidAt) {
        this.fresh = true;
        lens.eye = this.chase.above(dt, up, gaze.yaw, world.solidAt);
        lens.offX = lens.offY = 0;
        lens.shot = this.shot = { x: up.x, y: up.y, z: up.z, tall: 11 };
        return;
      }
      if (src.camera === 'behind' && world.solidAt && world.floorAt && me.dead <= 0) {
        if (this.fresh) this.chase.cut();
        this.fresh = false;
        const eye = this.chase.update(dt, me, gaze.yaw, gaze.pitch, src.zoom, (x, y, z) => x < 0.12 || y < 0.12 || world.solidAt!(x, y, z), world.floorAt, src.calm, sight);
        lens.eye = eye;
        lens.offX = lens.offY = 0;
        // Everything that asks where the picture is means what it is of, which is what is in front of you.
        const out = Math.min(5, eye.dist);
        lens.shot = this.shot = { x: me.x + Math.cos(eye.yaw) * out, y: me.y + Math.sin(eye.yaw) * out, z: me.z, tall: 9 };
        return;
      }
      this.fresh = false;
      // A small screen shows no less of the street than a big one.
      // Through a scope it is mostly of what is over there.
      this.ahead += ((sight > 1 ? Math.min(7.5, sight * 3.2) : 0) - this.ahead) * Math.min(1, dt * 8);
      const seen = up ? { ...me, x: up.x, y: up.y, z: up.z } : this.ahead > 0.02 ? { ...me, x: me.x + Math.cos(me.aim) * this.ahead, y: me.y + Math.sin(me.aim) * this.ahead } : me;
      want = this.follow.update(dt, seen, src.zoom * (up ? 1.2 : 1 + this.ahead * 0.02), this.w / this.h, up ? null : cursor, src.calm);
      this.shot = want;
      lens.offX = lens.offY = 0;
      lens.shot = want;
      return;
    }
    const s = this.shot;
    const cut = this.finale?.cut();
    const k = !s || src.calm || cut ? 1 : 1 - Math.exp(-dt * ease);
    const mix = (a: number, b: number) => a + (b - a) * k;
    lens.shot = this.shot = s ? { x: mix(s.x, want.x), y: mix(s.y, want.y), z: mix(s.z, want.z), tall: mix(s.tall, want.tall) } : { x: want.x, y: want.y, z: want.z, tall: want.tall };
    lens.offX = s ? mix(lens.offX, want.ox ?? 0) : (want.ox ?? 0);
    lens.offY = s ? mix(lens.offY, want.oy ?? 0) : (want.oy ?? 0);
  }
  private placeCamera(src: StageSource): void {
    const { overhead: camera, lens } = this;
    const { shot, scale } = lens;
    const on = src.calm ? 0 : src.shake;
    const amp = this.fx.shake * this.fx.shake * 0.5 * on;
    const { punch } = this;
    // Two speeds of shake: a rattle, and the slower lurch of something large.
    const sx = (Math.sin(this.time * 71) + 0.8 * Math.sin(this.time * 29 + 1)) * amp + punch.x * on;
    const sy = (Math.cos(this.time * 83) + 0.8 * Math.cos(this.time * 24)) * amp + punch.y * on;
    const near = 1 - punch.z * on;
    this.look();
    if (lens.eye) {
      const e = lens.eye;
      const eye = this.shoulder;
      const q = this.kicked;
      // Down a scope the same kick is a bigger share of the picture, so it gets a smaller kick.
      const k = 0.4 + 0.6 * Math.min(1, e.fov);
      eye.fov = Math.max(6, ((e.fov + q.wide * k) * 180) / Math.PI) * near;
      eye.aspect = this.w / this.h;
      eye.updateProjectionMatrix();
      const [cp, sp] = [Math.cos(e.pitch), Math.sin(e.pitch)];
      let back = e.dist < 0.4 ? 0 : q.back;
      const solid = src.world().solidAt;
      while (back > 0.02 && solid?.(e.x - Math.cos(e.yaw) * cp * (back + 0.15), e.y - Math.sin(e.yaw) * cp * (back + 0.15), e.z + sp * back)) back *= 0.5;
      eye.position.set(e.x - Math.cos(e.yaw) * cp * back, e.z + sp * back, e.y - Math.sin(e.yaw) * cp * back);
      // The same shaking, as turning your head and not as moving the street.
      eye.rotation.set(-e.pitch + sy * 0.014 + q.up * k - this.tip.dip, -e.yaw - Math.PI / 2 + sx * 0.014 - q.side * k, punch.r * on * 0.5 + q.roll * k + this.tip.roll, 'YXZ');
      eye.updateMatrixWorld();
      this.night.dusk(this.street.dark.size, 1 / 60);
      this.night.follow(shot.x, shot.y, 17);
      return;
    }
    camera.left = (-(this.w / 2 + lens.offX) / scale) * near + sx;
    camera.right = ((this.w / 2 - lens.offX) / scale) * near + sx;
    camera.top = ((this.h / 2 + lens.offY) / scale) * near + sy;
    camera.bottom = (-(this.h / 2 - lens.offY) / scale) * near + sy;
    camera.updateProjectionMatrix();
    const flat = Math.cos(ELEVATION) * DISTANCE * Math.SQRT1_2;
    camera.position.set(shot.x + flat, shot.z + Math.sin(ELEVATION) * DISTANCE, shot.y + flat);
    camera.lookAt(shot.x, shot.z, shot.y);
    camera.rotateZ(punch.r * on);
    camera.updateMatrixWorld();
    const reach = (shot.tall * Math.hypot(1, this.w / this.h)) / 2 + 2.5;
    this.night.dusk(this.street.dark.size, 1 / 60);
    this.night.follow(shot.x, shot.y, Math.min(20, Math.ceil(reach)));
  }

  /** Something held back pulls the camera back with it, and something wide needs seeing round. */
  private bracing(src: StageSource, world: WorldView): void {
    const me = world.owls.find((o) => o.slot === this.slotOf(src));
    const a = me && this.actors.get(me.slot)?.actor;
    if (!me || !a || me.dead > 0) return this.recoil.hold(0, PLAIN.brace);
    const id = me.weapon;
    const swing = id === 'maul' && a.handling.swinging ? 1 - a.handling.falling : 0;
    this.recoil.hold(Math.max(a.charge, swing), id ? FEEL[id].brace : PLAIN.brace);
    this.chase.clear = Math.max(0, a.persona.thick - 0.2) * 0.7 + (Handling.knows(id) ? 0.36 : 0) + (id === 'lance' ? 0.14 : 0) + (id === 'graviton' ? 0.34 * a.pulling : 0);
  }
  /** Overhead or behind: which camera it is, what is far away, and which way everything flat should face. */
  private exposure = 1;
  private look(): void {
    const { eye } = this.lens;
    const src = this.source();
    this.camera = eye ? this.shoulder : this.overhead;
    if (this.pass) this.pass.camera = this.camera;
    const fog = this.scene.fog as Fog;
    [fog.near, fog.far] = eye ? [26, 120] : [72, 118];
    fog.color.set(this.map.greybox ? '#252c34' : eye ? '#2b2768' : '#1d1f4a');
    this.roof.update(!!eye, this.map);
    this.sky.update(!!eye, eye?.x ?? 0, eye?.y ?? 0, eye?.z ?? 0, this.map.id);
    this.night.reset(this.map.greybox);
    this.renderer.toneMappingExposure = this.exposure * this.doom.paint(fog, this.sky.dye, this.night, !!src.gentle || src.calm);
    if (eye) sitAt(-eye.yaw - Math.PI / 2, eye.pitch);
    else sitAt(Math.PI / 4, ELEVATION);
  }

  /** Shove the camera the way a blow went. `k` of 1 is as much as anyone should get. */
  private shove(a: number, k: number): void {
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const { punch } = this;
    punch.vx += (dx - dy) * Math.SQRT1_2 * k * 9;
    punch.vy -= (dx + dy) * Math.SQRT1_2 * k * 6;
    punch.vz += k * 1.15;
    punch.vr += (dx - dy) * k * 0.35;
  }
  private springs(dt: number): void {
    const { punch } = this;
    const n = Math.max(1, Math.ceil(dt / 0.01));
    for (let i = 0; i < n; i++) for (const [x, v] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz'], ['r', 'vr']] as const) {
      punch[v] += (-punch[x] * 330 - punch[v] * 19) * (dt / n);
      punch[x] += punch[v] * (dt / n);
    }
  }

  /* ---------- the loop ---------- */

  private frame = (now: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    const dtMs = this.last ? Math.min(100, now - this.last) : 16;
    this.last = now;
    this.onFrame(dtMs);
    this.watchSpeed(dtMs);
    const began = performance.now();
    this.draw(dtMs / 1000);
    this.stats.cpu += (performance.now() - began - this.stats.cpu) * 0.05;
  };

  /** `real` is how long it has been. How long it has been in the picture is another matter. */
  private draw(real: number): void {
    const src = this.source();
    const dt = real * (src.pace ?? 1);
    this.time += dt;
    if ((src.take ?? 0) !== this.take) {
      this.take = src.take ?? 0;
      this.reset();
      this.director.cut();
      this.fresh = true;
    } else if (!!src.film !== this.filming) this.director.cut(this.lens.shot);
    this.filming = !!src.film;
    if (src.scene !== this.id) {
      this.measuredAt = -1;
      const from = this.id;
      this.id = src.scene;
      this.reset();
      this.enter(src, from);
    }
    if (src.quality !== this.quality || src.shadows !== this.shadowQuality || src.show !== this.show) {
      this.quality = src.quality;
      this.show = src.show;
      this.shadowQuality = src.shadows;
      this.relief = 0;
      this.apply(src);
    }
    this.measure();
    let world: WorldView;
    if (src.scene === 'title') {
      const d = this.demo.step(dt);
      world = d.world;
      if (d.fresh) this.reset();
      this.play(d.events, world, (slot) => this.demo.looks[slot]!, -1, src.calm);
    } else world = this.ending(src, src.world(), dt);
    this.steps(src, world);
    world = sinking(world, this.map.id, this.falling);

    this.settle(src, world);
    this.aimCamera(src, world, src.film ? real : dt);
    this.street.focus.x = this.lens.shot.x;
    this.street.focus.y = this.lens.shot.y;
    this.pause = Math.max(0, this.pause - real);
    this.sincePause += real;
    // The blow, the sparks off it and the camera all hold still together. The street goes on around them.
    const slow = this.pause > 0 ? dt * 0.06 : dt;
    this.springs(slow);
    Actor.gentle = !!src.gentle || src.calm;
    // Down the sights of a gunship. The picture does it if it can, and the page puts a filter on if it cannot.
    const pilot = world.owls.find((o) => o.slot === this.slotOf(src));
    const warm = !!pilot?.calling && pilot.dead <= 0 && !!this.lens.eye && this.glowing(src);
    this.seeing = Math.max(0, Math.min(1, this.seeing + (warm ? real * 5 : -real * 7)));
    gaze.warm = this.seeing > 0.5;
    Actor.warm = this.seeing;
    const tip = warm && !src.calm ? this.fame.lean(pilot!.slot, gaze.yaw) : null;
    for (const k of ['roll', 'dip'] as const) this.tip[k] += ((tip?.[k] ?? 0) - this.tip[k]) * (1 - Math.exp(-dt * 6));
    this.fx.flares.gentle = src.gentle ? 0.35 : src.calm ? 0.6 : 1;
    this.fx.step(slow, src.calm);
    this.doom.step(slow, this.map, this.lens.shot, world.floorAt, src.calm, !!src.gentle);
    this.street.tremble(src.calm ? 0 : this.doom.tremble);
    muffle(this.doom.dread, this.doom.hush, this.doom.since);
    this.bracing(src, world);
    this.kicked = this.recoil.step(slow, src.shake, src.calm);
    for (const b of this.fx.blasts.splice(0)) {
      this.street.shock(b.x, b.y, b.r);
      for (const { actor, gone } of this.actors.values()) {
        const d = Math.hypot(actor.root.position.x - b.x, actor.root.position.z - b.y);
        if (!gone && d < b.r * 3) actor.gust(b.x, b.y, 1 - d / (b.r * 3));
      }
    }
    // Overhead means over this head. They are not all the same height.
    const tall = (slot: number) => (this.actors.get(slot)?.actor.persona.tall ?? 1.3) * (this.swollen.get(slot) ?? 1);
    for (const o of world.owls) {
      const t = o.carry !== undefined && o.carry >= 0 ? world.things?.find((q) => q.id === o.carry) : null;
      if (t && o.dead <= 0) t.z = o.z + tall(o.slot) + 0.04;
    }
    this.afloat(world, dt);
    this.fought += dt;
    this.street.fight = this.fought < 3 ? 1 : 0;
    const self = world.owls.find((o) => o.slot === this.slotOf(src)) ?? null;
    // The overhead cut removes terrain, but pickup lights are drawn independently.
    // A reward on the ridge must not look like a reward in the cave below.
    const above = this.map.id === 'lantern' && src.scene === 'arena' && src.camera !== 'behind' && self
      ? self.z + 2.7 : Infinity;
    this.street.update(dt, world, src.calm, above);
    this.street.extras.update(dt, world, src.calm, tall, this.slotOf(src));
    this.street.ring(world, dt, src.calm, (slot) => this.lookOf(src, slot), (k) => this.fx.kick(k));
    this.landings.update(world, this.slotOf(src), dt, src.calm);
    this.danger.update(fuses(world.things, self, this.reach(src)), self, dt, src.calm);
    this.mood.update(dt, this.street.dark, src.calm, this.street.power);
    this.exposure = 1 - 0.62 * (world.map ? midnightAt(world.map, world.tick ?? 0) : 0);
    this.neighbours.update(dt, world.owls.find((o) => o.slot === this.slotOf(src)) ?? world.owls[0] ?? null, src.calm, this.quality !== 'low');
    this.interiors.update(dt, src.calm);
    this.demises = this.demises.filter((d) => d.step(dt) || void d.dispose());
    this.owls(src, world, dt);
    // Classic is played on a street he has never heard of.
    this.doorman.root.visible = world.things !== null && this.guarded;
    if (world.things && this.guarded) this.doorman.update(dt, world.owls, (slot) => this.lookOf(src, slot).bird, src.calm, src.scene === 'lobby');
    this.placeCamera(src);
    this.fame.update(slow, world, this.hands, this.slotOf(src), !!this.lens.eye, src.calm);
    this.fame.face(this.camera.quaternion);
    this.hole(src, world);

    const { info } = this.renderer;
    info.reset();
    // Bright flashes are kept brief and faint, and reduced motion has none.
    this.warp.step(slow, this.lens, this.w, this.h, !src.calm);
    const g = this.grade.uniforms;
    g.uWave!.value = this.warp.waves;
    g.uHaze!.value = this.warp.haze;
    g.uHeat!.value = this.warp.heat;
    g.uWide!.value = this.w / Math.max(1, this.h);
    g.uTime!.value = this.time % 60;
    g.uWarm!.value = this.seeing;
    this.grade.uniforms.uFlash!.value = src.calm ? 0 : Math.min(src.gentle ? 0.05 : 0.16, Math.max(0, this.glare)) * LEVELS[this.show].glare;
    this.grade.uniforms.uFocus!.value = src.calm ? 0 : Math.min(1.2, this.fx.shake * 1.3 * src.shake) * LEVELS[this.show].fringe;
    this.glare -= dt * 1.6;
    if (this.glowing(src)) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);
    this.stats.calls = info.render.calls;
    this.stats.triangles = info.render.triangles;
    this.stats.relief = this.relief;

    const live = src.scene !== 'title';
    const results = src.room?.phase === 'results';
    this.overlay.draw(dt, this.lens, world, {
      room: src.room, you: this.slotOf(src), everyone: src.scene === 'tv', playing: src.room?.phase === 'playing' && live, waiting: src.scene === 'lobby', names: live && (!results || !!this.finale?.staged), calm: src.calm,
      tall: (slot) => (this.actors.get(slot)?.actor.persona.tall ?? 1.3) * (this.swollen.get(slot) ?? 1), color: this.slotOf(src) < 0 ? '#ffffff' : colorHex(this.lookOf(src, this.slotOf(src)).color), heaps: this.street.heaps, treasure: this.treasure(world), blast: this.reach(src),
    });
  }

  /** What a Graviton Caster has hold of floats at the end of it, and not behind whoever is standing in front of the camera. */
  private readonly floats = new Map<number, { k: number; x: number; y: number }>();
  private afloat(world: WorldView, dt: number): void {
    for (const t of world.things ?? []) {
      const o = (t.mode ?? 0) > 0 && t.kind !== 'chopper' && t.kind !== 'honker' ? world.owls.find((q) => q.slot === t.mode! - 1 && q.weapon === 'graviton') : undefined;
      let f = this.floats.get(t.id);
      if (!o && !f) continue;
      if (!f) this.floats.set(t.id, (f = { k: 0, x: 0, y: 0 }));
      if (o) [f.x, f.y] = [-Math.sin(o.aim), Math.cos(o.aim)];
      f.k += ((o ? 1 : 0) - f.k) * (1 - Math.exp(-dt * (o ? 9 : 14)));
      if (!o && f.k < 0.02) {
        this.floats.delete(t.id);
        continue;
      }
      t.x += f.x * 0.46 * f.k;
      t.y += f.y * 0.46 * f.k;
      t.z += 0.3 * f.k;
    }
    if (this.floats.size > 12) this.floats.clear();
  }
  /** Whoever is holding something, for whoever draws what comes out of it. */
  private readonly hands: Hands = {
    muzzle: (slot) => {
      const a = this.actors.get(slot);
      return a && !a.gone && a.actor.armed ? a.actor.muzzle : null;
    },
    charge: (slot) => this.actors.get(slot)?.actor.charge ?? 0,
    head: (slot) => {
      const a = this.actors.get(slot);
      const h = a && !a.gone ? a.actor.handling : null;
      return h ? { ...h.head, wind: h.lifted, fall: h.falling } : null;
    },
    spring: (slot, out) => {
      const a = this.actors.get(slot);
      if (a) a.actor.sprung = out;
    },
    pull: (slot, k) => {
      const a = this.actors.get(slot);
      if (a) a.actor.pulling = k;
    },
  };
  /** Anything legendary that nobody has yet. */
  private treasure(world: WorldView): Array<{ x: number; y: number }> {
    const out: Array<{ x: number; y: number }> = [];
    for (const t of world.things ?? []) {
      const w = thingSpec(t.kind).weapon;
      if (w && weapon(w).rarity === 'legendary' && !t.thrown && t.z < 2) out.push({ x: t.x, y: t.y });
    }
    return out.slice(0, 3);
  }

  /** Results: play the ending, and hand back the street with everyone in their places. */
  private ending(src: StageSource, world: WorldView, dt: number): WorldView {
    const r = src.room?.phase === 'results' && world.things ? src.room.results : null;
    if (!r) {
      if (this.finale) {
        this.curtain(null, dt);
        this.doorway.follow(null, 9);
      }
      this.finale = null;
      return world;
    }
    if (!this.finale) {
      const slotOf = (id: string) => src.room!.players.find((p) => p.id === id)?.slot ?? -1;
      this.finale = new Finale(r.rows.map((x) => slotOf(x.id)).filter((s) => s >= 0), new Set(r.winners.map(slotOf)), src.calm);
    }
    const { finale } = this;
    for (const c of finale.step(dt)) this.cue(c, finale, src);
    this.curtain(finale, dt);
    const staged = finale.view(world);
    // One light, and it follows the only person in the room.
    const star = finale.staged && finale.star !== null ? staged.owls.find((o) => o.slot === finale.star) : null;
    this.doorway.follow(star && star.dead <= 0 ? star : null, dt);
    return staged;
  }
  private curtain(f: Finale | null, dt: number): void {
    const party = f && f.at > BEAT.inside && f.at < BEAT.enough ? f.at : null;
    this.doorway.set(f?.glow ?? 0, party);
    this.doorman.aside = f?.aside ?? 0;
    this.doorman.hush = f !== null;
    this.overlay.iris = f?.iris ?? 0;
    void dt;
  }
  private cue(c: Cue, f: Finale, src: StageSource): void {
    const { doorman, fx } = this;
    const say = (text: string, s = 2) => this.overlay.speak(text, DOOR_AT.x - 0.75 * f.aside, DOOR_AT.y, DOORMAN_TALL + 0.1, s);
    const slot = f.star ?? 0;
    const a = this.actors.get(slot)?.actor;
    switch (c) {
      case 'cut':
        fx.clear();
        this.demises.splice(0).forEach((d) => d.dispose());
        break;
      case 'nobody':
        say('Nobody? Good.');
        break;
      case 'list':
        doorman.consult();
        say(ending('list'), 1.6);
        break;
      case 'fine':
        say(ending('fine'), 1.7);
        break;
      case 'open':
        sfx.doorOpen(playing());
        doorOpen(true);
        break;
      case 'in':
        fx.kick(0.15);
        break;
      case 'beat':
        if (!playing()) sfx.bass();
        if (!src.calm) fx.kick(0.07);
        break;
      case 'enough':
        doorman.door(0);
        sfx.door(false, true);
        break;
      case 'out':
        doorOpen(false);
        doorman.door(1, ending('out'));
        sfx.door(true, true);
        fx.slam(DOOR_AT.x, DOOR_AT.y + 0.5, 0.6, src.calm);
        fx.kick(0.6);
        for (let i = 0; i < 14; i++) this.confetti(DOOR_AT.x, DOOR_AT.y);
        break;
      case 'land':
        fx.slam(LANDED.x, LANDED.y, 0.9, src.calm);
        fx.kick(0.7);
        sfx.thud(1, true);
        if (a) a.dazed = 1.3;
        break;
      case 'worth':
        break;
    }
  }
  /** Second place takes it badly. Last place has weather. */
  private misery(a: Actor, o: OwlView, n: number, dt: number): void {
    const { finale, fx } = this;
    if (!finale || finale.star === null) return;
    const place = finale.place(o.slot);
    if (place === 1 && n > 2 && Math.sin(this.time * 0.9) > -0.2) a.crying = Math.max(a.crying, 0.2);
    if (place !== n - 1 || n < 2) return;
    const top = a.persona.tall + (a.look.hat !== 'none' ? 0.3 : 0);
    for (let i = 0; i < 3; i++) if (Math.random() < dt * 16) fx.smoke(o.x + (Math.random() - 0.5) * 0.7, o.y + (Math.random() - 0.5) * 0.4, top + 0.35 + Math.random() * 0.1, '#6a7096', 0.27);
    if (Math.random() < dt * 30) fx.emit('drop', o.x + (Math.random() - 0.5) * 0.8, o.y + (Math.random() - 0.5) * 0.5, top + 0.3, { vz: -1.5, g: 9, bounce: 0, life: 0.7, size: 0.075, color: '#9fc4ff' });
  }

  private glowing(src: StageSource): boolean {
    return src.bloom && this.quality !== 'low' && RELIEF[this.relief]!.bloom;
  }
  private apply(src: StageSource): void {
    this.fx.setQuality(this.quality, LEVELS[this.show]);
    this.overlay.level = LEVELS[this.show];
    this.street.heaped = LEVELS[this.show].heaps;
    this.street.setQuality(this.quality);
    this.mood.setQuality(this.quality);
    this.night.setShadows(this.renderer, RELIEF[this.relief]!.shadows ? src.shadows : src.shadows === 'off' ? 'off' : 'low');
    this.resize();
  }
  private watchSpeed(dtMs: number): void {
    if (document.visibilityState !== 'visible' || this.steady) return;
    this.slow = dtMs > 25 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 80 && this.relief < RELIEF.length - 1) {
      this.relief++;
      this.slow = 0;
      this.apply(this.source());
    }
  }
  private enter(src: StageSource, from: SceneId | null): void {
    if (src.scene !== 'arena') return;
    // Drop in from above on whoever you are.
    const me = src.world().owls.find((o) => o.slot === this.slotOf(src));
    const at = me ?? { x: this.map.w / 2, y: this.map.d / 2 };
    this.follow.cut(at.x, at.y, src.calm || from === null ? src.zoom : src.zoom * 1.7);
  }
  /** How far the house rules stretch an explosion. */
  private reach(src: StageSource): number {
    const s = src.room?.settings;
    return s ? (s.tweaks.blastRadius ?? CHAOS[s.chaos].settings.blastRadius) : 1;
  }
  private slotOf(src: StageSource): number {
    return src.scene === 'title' ? -1 : (src.room?.players.find((p) => p.id === src.you)?.slot ?? -1);
  }

  /** Smoke lets go of everybody. It lets go of you first. */
  private part(src: StageSource, world: WorldView): void {
    const { keep } = this.fx;
    const mine = this.slotOf(src);
    const on = LEVELS[this.show].part && src.scene !== 'title';
    keep.forEach((k, i) => {
      const o = on ? world.owls[i] : undefined;
      if (!o || o.dead > 0) return k.set(0, 0, 0, 0);
      this.v.set(o.x, o.z + 0.6, o.y).applyMatrix4(this.camera.matrixWorldInverse);
      return k.set(this.v.x, this.v.y, o.slot === mine ? 1.25 : 0.72, this.v.z - 0.2);
    });
  }
  /** From overhead, a building with floors above floors has the ones above you taken off. */
  private lift(me: { x: number; y: number; z: number } | null, behind: boolean): void {
    if (!this.map.storeys || behind || this.camera !== this.overhead) {
      lid.value = 1e9;
      return;
    }
    if (!me) return;
    let to = me.z + 2.7;
    for (const p of this.map.layout) {
      const [z, s] = [p.z ?? 0, p.size];
      if (s && z > me.z + 1 && z < to && Math.abs(p.x - me.x) < s.w / 2 && Math.abs(p.y - me.y) < s.d / 2) to = z - 0.02;
    }
    lid.value = lid.value > 1e8 ? to : lid.value + (to - lid.value) * 0.2;
  }
  /** Open a hole in whatever stands between you and your owl. */
  private hole(src: StageSource, world: WorldView): void {
    this.part(src, world);
    const me = src.scene === 'arena' ? world.owls.find((o) => o.slot === this.slotOf(src)) : null;
    const on = me && me.dead <= 0;
    this.lift(on ? me : null, src.camera === 'behind');
    cutaway.uHoleRadius.value = on ? this.lens.scale * 1.25 * this.renderer.getPixelRatio() : 0;
    parting.uHoleRadius.value = LEVELS[this.show].part ? cutaway.uHoleRadius.value : 0;
    crowd.uHoleRadius.value = parting.uHoleRadius.value * 0.72;
    if (!on) {
      cutaway.uHole.value.set(-9999, -9999);
      return;
    }
    const p = this.lens.project(me.x, me.y, me.z + 0.6);
    const k = this.renderer.getPixelRatio();
    cutaway.uHole.value.set(p.x * k, (this.h - p.y) * k);
    this.v.set(me.x, me.z + 0.3, me.y).applyMatrix4(this.camera.matrixWorldInverse);
    cutaway.uHoleDepth.value = this.v.z + 0.42;
    // Whatever is no higher than your feet is not hiding anything.
    footholds.value = me.z + 0.3;
  }

  /* ---------- owls ---------- */

  private actor(slot: number, look: Look): Actor {
    const key = `${look.bird}/${look.color}/${look.hat}`;
    let a = this.actors.get(slot);
    if (a && a.key !== key) {
      // A change of outfit, behind a small amount of smoke.
      const at = a.actor.root.position;
      for (let i = 0; i < 9; i++) this.fx.smoke(at.x + (Math.random() - 0.5) * 0.7, at.z + (Math.random() - 0.5) * 0.7, 0.2 + Math.random(), '#e6dcff', 0.4);
      a.actor.dispose();
      a = undefined;
    }
    if (!a) {
      a = { actor: new Actor(this.lib, look, slot, this.props), key, gone: false };
      this.scene.add(a.actor.root);
      this.actors.set(slot, a);
    }
    return a.actor;
  }
  private forget(keep: ReadonlySet<number>): void {
    for (const [slot, a] of this.actors) if (!keep.has(slot)) {
      a.actor.dispose();
      this.actors.delete(slot);
    }
  }
  /** Whoever is on the way down, and how far away that makes them look. */
  private readonly falling = new Map<number, Drop>();
  /** Who is in the water already, so that it is one splash each. */
  private readonly soaked = new Set<number>();
  /** How much of each owl there is. Usually one. */
  private readonly swollen = new Map<number, number>();
  private blob(i: number, x: number, y: number, up: number, r: number, floor = 0): void {
    const k = r / (1 + up * 0.35);
    this.m.makeScale(k, 1, k).setPosition(x, floor + 0.028, y);
    this.shadows.setMatrixAt(i, this.m);
  }

  private owls(src: StageSource, world: WorldView, dt: number): void {
    const mine = this.slotOf(src);
    const results = src.room?.phase === 'results';
    const winners = new Set(results ? src.room!.players.filter((p) => src.room!.results?.winners.includes(p.id)).map((p) => p.slot) : []);
    const top = Math.max(0, ...world.owls.map((o) => o.score));
    const leaders = world.owls.filter((o) => o.score === top);
    const threats = threatsIn(world);
    let blobs = 0;
    this.marker.visible = this.crown.visible = false;
    for (const o of world.owls) {
      const look = this.lookOf(src, o.slot);
      const a = this.actor(o.slot, look);
      a.distant((this.h * Math.min(devicePixelRatio || 1, 2)) / this.shot!.tall < 62 || this.relief > 1);
      const slot = this.actors.get(o.slot)!;
      if (src.scene === 'lobby' && !this.met.has(o.slot)) {
        // Everybody is new when you arrive yourself. After that, one at a time.
        if (this.met.size && this.time - this.metAt > 1.5) {
          this.doorman.arrival();
          this.fx.slam(o.x, o.y, 0.3, src.calm);
        }
        if (!this.met.size) this.metAt = this.time;
        this.met.add(o.slot);
      }
      const here = o.dead <= 0;
      if (here && slot.gone) a.reset();
      slot.gone = !here;
      a.root.visible = here;
      if (!here) continue;
      const leading = leaders.length === 1 && top > 0 && leaders[0] === o;
      const won = winners.has(o.slot) && !this.finale?.staged;
      const glad = this.finale?.staged ? this.finale.glad(o.slot) : this.cheer(src, o.slot, dt);
      // Not allowed to stop, and it looks just like being happy.
      const around: Surroundings = { threat: nearestThreat(o, threats, world), other: nearestOwl(o, world.owls), leading, won: won || glad || !!o.dancing, calm: src.calm };
      const puffed = this.swollen.get(o.slot) ?? 1;
      this.swollen.set(o.slot, puffed + ((o.big ? BIG.scale : 1) - puffed) * Math.min(1, dt * 9));
      const drop = this.falling.get(o.slot);
      const far = drop?.size ?? 1;
      this.wade(o, drop?.wet ?? 0, dt);
      a.root.scale.setScalar(this.swollen.get(o.slot)! * far);
      // The winner turns to face the room.
      const me = o.slot === mine && (src.scene === 'arena' || src.scene === 'lobby');
      const mirror = me && src.dressing != null;
      const home = src.scene === 'lobby' && src.room && !mirror ? homeOf(o.slot, src.room.players) : null;
      a.home = !!home?.own && Math.hypot(o.x - home.x, o.y - home.y) < 0.5;
      const eye = me ? this.lens.eye : null;
      a.here = eye ? solidness(eye.dist) : 1;
      // Looking down something, you are behind your own eyes.
      if (me && eye && this.chase.down) a.root.visible = false;
      a.veil += ((o.unseen ? (me ? 0.34 : 0) : 1) - a.veil) * Math.min(1, dt * 9);
      a.update(dt, o, around, won ? Math.PI / 4 + Math.sin(this.time * 0.8) * 0.3 : mirror ? Math.PI / 4 + src.dressing! : a.hanging ? home!.face : undefined);
      this.read(a, o, o.slot === mine, dt, src.calm);
      // You can be seen through a shopping cart anyway. It is made of holes.
      a.reveal(me && !results && !o.seated);
      // As thick on the screen from close to as from far away, and gone when you are.
      a.outline(me && !results && !mirror && !drop?.wet, eye ? 0.0066 * Math.min(6, eye.dist) : 0.0034 * this.lens.shot.tall);
      const floor = o.ground ?? 0;
      const up = lifted(o);
      this.fx.low = floor;
      if (!this.falling.has(o.slot) && (!o.unseen || me)) this.blob(blobs++, o.x, o.y, up, a.persona.tall * 0.42 * puffed, floor);
      if (!src.calm) {
        if (o.sidestep) {
          // Nothing to kick up but itself.
          if (Math.random() < dt * 70) this.fx.wake(o.x, o.y, o.z + 0.4);
          if (Math.random() < dt * 22) this.fx.feathers(o.x, o.y, o.z - 0.2, colorHex(look.color), 1, Math.atan2(-o.vy, -o.vx), 1);
        } else if (o.dash && Math.random() < dt * 50) this.fx.dust(o.x, o.y);
        else if (a.footfall && Math.random() < 0.55) this.fx.dust(o.x, o.y, 1, '#6d6896');
        // The faster you were sent, the more of it you leave behind.
        const sent = up > 0.4 && !o.hopping && !o.gliding;
        if (sent && Math.random() < dt * (24 + Math.min(60, Math.hypot(o.vx, o.vy, o.vz ?? 0) * 3))) this.fx.wake(o.x, o.y, o.z + 0.45);
        else if (o.gliding && Math.random() < dt * 9) this.fx.feathers(o.x, o.y, o.z - 0.3, colorHex(look.color), 1, Math.random() * 6, 0.4);
        if ((won || (this.finale?.staged && glad)) && Math.random() < dt * 26) this.confetti(o.x, o.y);
        if (this.finale?.staged) this.misery(a, o, world.owls.length, dt);
      }
      if (a.crying > 0 && Math.random() < dt * 26) this.fx.tears(o.x, o.y, o.z + a.persona.tall * 0.72, a.root.rotation.y);
      if (o.hp !== null && o.hp < HEALTH * 0.3 && Math.random() < dt * 2) this.fx.feathers(o.x, o.y, o.z, colorHex(look.color), 1, Math.random() * 6, 1);
      if (leading && !results && !o.unseen) {
        this.crown.visible = true;
        this.crown.position.set(o.x, o.z + a.persona.tall * puffed + 0.34 + (look.hat !== 'none' ? 0.26 : 0) + Math.sin(this.time * 3) * 0.04, o.y);
        this.crown.rotation.y = this.time * 1.3;
      }
      if (me && !results && !mirror && !(eye && this.chase.down)) {
        this.marker.visible = true;
        this.marker.position.set(o.x, floor + 0.035, o.y);
        this.arrow.visible = o.combat && (src.scene === 'arena' || !!o.weapon);
        this.dots.visible = o.combat && !!o.weapon;
        this.arrow.rotation.y = this.dots.rotation.y = -o.aim;
      }
    }
    this.fx.low = 0;
    if (world.things) this.blob(blobs++, DOOR_AT.x, DOOR_AT.y, 0, 0.86);
    this.shadows.count = blobs;
    this.shadows.instanceMatrix.needsUpdate = true;
    const here = new Set(world.owls.map((o) => o.slot));
    this.forget(here);
    for (const slot of this.met) if (!here.has(slot)) this.met.delete(slot);
  }
  /** Saying you are ready deserves a moment. */
  private cheer(src: StageSource, slot: number, dt: number): boolean {
    const p = src.scene === 'lobby' ? src.room?.players.find((q) => q.slot === slot) : null;
    if (!p) return false;
    if (p.ready && this.wasReady.get(p.id) === false) this.hops.set(p.id, 1.1);
    this.wasReady.set(p.id, p.ready);
    const left = Math.max(0, (this.hops.get(p.id) ?? 0) - dt);
    this.hops.set(p.id, left);
    return left > 0;
  }
  /** Put an owl's bangs, stars and paperwork on screen. */
  private read(a: Actor, o: OwlView, me: boolean, dt: number, calm: boolean): void {
    const { fx } = this;
    for (const c of a.cues.splice(0)) {
      if (c.k === 'slam' || c.k === 'thump') {
        const k = c.k === 'slam' ? c.n : c.n * 0.45;
        fx.slam(o.x, o.y, k, calm);
        if (this.lens.sees(o.x, o.y, 0, 60)) sfx.thud(k, me);
        if (c.k === 'slam') fx.feathers(o.x, o.y, o.z + 0.1, colorHex(a.look.color), Math.round(3 + k * 5), Math.random() * 6, 5);
        fx.kick(k * (me ? 0.6 : 0.16));
        if (me && c.k === 'slam') this.shove(Math.PI / 4, k * 0.4);
      } else if (c.k === 'skid') {
        if (!calm && Math.random() < 0.8) fx.dust(o.x, o.y, Math.round(1 + c.n * 2));
      } else if (c.k === 'flap') {
        // Pushed down on the air, and left some of themselves in it.
        if (!calm) fx.feathers(o.x, o.y, o.z + 0.2, colorHex(a.look.color), 4, Math.random() * 6, 1.6);
        if (!calm) for (let i = 0; i < 3; i++) fx.smoke(o.x, o.y, o.z + 0.05, '#e8e4ff', 0.3);
        if (!me && this.lens.sees(o.x, o.y, 0, 60)) sfx.flap(false);
      } else if (c.k === 'stars') a.dazed = 1.2;
      else if (c.k === 'papers') {
        if (c.n >= 1 || Math.random() < c.n * 3) fx.papers(o.x, o.y, o.z + 0.7, c.n >= 1 ? 9 : 1);
      } else if (c.k === 'sweat') fx.drops(o.x, o.y, o.z + a.persona.tall * 0.8, 1, 2);
      else for (let i = 0; i < 8; i++) fx.smoke(o.x, o.y, o.z + 0.6, '#d9d2f2', 0.42);
    }
    a.dazed = Math.max(0, a.dazed - dt);
    if (a.dazed > 0 && lifted(o) < 0.3) fx.daze(o.x, o.y, o.z + a.persona.tall * 0.95 + 0.18, this.time + o.slot, Math.min(1, a.dazed * 4));
  }
  private confetti(x: number, y: number): void {
    const cols = ['#ff5d8f', '#ffc857', '#6ff2cf', '#5fb8ff', '#b56bff'];
    this.fx.emit('feather', x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 3, 3, { vz: -0.4, g: 1.6, drag: 1.4, sway: 0.8, bounce: 0, life: 2.4, size: 0.45, color: cols[Math.floor(Math.random() * cols.length)]! });
  }
  private lookOf(src: StageSource, slot: number): Look {
    if (src.scene === 'title') return this.demo.looks[slot % this.demo.looks.length]!;
    return src.room?.players.find((p) => p.slot === slot)?.look ?? { color: 'slate', hat: 'none', bird: 'mochi' };
  }

  /** Waiting outside: blows land, and mean nothing. */
  private idle = false;
  private reset(): void {
    this.fx.clear();
    this.fame.clear();
    this.recoil.clear();
    this.warp.clear();
    this.doom.clear();
    this.pause = 0;
    this.street.reset();
    this.overlay.clear();
    this.forget(new Set());
    for (const d of this.demises) d.dispose();
    this.demises = [];
  }

  /* ---------- reactions ---------- */

  /** From behind you, you aim with the middle of the picture. That is not quite where you are standing, so it is worked out from what is there. */
  aimAhead(from: { x: number; y: number; z?: number }): number {
    const { eye } = this.lens;
    if (!eye) return gaze.yaw;
    const [c, s, cp, sp] = [Math.cos(eye.yaw), Math.sin(eye.yaw), Math.cos(eye.pitch), Math.sin(eye.pitch)];
    let far = eye.dist + 9;
    let near = 1.1;
    for (const o of this.source().world().owls) {
      if (o.dead > 0 || Math.hypot(o.x - from.x, o.y - from.y) < 0.05) continue;
      const [dx, dy, dz] = [o.x - eye.x, o.y - eye.y, o.z + 0.6 - eye.z];
      const t = dx * c * cp + dy * s * cp - dz * sp;
      if (t < eye.dist * 0.8 || t > 26) continue;
      const off = Math.hypot(dx - c * cp * t, dy - s * cp * t, (dz + sp * t) * 0.6);
      if (off < near) [near, far] = [off, t];
    }
    return Math.atan2(eye.y + s * cp * far - from.y, eye.x + c * cp * far - from.x);
  }
  aimAt(clientX: number, clientY: number, from: { x: number; y: number; z?: number }): number {
    const r = this.canvas.getBoundingClientRect();
    // Aim at chest height, where the weapon is, not at the pavement.
    const p = this.lens.unproject(clientX - r.left, clientY - r.top, 0.55 + (from.z ?? 0));
    return Math.atan2(p.y - from.y, p.x - from.x);
  }

  onEvents(events: RoundEvent[], src: StageSource): void {
    this.idle = src.scene === 'lobby';
    this.play(events, src.world(), (slot) => this.lookOf(src, slot), src.scene === 'tv' ? -2 : this.slotOf(src), src.calm);
  }

  /** `mine` is your slot, -1 when nobody is you, or -2 on a TV, where everybody counts. */
  private play(events: RoundEvent[], world: WorldView, look: (slot: number) => Look, mine: number, calm: boolean): void {
    const { fx, overlay } = this;
    const at = (slot: number) => world.owls.find((o) => o.slot === slot);
    const act = (slot: number) => this.actors.get(slot)?.actor;
    const { signals } = this.street.extras;
    /** Whoever something better is being said about, just now. */
    const named = new Set(events.flatMap((e) => (e.k === 'act' && e.o !== undefined && e.s === 'scoop' ? [e.o] : [])));
    const quiet = chorus(events, this.map.id, at(mine));
    for (const e of events) {
      signals.hear(e, world.owls);
      // Everything this event leaves on a floor goes on the floor it happened on.
      const who = 'p' in e && e.p !== undefined ? at(e.p) : undefined;
      fx.low = 'z' in e && (e.k === 'boom' || e.k === 'fx' || e.k === 'break') ? (e.z ?? 0) / 100 : e.k === 'hit' || e.k === 'slip' || e.k === 'back' || e.k === 'capture' ? (who?.ground ?? 0) : 0;
      switch (e.k) {
        case 'window': {
          const [x, y] = [e.x / 100, e.y / 100];
          this.neighbours.hear(x, y, true);
          if (!e.s) overlay.speak(UPSTAIRS[Math.floor(Math.random() * UPSTAIRS.length)]!, x, y, 3.3, 1.5);
          else fx.dust(x, y, 3);
          break;
        }
        case 'stuck':
          fx.pow(e.x / 100, e.y / 100, e.z / 100 + 0.2, 0.6, '#ff5545');
          break;
        case 'snap':
          if (e.why !== SNAP_WHYS.indexOf('missed')) for (let i = 0; i < 4; i++) fx.smoke(e.x / 100, e.y / 100, e.z / 100, '#fff1dc', 0.26);
          break;
        case 'jet':
          if (e.p === mine) fx.kick(0.08 + 0.14 * (e.n / 100));
          break;
        case 'blare': {
          const o = at(e.p);
          if (e.p === mine) {
            fx.kick(0.35);
            this.recoil.fire(FEEL.mic.view);
          }
          // It is only air. It is a great deal of it.
          if (o && (e.p === mine || mine < 0)) for (const d of [0.6, 2.2]) this.warp.push(o.x + Math.cos(e.a / 100) * d, o.y + Math.sin(e.a / 100) * d, o.z + 0.8, 2.2 + d * 0.8, FEEL.mic.wave * (1 - d * 0.2), 0.3 + d * 0.06);
          break;
        }
        case 'act': {
          const g = actLook(e);
          const o = at(e.p);
          // Where the owl is drawn, if it is about an owl. The server is a moment ahead.
          const [x, y, z] = o && Math.hypot(o.x - e.x / 100, o.y - e.y / 100) < 2.5 ? [o.x, o.y, o.z] : [e.x / 100, e.y / 100, e.z / 100];
          const own = e.p === mine || e.o === mine || mine === -2;
          const me = at(mine);
          const near = own ? 1 : me ? Math.max(0, 1 - Math.hypot(me.x - x, me.y - y) / 11) : 0.5;
          if (g.word && (own || (!g.own && near > 0.25))) overlay.say(g.word, x, y, z + (e.o === undefined ? 0.5 : 0.8), g.color, (g.size ?? 0.6) * (own ? 1 : 0.72));
          fx.low = o?.ground !== undefined && (o.aboard ?? -1) < 0 ? o.ground : z;
          if (g.ring) fx.ring(x, y, g.ring, g.color, 0.34, z + 0.6);
          if (g.sparks && !calm) fx.sparks(x, y, z + 0.8, g.sparks, g.color, 5);
          if (g.dust) fx.dust(x, y, calm ? 2 : g.dust);
          if (g.kick) fx.kick(g.kick * (own ? 1 : near * 0.4));
          this.fame.hear(e, o, this.hands, mine === -2 ? e.p : mine, calm);
          const by = weaponFromCode(e.w);
          if (by && GOES_OFF.has(e.s)) {
            if (by !== 'gunship') act(e.p)?.fired(by);
            if (e.p === mine) {
              if (by === 'gunship') overlay.sights.round();
              else overlay.sights.fired(by);
              this.recoil.fire(FEEL[by].view);
            }
          }
          if (by === 'maul' && e.s === 'slam' && e.p === mine) {
            // The ground counts as hitting something.
            this.recoil.fire(FEEL.maul.view);
            this.stop(45, calm, mine);
          }
          if (by === 'zerohour') {
            if (e.s === 'toll') this.doom.toll(e.n ?? 0, x, y, z, e.p === mine, calm);
            else if (e.s === 'lapse') this.doom.lapse();
            else if (e.s === 'last') this.doom.blow(e.x / 100, e.y / 100, e.z / 100, this.map, calm);
          }
          // Let it land. The street can be funny about it in a moment.
          if (e.s === 'slam' || e.s === 'beam') overlay.hold(0.55, false);
          if (e.s === 'beam') {
            if (e.p === mine) {
              this.glare = Math.max(this.glare, 0.1);
              this.stop(35, calm, mine);
            }
          }
          if (e.s === 'last') {
            this.glare = Math.max(this.glare, 0.5);
            // The street has jokes about being blown through a wall. Not now.
            overlay.hold(2.6);
          }
          if (e.s === 'breath' || e.s === 'nip') this.street.bray(e.x / 100, e.y / 100);
          if ((e.s === 'return' || e.s === 'post') && !calm) fx.papers(x, y, z + 1, 8);
          if (e.s === 'leave' && !calm) fx.feathers(x, y, z + 0.4, '#fbf7f0', 9, 0, 2.4);
          if (e.s === 'crash' && !calm) fx.debris(x, y, z + 0.8, ['#9be06a', '#e0a04a', '#ff5d98', '#fff1dc'], 5, 0.4);
          break;
        }
        case 'grab': {
          const o = at(e.p);
          if (o) this.street.collect(e.id, { slot: e.p, x: o.x, y: o.y, z: o.z });
          if (o && (e.p === mine || mine === -2)) overlay.say(`+${e.v}`, o.x, o.y, o.z, e.v > 1 ? '#d9a5ff' : '#ffd45c');
          act(e.p)?.brain.onGrab();
          break;
        }
        case 'ate': {
          const [x, y, z] = [e.x / 100, e.y / 100, e.z / 100];
          const o = at(e.p);
          fx.sparks(x, y, z + 0.7, calm ? 6 : 8 + e.s * 26, '#9ff7de', 3 + e.s * 3);
          fx.ring(x, y, 1.3 + e.s * 1.6, '#6ff2cf', 0.45);
          if (o) overlay.say(`+${e.d}`, o.x, o.y, o.z + 0.3, '#6ff2cf', e.p === mine ? 0.72 : 0.46);
          act(e.p)?.brain.onGrab();
          break;
        }
        case 'capture': {
          const [x, y] = [e.x / 100, e.y / 100];
          const c = colorHex(look(e.p).color);
          this.street.award(x, y, e.v, e.p, fx.low);
          fx.ring(x, y, 3.4, c, 0.6);
          fx.pow(x, y, fx.low + 1.3, 1.5, e.v >= 10 ? '#ffd45c' : '#5fd6ff');
          fx.sparks(x, y, fx.low + 1.2, calm ? 8 : 34, '#fff0b0', 7);
          if (!calm) for (let i = 0; i < 26; i++) this.confetti(x, y);
          fx.kick(e.p === mine ? 0.6 : 0.3);
          const o = at(e.p);
          if (o) overlay.say(`+${e.v}`, o.x, o.y, o.z + 0.4, e.v >= 10 ? '#ffd45c' : '#8fe8ff', 0.75);
          act(e.p)?.brain.onGrab();
          break;
        }
        case 'bump':
        case 'taxi': {
          // Classic's hits. Mayhem reports its own through 'hit'.
          const o = at(e.p);
          if (!o) break;
          const [kind, amount, force]: [DamageKind, number, number] = e.k === 'taxi' ? ['vehicle', 45, 13] : ['slap', 14, 8];
          fx.hit(kind, o.x, o.y, 0, amount, o.a, force, colorHex(look(e.p).color), calm);
          act(e.p)?.onHit(amount, force, kind, o.a);
          if (e.lost && (e.p === mine || mine === -2)) overlay.say(`-${e.lost}`, o.x, o.y, 0, '#ff6b7d');
          if (e.p === mine || (e.k === 'bump' && e.by === mine)) {
            fx.kick(e.k === 'taxi' ? 1 : 0.6);
            overlay.shout(kind, o.x, o.y, 0, 0.7);
          }
          break;
        }
        case 'swing': {
          const w = weaponFromCode(e.w);
          if (w) act(e.p)?.brain.onSwing(w);
          if (w === 'maul' || (w && HOLDS[w]?.lob)) act(e.p)?.fired(w);
          break;
        }
        case 'toss':
          act(e.p)?.released();
          if (e.p === mine && e.w) this.recoil.fire(FEEL[weaponFromCode(e.w)!].view);
          act(e.p)?.brain.onToss();
          break;
        case 'hit': {
          const [x, y, z, a, f] = [e.x / 100, e.y / 100, e.z / 100, e.a / 100, e.f / 100];
          const kind = e.m as DamageKind;
          const near = e.p === mine || e.by === mine;
          if (e.g) this.fame.soak(e.p, a, e.g, calm);
          if (e.by === mine && e.p !== mine && (at(mine)?.calling || aimed(at(mine)?.weapon))) overlay.sights.landed(!!e.c || e.d >= 90);
          fx.hit(kind, x, y, z, e.d, a, f, colorHex(look(e.p).color), calm, near || mine < 0, e.p === mine, e.w !== undefined || (kind === 'object' && this.fame.sentBy(e.by)));
          if (e.w !== undefined) this.fame.land(e, calm);
          act(e.p)?.onHit(e.d, f, e.m, a, e.w !== undefined);
          // It was the shield that got hit. It has its own way of showing it.
          if (e.g && e.g >= e.d * 0.9) act(e.p)?.shrug();
          const swung = kind === 'slap' || kind === 'clang' || kind === 'crack';
          if (swung && e.by >= 0 && e.by !== e.p) act(e.by)?.onConnect(f);
          fx.kick(Math.min(1, (e.d / 48) * (near ? 1 : 0.2)));
          if (e.by === mine && e.p !== mine && !this.idle) {
            const f2 = e.w !== undefined ? weaponFromCode(e.w) : (at(mine)?.weapon ?? null);
            const { pause } = f2 ? FEEL[f2] : PLAIN;
            this.stop(e.c ? pause.crit : pause.hit * Math.min(1, 0.4 + e.d / 60), calm, mine);
            // It comes back up the handle. Guns have already done their kicking, and the bat is as it was.
            if (swung && f2 && f2 !== 'bat' && e.w === undefined) this.recoil.fire(FEEL[f2].view, Math.min(1.1, 0.45 + e.d / 70));
          }
          if (near) this.shove(a, Math.min(1, 0.12 + e.d / 60) * (e.p === mine ? 1 : 0.75));
          if (kind === 'wall' && e.d > 9 && !calm) fx.slam(x, y, Math.min(1, e.d / 26), calm);
          // Numbers are for the two people involved, and only when they count.
          if (near && !this.idle && e.by !== e.p) overlay.grudges.hit(e.p === mine ? e.by : e.p);
          if ((near || mine === -2) && !this.idle) overlay.tally.add(e.p, e.p === mine, e.d, x, y, z, !!e.c);
          if (near && e.by !== e.p && e.by >= 0) this.fought = 0;
          if (e.w !== undefined || (kind === 'object' && this.fame.sentBy(e.by))) {
            // A number says enough.
          } else if (kind === 'crack' && f > 24 && (near || mine < 0)) {
            // Out of the park.
            overlay.say('HOME RUN', x, y, z + 1.4, '#ffd23f', 0.85);
            fx.ring(x, y, 2.6, '#fff1c9', 0.3, z + 0.8);
            if (!calm) fx.sparks(x, y, z + 0.8, 24, '#fff6cf', 9);
          } else if (!named.has(e.p) && ((near && e.d >= 13) || (mine < 0 && e.d >= 30))) overlay.shout(kind, x, y, z, Math.min(1, e.d / 60));
          if (e.p === mine && e.d > 0) overlay.hurt(a, e.d);
          break;
        }
        case 'door': {
          this.doorman.door(e.s);
          if (!e.s) break;
          fx.slam(DOOR_AT.x, DOOR_AT.y + 0.7, 0.55, calm);
          fx.kick(e.p === mine ? 0.8 : 0.3);
          break;
        }
        case 'boom': {
          const [x, y, r] = [e.x / 100, e.y / 100, e.r / 100];
          this.doorman.bang(x, y, 1);
          fx.boom(x, y, r, calm);
          this.fame.bang(THING_KINDS[e.t] ?? '', x, y, fx.low, r, calm);
          this.neighbours.hear(x, y, true);
          this.interiors.bang(x, y);
          const me = at(mine);
          const d = me ? Math.hypot(me.x - x, me.y - y) : 6;
          fx.kick(Math.max(0.16, 1.15 - d * 0.11));
          this.warp.push(x, y, fx.low + 0.6, r * 2.6, 0.75, 0.42);
          if (me) {
            const from = Math.atan2(y - me.y, x - me.x) - gaze.yaw;
            this.recoil.blast(Math.max(0, 1.2 - d * 0.12), -Math.sin(from));
          }
          if (this.glare < 0.02) this.glare = Math.max(0, 0.24 - d * 0.035);
          this.shove(me ? Math.atan2(me.y - y, me.x - x) : Math.PI / 4, Math.max(0.1, 1.15 - d * 0.13));
          // A thing that goes off like that does not need a caption.
          if (serious(THING_KINDS[e.t] ?? '')) overlay.hold(0.7);
          else if (this.lens.sees(x, y, fx.low + 0.5, 40)) overlay.shout('blast', x, y, fx.low + 1.2, 1.9);
          break;
        }
        case 'van': {
          const [x, y] = [e.x / 100, e.y / 100];
          if (e.s === VAN_PHASE.stopped) {
            fx.dust(x + 1.6, y, 8);
            fx.dust(x - 1.6, y, 8);
            fx.smoke(x, y, 1.4, '#c9c4e6', 0.7);
            fx.kick(0.22);
          } else if (e.s === VAN_PHASE.leaving) fx.dust(x, y, 14, '#c9c4e6');
          break;
        }
        case 'gig': {
          this.street.hear(e);
          const g = quiet.has(e) ? null : gigLook(e);
          if (!g) break;
          const [x, y, z] = [e.x / 100, e.y / 100, e.z / 100];
          const me = at(mine);
          const near = me ? Math.max(0, 1 - Math.hypot(me.x - x, me.y - y) / 12) : 0.4;
          if (near > 0 || g.size > 0.8) overlay.say(g.text, x, y, z + 1.4, g.color, g.size);
          if (g.ring) fx.ring(x, y, g.ring, g.color, 0.5, z + 0.08);
          if (g.kick && !calm) fx.kick(g.kick * near);
          if (g.sparks) fx.sparks(x, y, z + 1, calm ? g.sparks / 3 : g.sparks, g.color, 6);
          if (g.confetti && !calm) for (let i = 0; i < 30; i++) fx.debris(x, y, 2, ['#ff5d98', '#5fb8ff', '#ffd23f', '#6ff2cf'], 6, 0.5);
          if (e.id === 'bass' && e.s === 1) for (const r of [2, 4]) fx.ring(x, y, r, g.color, 0.35, 0.08);
          if (e.id === 'weir') fx.drops(x, y, z, 34, 6);
          if (e.id === 'splash') fx.drops(x, y, z, 14 + (e.n ?? 0) / 2, 5 + (e.n ?? 0) / 25);
          break;
        }
        case 'show':
          this.spectacular(e, at(mine), calm);
          break;
        case 'duck': {
          const [x, y] = [e.x / 100, e.y / 100];
          this.street.mascot?.stir(e.s);
          if (e.s !== DUCK_PHASE.land) {
            fx.sparks(x, 0.1, 4.2, e.s === DUCK_PHASE.creak ? 8 : 26, '#ffdf8a', 5);
            if (e.s === DUCK_PHASE.fall) fx.kick(0.3);
            break;
          }
          // Four metres of duck, from the third floor.
          fx.slam(x, y, 1.7, calm);
          fx.ring(x, y, 5.4, '#ffe2b0', 0.5);
          fx.pow(x, y, 0.8, 1.7, '#ffd23f');
          if (!calm) for (let i = 0; i < 26; i++) fx.debris(x + Math.cos(i) * 0.9, y + Math.sin(i) * 0.9, 0.2, ['#8f88b8', '#6a6496', '#ffcb45'], 8, 0.9);
          this.neighbours.hear(x, y, true);
          fx.kick(1.1);
          break;
        }
        case 'clank': {
          const kind = THING_KINDS[e.t];
          if (kind === 'statue' && e.f > 300) {
            const o = at(mine);
            fx.dust(e.x / 100, e.y / 100, 7);
            fx.ring(e.x / 100, e.y / 100, 1.2 + e.f / 700, '#ffe9b8', 0.3);
            fx.kick(Math.max(0, Math.min(0.6, e.f / 1500) - (o ? Math.hypot(o.x - e.x / 100, o.y - e.y / 100) * 0.03 : 0.1)));
            break;
          }
          if (calm || e.f <= 600) break;
          for (let i = 0; i < Math.min(4, Math.round(e.f / 500)); i++) {
            if (kind === 'pan') fx.sparks(e.x / 100, e.y / 100, e.z / 100 + 0.3, 2, '#fff6cf', 3);
            else fx.dust(e.x / 100, e.y / 100);
          }
          break;
        }
        case 'break':
          this.street.smash(THING_KINDS[e.t]!, e.x / 100, e.y / 100, e.z / 100, e.a / 100);
          fx.kick(THING_KINDS[e.t] === 'van' ? 0.65 : 0.2);
          if (THING_KINDS[e.t] === 'van') overlay.say('CRACKED IT', e.x / 100, e.y / 100, 2.4, '#ffd23f', 0.8);
          break;
        case 'spray':
          fx.drops(e.x / 100, e.y / 100, 0.4, 16, 4);
          break;
        case 'slip': {
          const o = at(e.p);
          if (o && (e.p === mine || mine < 0)) overlay.say('WHOOPS', o.x, o.y, o.z + 0.6, '#ffd23f');
          const a = act(e.p);
          if (a && o) {
            if (!calm) a.perform('slip', 1, Math.atan2(Math.sin(Math.atan2(o.vx, o.vy) - a.root.rotation.y), Math.cos(Math.atan2(o.vx, o.vy) - a.root.rotation.y)));
            fx.dust(o.x, o.y, 4, '#ffe48a');
          }
          break;
        }
        case 'taunt':
          act(e.p)?.brain.onTaunt();
          break;
        case 'back': {
          const o = at(e.p);
          act(e.p)?.brain.onRespawn();
          if (o) fx.ring(o.x, o.y, 1.2, '#6ff2cf', 0.5);
          break;
        }
        case 'fx':
          if (e.id === 'skid') fx.dust(e.x / 100, e.y / 100, 5);
          else if (this.antics(e.id, e.x / 100, e.y / 100, at(mine), calm)) break;
          else for (let i = 0; i < 8; i++) fx.smoke(e.x / 100, e.y / 100, fx.low + 0.3, e.id === 'steam' ? '#e6efff' : '#8f8ac0');
          break;
        case 'kill':
          this.die(e, look(e.p), e.p === mine, calm, world);
          if ((e.by === mine || mine === -2) && e.p !== mine) overlay.tally.finish(e.p);
          if (e.by === mine && e.p !== mine) this.stop((e.what in FEEL ? FEEL[e.what as WeaponId] : PLAIN).pause.out, calm, mine);
          break;
        default:
      }
    }
    fx.low = 0;
  }

  /** One of the big ones: said, begun, done again, or over. */
  private spectacular(e: Extract<RoundEvent, { k: 'show' }>, me: OwlView | undefined, calm: boolean): void {
    const { fx, overlay } = this;
    const [x, y, z] = [e.x / 100, e.y / 100, e.z / 100];
    const near = me ? Math.max(0, 1 - Math.hypot(me.x - x, me.y - y) / 14) : 0.5;
    if (e.id === 'slipper' && e.s === 2) {
      fx.low = z;
      fx.slam(x, y, 2.3, calm);
      fx.crack(x, y, 2.6);
      for (const [r, life] of [[3.2, 0.35], [5.6, 0.55]] as const) fx.ring(x, y, r, '#ffd1e4', life);
      for (let i = 0; i < (calm ? 8 : 26); i++) fx.dust(x + Math.cos(i) * 2.2, y + Math.sin(i) * 2.2, 1, '#cfc4e6');
      if (!calm) for (let i = 0; i < 12; i++) fx.debris(x + Math.cos(i) * 1.6, y + Math.sin(i) * 1.6, z + 0.2, ['#8f88b8', '#6a6496', '#ff9ec8'], 7, 0.8);
      overlay.say(['WHAP', 'SLAP', 'THWACK'][Math.floor(Math.random() * 3)]!, x, y, z + 1.6, '#ff9ec8', 1.15);
      if (!calm) fx.kick(0.35 + 0.9 * near);
      fx.low = 0;
    } else if (e.id === 'pigeons' && e.s === 2) {
      fx.low = z;
      for (let i = 0; i < (e.n ? 14 : 7); i++) fx.dust(x, y, 1, '#8fae7a');
      fx.ring(x, y, e.n ? 1.8 : 0.9, '#b9ff5a', 0.4);
      if (e.n) {
        overlay.say('COO', x, y, z + 1.6, '#b9ff5a', 1);
        fx.kick(0.4 * near);
      }
      fx.low = 0;
    } else if (e.id === 'laser' && e.s === 1) {
      fx.ring(x, y, 3, '#ffffff', 0.4);
      if (!calm) {
        fx.kick(0.6 * near);
        this.glare = Math.max(this.glare, 0.5 * near);
      }
    } else if (e.id === 'geese' && e.s > 0 && e.s < 3) overlay.say('HONK', x, y, 3, '#ffffff', 0.8);
  }

  /** The small print of the night. Returns whether it knew what that was. */
  private antics(id: string, x: number, y: number, me: OwlView | undefined, calm: boolean): boolean {
    const { fx, overlay } = this;
    const near = me ? Math.max(0, 1 - Math.hypot(me.x - x, me.y - y) / 7) : 0.3;
    switch (id) {
      case 'clash':
        fx.sparks(x, y, fx.low + 0.9, calm ? 6 : 26, '#fff6cf', 7);
        fx.ring(x, y, 1.6, '#ffffff', 0.25, 0.8);
        fx.kick(0.5 * near);
        if (near > 0) overlay.say('CLASH', x, y, 0.5, '#fff6cf', 0.6);
        return true;
      case 'boink':
        return true;
      case 'eyes':
      case 'balloons':
      case 'disco':
        fx.sparks(x, y, fx.low + 0.55, calm ? 3 : 9, id === 'disco' ? '#ff5d98' : '#6ff2cf', 3);
        return true;
      case 'yolk':
        // Sunny side up.
        fx.mark(x, y, 1.05, '#fff8ea', 0.85);
        fx.mark(x + 0.1, y + 0.06, 0.45, '#ffb52e', 0.95);
        for (let i = 0; i < (calm ? 4 : 12); i++) fx.emit('drop', x, y, fx.low + 0.3, { color: i % 3 ? '#fff3d6' : '#ffb52e', vx: Math.cos(i * 0.9) * 5, vy: Math.sin(i * 0.9) * 5, vz: 5, size: 0.12, life: 0.6 });
        return true;
      case 'crumble':
        for (let i = 0; i < 6; i++) fx.smoke(x, y, fx.low + 0.4, '#8fae7a', 0.35);
        fx.feathers(x, y, fx.low + 0.5, '#6d7592', 8);
        return true;
      case 'party':
        fx.ring(x, y, 3.4, '#ffd45c', 0.55);
        overlay.say('YOU SHOULD NOT HAVE', x, y, fx.low + 1.8, '#ffd45c', 0.8);
        for (let i = 0; i < (calm ? 8 : 34); i++) fx.debris(x, y, fx.low + 1, ['#ff5d98', '#5fb8ff', '#ffd23f', '#6ff2cf'], 8, 0.5);
        fx.kick(0.5 * near);
        return true;
      case 'boing':
        fx.ring(x, y, 1.3, '#ff8ab8', 0.3);
        if (near > 0.35) overlay.say('BOING', x, y, fx.low + 0.8, '#ff8ab8', 0.5);
        return true;
      case 'pop':
        for (let i = 0; i < 14; i++) fx.debris(x, y, 3.6, ['#ff5d98', '#5fb8ff', '#ffd23f'], 4, 0.5);
        if (near > 0) overlay.say('POP', x, y, 2.4, '#ff8ab8', 0.55);
        return true;
      case 'grow':
        fx.ring(x, y, 3.4, '#8dffb0', 0.5);
        fx.pow(x, y, 0.8, 1.5, '#8dffb0');
        fx.kick(0.6 * near);
        overlay.say('UH OH', x, y, 1.8, '#8dffb0', 0.8);
        return true;
      case 'shrink':
        for (let i = 0; i < 9; i++) fx.smoke(x, y, 0.9, '#8dffb0', 0.5);
        if (near > 0) overlay.say('oh', x, y, 0.4, '#8dffb0', 0.3);
        return true;
      case 'over':
        for (let i = 0; i < 10; i++) fx.smoke(x, y, fx.low + 0.4, '#c9d5ff', 0.5);
        fx.kick(0.4 * near);
        if (near > 0) overlay.say('BYE', x, y, fx.low + 0.8, '#fff6cf', 0.8);
        return true;
      case 'gulp':
        fx.ring(x, y, 1.1, '#8a93bb', 0.3);
        if (near > 0) overlay.say('GLUG', x, y, 0, '#8fe8ff', 0.5);
        return true;
      case 'flop':
        fx.slam(x, y, 1.15, calm);
        fx.ring(x, y, 2.6, '#ffe2b0', 0.35);
        fx.kick(0.7 * near);
        if (near > 0) overlay.say('FLOP', x, y, fx.low + 0.4, '#ffd23f', 0.65);
        return true;
      case 'plop':
        // Off a kerb. Nobody is going to talk about this one.
        fx.slam(x, y, 0.35, calm);
        if (near > 0.4) overlay.say('plop', x, y, fx.low, '#ffe2b0', 0.32);
        return true;
      case 'alarm':
        fx.ring(x, y, 1.9, '#ff9a45', 0.35, 0.6);
        return true;
      default:
        return false;
    }
  }

  /** In, and then under. */
  private wade(o: OwlView, wet: number, dt: number): void {
    const { fx } = this;
    if (!wet) return void this.soaked.delete(o.slot);
    fx.low = -depthOf(this.map.id) + 0.06;
    if (!this.soaked.has(o.slot)) {
      this.soaked.add(o.slot);
      fx.drops(o.x, o.y, 0.1, 34, 7);
      for (const [r, life] of [[1.5, 0.5], [2.9, 0.9]] as const) fx.ring(o.x, o.y, r, '#d8f1ff', life);
      this.overlay.say('SPLOOSH', o.x, o.y, fx.low + 1.2, '#8fe8ff', 0.8);
    } else if (Math.random() < dt * 9) {
      fx.drops(o.x, o.y, 0.05, wet < 12 ? 3 : 1, 2.4);
      if (Math.random() < 0.4) fx.ring(o.x, o.y, 0.9, '#bfe4ff', 0.6);
    }
    fx.low = 0;
  }
  /** The far end of a long way down: a small puff, or a ring on the water. */
  private bottom(x: number, y: number): void {
    const { fx } = this;
    fx.low = -depthOf(this.map.id) + 0.15;
    if (isSea(this.map.id)) fx.ring(x, y, 1.6, '#bfe4ff', 0.9);
    else {
      for (let i = 0; i < 7; i++) fx.smoke(x, y, 0.5, '#e8e2ff', 0.9);
      fx.ring(x, y, 1.1, '#ffffff', 0.5);
    }
    fx.low = 0;
  }
  private die(e: KillEvent, look: Look, me: boolean, calm: boolean, world: WorldView): void {
    // Everybody has been watching that one for some time already.
    if (e.what === 'edge' || e.what === 'pit') return this.bottom(e.x / 100, e.y / 100);
    const a = e.a / 100;
    const x = Math.max(-0.5, Math.min(this.map.w + 0.8, e.x / 100));
    const y = Math.max(-0.5, Math.min(this.map.d + 0.8, e.y / 100));
    const z = Math.max(0, e.z / 100);
    // Marked out of ten for distance and for how many things had to go wrong.
    const merit = 3.4 + Math.min(4, e.n * 0.95) + Math.min(3, e.f / 800);
    if (merit > 7.6 && !calm) this.neighbours.judge(x, y, merit, (nx, ny, nz) => this.lens.sees(nx, ny, nz, -40));
    else this.neighbours.hear(x, y, false);
    // Hitting the camera is only funny to the person who did it. Everyone else sees a window.
    const anim = e.anim !== 'lens' ? e.anim : calm ? 'horizon' : me ? 'lens' : 'pane';
    // It was a bin, but it was not the bin's idea.
    const what = !serious(e.what) && e.by >= 0 && e.by !== e.p && this.fame.sentBy(e.by) ? 'graviton' : e.what;
    this.fx.feathers(x, y, z, colorHex(look.color), calm ? 4 : me ? 14 : 9, a, e.f / 100);
    const yaw = this.actors.get(e.p)?.actor.root.rotation.y ?? facing(a);
    this.demises.push(new Demise({
      lib: this.lib, look, prop: this.props, fx: this.fx, parent: this.scene, film: filmFor(anim, look.bird, e.seed, what), x, y, z, dx: Math.cos(a), dy: Math.sin(a), yaw, seed: e.seed, calm,
      ground: { floor: (gx, gy, gz) => world.floorAt?.(gx, gy, gz) ?? 0, solid: (gx, gy, gz) => world.solidAt?.(gx, gz, gy) ?? false },
      glass: () => {
        const p = this.lens.unproject(this.w / 2, this.h * 0.62, 9);
        const { tall } = this.lens.shot;
        return { ...p, z: 9, k: tall * 0.2, w: (tall * this.w) / this.h, h: tall / Math.cos(ELEVATION) };
      },
    }));
    if (this.demises.length > MAX_DEMISES) this.demises.shift()!.dispose();
  }
}

/** Night, with a few stars, behind a street that floats in it. */
function backdrop(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 576;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 576);
  sky.addColorStop(0, '#191a44');
  sky.addColorStop(0.55, '#2a2560');
  sky.addColorStop(1, '#141433');
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 576);
  let n = 7;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#c9d5ff';
  for (let i = 0; i < 130; i++) {
    g.globalAlpha = 0.12 + rnd() * 0.45;
    const r = 0.5 + rnd() * 0.8;
    g.fillRect(rnd() * 1024, rnd() * 576, r, r);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
