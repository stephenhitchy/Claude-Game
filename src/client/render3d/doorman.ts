import { Group, type Object3D } from 'three';
import type { BirdId } from '../../shared/looks.ts';
import { DOOR, WINDUP } from '../../shared/sim/chaos/doorman.ts';
import type { OwlView } from '../net/game.ts';
import { lean, throwShadow } from './lean.ts';
import { skinOf } from './library.ts';
import { Rig } from './rig.ts';
import { toyMaterial } from './toy.ts';

/** Kept for people he recognises. */
const KNOWN: Record<BirdId, readonly string[]> = {
  mochi: ['Aren\u2019t you up late.', 'Where are your parents?'],
  greg: ['The office is that way.', 'Go home, Greg.'],
  twoguys: ['One of you may leave first.', 'Nice coat. Both of you. No.'],
  tony: ['We talked about this, Tony.', 'Your cousin isn\u2019t inside either.'],
  vex: ['The stake stays outside.', 'Costume night was Tuesday.'],
  kevin: ['Blink if you need something.', 'Kevin. The wall is over there.'],
  win98: ['No outside devices.', 'Have you tried turning around?'],
  pablo: ['Good moustache. Still no.', 'I know it\u2019s you, Pablo.'],
};
const ANYONE = ['You\u2019re not on the list.', 'This is the list. This isn\u2019t your name.', 'Private event.', 'Not in those feet.', 'We\u2019re at capacity. Forever.', 'Step back from the rope.'];
const PARTING = ['Out.', 'And stay out.', 'Next.', 'Mind the road.', 'Goodnight.', 'Refused.'];
const BUSY = ['\u2026no, they\u2019re still here.', '\u2026yes. Owls. All of them.', '\u2026copy. Nobody gets in.', '\u2026one of them is two raccoons.'];
const ARRIVAL = ['Back of the queue.', 'Another one.', 'Do I know you?', 'No. Hello, and no.', 'Behind the rope, please.'];
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)]!;
const { sin, max, min, PI } = Math;
const ease = (k: number) => k * k * (3 - 2 * k);
const ramp = (a: number, b: number, t: number) => ease(max(0, min(1, (t - a) / (b - a))));
/** Up, and back down again. */
const bell = (a: number, b: number, t: number) => sin(max(0, min(1, (t - a) / (b - a))) * PI);

export const DOORMAN_TALL = 2.42;
/** Square to the street, with a little turned out for the audience. */
const FACING = 0.32;
/** Seconds from the throw to standing there as if nothing happened. */
const AFTER = 2.3;

/**
 * The bouncer, as drawn. What he does to people is decided on the server;
 * this gives it a wind-up you can read from across the road, and gives him
 * something to do with his wings in between.
 */
export class Doorman {
  readonly root = new Group();
  private readonly rig: Rig;
  private t = 0;
  private yaw = 0;
  /** How bothered he looks: 0 to 1. */
  private loom = 0;
  private act: { k: 'wind' | 'throw' | 'ear' | 'dust' | null; t: number } = { k: null, t: 0 };
  private rock = { x: 0, v: 0 };
  private earIn = 6;
  private readonly told = new Map<number, number>();
  private wait = 0;

  constructor(
    model: Object3D,
    private readonly say: (text: string, seconds: number) => void,
  ) {
    const skin = skinOf(model);
    const toy = toyMaterial({ rim: 1.05 });
    // Dressed for the night, so he borrows some of it back.
    toy.color.multiplyScalar(1.5);
    skin.material = toy;
    skin.castShadow = skin.receiveShadow = true;
    skin.frustumCulled = false;
    throwShadow(skin, lean(skin.geometry, 0.09));
    this.rig = new Rig(model, [{ bone: 'tail', stiff: 90, damp: 6, pull: 0.6, limit: 0.7 }, { bone: 'tie', stiff: 220, damp: 7, pull: 0.5, limit: 0.4 }]);
    this.root.add(model);
    this.root.position.set(DOOR.x, 0, DOOR.y);
    this.root.rotation.y = FACING;
  }

  /** Word from the server: he has had enough, or he has acted on it. */
  door(s: 0 | 1, words = pick(PARTING)): void {
    this.act = { k: s ? 'throw' : 'wind', t: 0 };
    if (s) this.say(words, 1.5);
    this.rig.jolt(s ? 9 : -3, 0);
  }
  /** 0 in the doorway, 1 out of it. Results only. */
  aside = 0;
  /** On duty for the ending: no small talk. */
  hush = false;
  /** One wing to the ear. Somebody will know. */
  consult(): void {
    this.act = { k: 'ear', t: 0 };
    this.wait = 14;
  }
  /** Somebody new has turned up. He is thrilled. */
  arrival(): void {
    if (this.wait > 0 || this.act.k) return;
    this.wait = 3;
    this.say(pick(ARRIVAL), 2.2);
  }
  /** Something loud nearby. He has been to louder. */
  bang(x: number, y: number, k: number): void {
    const near = max(0, 1 - Math.hypot(x - DOOR.x, y - DOOR.y) / 6);
    if (near <= 0) return;
    this.rock.v -= near * k * 3.4;
    this.rig.jolt(-6 * near * k, 0);
    if (near * k > 0.35 && !this.act.k) this.act = { k: 'dust', t: -0.5 };
  }

  update(dt: number, owls: readonly OwlView[], birdOf: (slot: number) => BirdId, calm: boolean, chatty: boolean): void {
    this.t += dt;
    this.wait = max(0, this.wait - dt);
    for (const [slot, left] of this.told) this.told.set(slot, left - dt);
    let near: OwlView | null = null;
    let d = 9;
    for (const o of owls) {
      if (o.dead > 0 || o.away) continue;
      const q = Math.hypot(o.x - DOOR.x, o.y - DOOR.y);
      if (q < d) [near, d] = [o, q];
    }
    const { act } = this;
    if (act.k) act.t += dt;
    if (act.k === 'wind' && act.t > WINDUP + 0.6) act.k = null;
    if (act.k === 'throw' && act.t > AFTER) act.k = null;
    if (act.k === 'dust' && act.t > 1.3) act.k = null;
    if (act.k === 'ear' && act.t > 3) act.k = null;

    // A word, once each, and not too often.
    if (near && d < 2.1 && !this.hush && this.wait <= 0 && (this.told.get(near.slot) ?? 0) <= 0 && !act.k) {
      this.told.set(near.slot, 16);
      this.wait = 3.2;
      this.say(pick(Math.random() < 0.6 ? KNOWN[birdOf(near.slot)] : ANYONE), 2.4);
    }
    this.earIn -= dt;
    if (this.earIn <= 0 && !act.k && d > 2.4 && !this.hush) {
      this.earIn = 11 + Math.random() * 14;
      this.act = { k: 'ear', t: 0 };
      if (chatty && Math.random() < 0.5 && this.wait <= 0) {
        this.wait = 4;
        this.say(pick(BUSY), 2.6);
      }
    }

    const n = max(1, Math.ceil(dt / 0.01));
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      this.rock.v += (-this.rock.x * 120 - this.rock.v * 9) * h;
      this.rock.x += this.rock.v * h;
    }
    const want = near ? max(-1.2, min(1.2, Math.atan2(near.x - DOOR.x, near.y - DOOR.y) - FACING)) : 0.2 * sin(this.t * 0.31);
    this.yaw += (want - this.yaw) * min(1, dt * (d < 2.5 ? 7 : 2.6));
    this.loom += ((d < 1.75 && act.k !== 'throw' ? 1 : 0) - this.loom) * min(1, dt * 3.4);
    this.root.position.x = DOOR.x - 0.78 * this.aside;
    this.pose(calm);
    this.rig.settle(dt, 26);
  }

  private pose(calm: boolean): void {
    const { rig: r, t, loom, act } = this;
    // Standing: enormous slow breaths, a weight shift, hands folded in front.
    const breath = sin(t * 1.25);
    r.size('chest', 1 + 0.014 * breath).shift('chest', 0, 0.008 * breath, 0);
    r.turn('hips', 0, 0, 0.018 * sin(t * 0.7)).turn('spine', 0, 0, -0.028 * sin(t * 0.7));
    r.turn('root', this.rock.x * 0.5);
    r.turn('head', 0.05, this.yaw * 0.72, 0).turn('chest', 0, this.yaw * 0.24, 0);
    let fold = 1;
    let kick = 0;

    if (loom > 0.01) {
      // He comes down to your level. It does not help.
      r.turn('spine', 0.2 * loom).turn('chest', 0.16 * loom).turn('head', 0.24 * loom, calm ? 0 : sin(t * 7.5) * 0.2 * loom, 0);
      r.shift('shades', 0, -0.022 * loom, 0.012 * loom);
      fold = 1 - loom;
      // Knuckles.
      r.pair('wing', -0.5 * loom, 0, 0.05 * loom);
      r.turn('wingL2', -1.2 * loom, 0, -1.1 * loom).turn('wingR2', -1.1 * loom, 0, 1.2 * loom + (calm ? 0 : sin(t * 11) * 0.08 * loom));
    }
    if (act.k === 'wind') {
      // Everything goes back and down, like a wave deciding.
      const k = ramp(0, WINDUP * 0.8, act.t);
      fold *= 1 - k;
      r.shift('hips', 0, -0.2 * k, -0.06 * k).turn('spine', -0.1 * k, 0, 0).turn('chest', -0.12 * k, 0, calm ? 0 : sin(t * 60) * 0.02 * k).turn('head', 0.3 * k);
      r.pair('leg', -0.3 * k, 0, 0.12 * k).pair('wing', 0.95 * k, 0, 1.25 * k).turn('wingL2', -0.5 * k, 0, 0.5 * k).turn('wingR2', -0.5 * k, 0, -0.5 * k);
      r.size('chest', 1 + 0.12 * k).size('wingL2', 1 + 0.35 * k).size('wingR2', 1 + 0.35 * k);
      kick = -k;
    } else if (act.k === 'throw') {
      const { t: q } = act;
      const go = ramp(0, 0.11, q);
      const back = ramp(0.55, 1.05, q);
      const k = go * (1 - back);
      fold *= back;
      // The scoop: from behind his knees to over your head in a tenth of a second.
      r.shift('hips', 0, 0.12 * bell(0, 0.4, q), 0.5 * k).turn('spine', 0.5 * k).turn('chest', 0.24 * k).turn('head', -0.35 * k);
      r.pair('wing', mixed(0.95, -2.5, go) * (1 - back), 0, mixed(1.15, 0.3, go) * (1 - back));
      r.turn('wingL2', -0.35 * k, 0, 0).turn('wingR2', -0.35 * k, 0, 0);
      r.size('wingL2', 1 + 0.5 * k).size('wingR2', 1 + 0.5 * k).size('chest', 1 + 0.08 * k);
      r.turn('legL', -0.5 * k).turn('legR', 0.55 * k);
      kick = k;
      // And then the hands, wiped of the matter.
      const wipe = ramp(1.1, 1.3, q) * (1 - ramp(AFTER - 0.35, AFTER, q));
      this.wipe(wipe, q);
      fold *= 1 - wipe;
    } else if (act.k === 'dust') {
      // One shoulder. That was his good jacket.
      const k = ramp(0, 0.25, act.t) * (1 - ramp(1, 1.3, act.t));
      fold *= 1 - k;
      r.turn('wingR', -1.15 * k, 0, 0.1 * k).turn('wingR2', -1.5 * k, 0, 1.0 * k + sin(act.t * 21) * 0.24 * k);
      r.turn('wingL', -0.2 * k, 0, -0.05 * k).turn('head', 0.1 * k, 0.45 * k, 0.12 * k);
    } else if (act.k === 'ear') {
      const k = ramp(0, 0.4, act.t) * (1 - ramp(2.6, 3, act.t));
      fold *= 1 - k;
      r.turn('wingR', -0.95 * k, 0, -0.95 * k).turn('wingR2', -2.1 * k, 0, 0.75 * k).turn('wingL', -0.3 * k, 0, -0.12 * k).turn('wingL2', -0.75 * k, 0, -0.75 * k);
      r.turn('head', 0.14 * k, -0.3 * k, -0.16 * k + (sin(act.t * 9) > 0.4 ? 0.04 * k : 0));
    }
    // Folded, one over the other.
    r.pair('wing', -0.34 * fold, 0, -0.12 * fold);
    r.turn('wingL2', -0.78 * fold, 0, -1.3 * fold).turn('wingR2', -0.66 * fold, 0, 1.25 * fold);
    this.root.scale.set(1 - kick * 0.03, 1 + (kick > 0 ? kick * 0.07 : kick * 0.05), 1);
  }
  private wipe(k: number, t: number): void {
    if (k <= 0) return;
    const s = sin(t * 15);
    this.rig.pair('wing', -0.62 * k, 0, -0.05 * k);
    this.rig.turn('wingL2', (-1 + s * 0.28) * k, 0, -0.86 * k).turn('wingR2', (-1 - s * 0.28) * k, 0, 0.86 * k);
    this.rig.turn('head', 0.1 * k, 0.5 * k, 0);
  }
}
const mixed = (a: number, b: number, k: number) => a + (b - a) * k;
