import { HEALTH } from '../../shared/sim/chaos/settings.ts';
import type { WeaponId } from '../../shared/sim/chaos/weapons.ts';
import { aimed, weapon } from '../../shared/sim/chaos/weapons.ts';
import { lifted, type OwlView } from '../net/game.ts';
import { screenAngle, turnFrom, type Mood, type OwlPose } from './owl.ts';

/** The states an owl can be in. Highest in the list that applies wins. */
export type AnimState =
  | 'respawning' | 'launched' | 'flopping' | 'gliding' | 'jumping' | 'flattened' | 'stunned' | 'hurtHeavy' | 'hurtLight' | 'attacking' | 'throwing' | 'pressing' | 'dashing'
  | 'recovering' | 'celebrating' | 'taunting' | 'doomed' | 'panicking' | 'sprinting' | 'running' | 'walking' | 'holding' | 'idle';

/** A number that chases its target like something on a spring. */
class Spring {
  v = 0;
  constructor(
    public x: number,
    private readonly stiff: number,
    private readonly damp: number,
  ) {}
  to(target: number, dt: number): number {
    const n = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < n; i++) {
      this.v += ((target - this.x) * this.stiff - this.v * this.damp) * (dt / n);
      this.x += this.v * (dt / n);
    }
    return this.x;
  }
  kick(v: number): void {
    this.v += v;
  }
}

/** What the owl can see coming. Worked out once per frame by the stage. */
export interface Threat {
  x: number;
  y: number;
  /** Seconds until it arrives, roughly. */
  eta: number;
}
export interface Surroundings {
  threat: Threat | null;
  /** Nearest other owl, for sideways glances. */
  other: { x: number; y: number } | null;
  /** Holding the most loot. */
  leading: boolean;
  won: boolean;
  calm: boolean;
}

type Idle = 'look' | 'preen' | 'yawn' | 'tap' | 'hat' | 'stretch' | 'nod';
const IDLES: readonly Idle[] = ['look', 'preen', 'yawn', 'tap', 'hat', 'stretch', 'nod'];

/** Out of a pocket, and seen to be. */
const SIPS: ReadonlySet<string> = new Set(['aegis', 'veil', 'gunship', 'zerohour']);
/**
 * Turns what an owl is doing into a pose. One per owl, kept for the whole
 * round, because follow-through needs a memory: hats lag behind heads,
 * feathers settle slowly, and damage shows until the next life.
 *
 * Purely visual. It reads the game and never changes it.
 */
export class Animator {
  state: AnimState = 'idle';
  private age = 0;
  private readonly temper: { tempo: number; bounce: number; nerve: number };
  private readonly squash = new Spring(0, 420, 15);
  private readonly hatY = new Spring(0, 260, 9);
  private readonly hatTilt = new Spring(0, 190, 8);
  private readonly lean = new Spring(0, 170, 13);
  private readonly gazeX = new Spring(0, 240, 22);
  private readonly gazeY = new Spring(0, 240, 22);
  private readonly wide = new Spring(0, 300, 17);
  private readonly beak = new Spring(0, 320, 20);
  private ruffle = 0;
  private wear = 0;
  private soot = 0;
  private pop = 0;
  private spin = 0;
  private hurt = 0;
  private hurtHard = false;
  private swing: { t: number; id: WeaponId; hit: number; total: number } | null = null;
  private tossT = 0;
  /** Something out of a pocket, being drunk, rubbed in, rung or shouted down. */
  sip: { id: WeaponId; t: number; of: number } | null = null;
  private flat = 0;
  private freeze = 0;
  private taunt = 0;
  private fresh = 0;
  private last = { x: 0, y: 0, vx: 0, vy: 0, z: 0, hp: HEALTH };
  private run = 0;
  /** How far off the floor it was, a moment ago. */
  private high = 0;
  private idle: Idle = 'look';
  private idleAt = 0;
  private idleFor = 0;
  private time: number;
  private started = false;

  constructor(seed: number) {
    const r = (n: number) => {
      const v = Math.sin((seed + 1) * 91.7 + n * 47.3) * 9301.7;
      return v - Math.floor(v);
    };
    this.temper = { tempo: 0.86 + r(1) * 0.3, bounce: 0.75 + r(2) * 0.6, nerve: 0.6 + r(3) * 0.8 };
    this.time = r(4) * 40;
    this.idleAt = 1.5 + r(5) * 4;
  }

  /* ---------- things that happen to it ---------- */

  /** How hard the thing in its wings has just pushed back, 1 to 0. */
  recoil = 0;
  onSwing(id: WeaponId): void {
    const w = weapon(id);
    // Nothing that is pointed gets swung. It goes off, and they feel it.
    if (aimed(id)) {
      this.recoil = Math.min(1, 0.25 + (w.gun?.kick ?? 2) / 6);
      if (w.cooldown > 0.2) this.squash.kick(2.2);
      return;
    }
    if (SIPS.has(id)) return void (this.sip = { id, t: 0, of: w.windup + 0.2 });
    if (id === 'button') this.swing = { t: 0, id, hit: w.windup, total: w.windup + 0.25 };
    else if (w.primary === 'lob') this.tossT = 0.32;
    else this.swing = { t: 0, id, hit: w.windup, total: w.windup + (id === 'bat' ? 0.42 : 0.26) };
    this.squash.kick(2.2);
  }
  onToss(): void {
    this.tossT = 0.3;
    this.squash.kick(-4);
  }
  onHit(amount: number, force: number, kind: string): void {
    const hard = amount >= 30 || force > 11;
    this.hurt = hard ? 0.55 : 0.28;
    this.hurtHard = hard;
    this.ruffle = Math.min(1.3, this.ruffle + 0.35 + amount * 0.012);
    this.squash.kick(kind === 'clang' ? 11 : hard ? 8 : 4);
    this.hatY.kick(3 + force * 0.35);
    this.hatTilt.kick((Math.random() - 0.5) * force * 1.4);
    if (hard) this.pop = 1;
    // A brief local hold on this owl only. The simulation never stops.
    this.freeze = Math.min(0.11, 0.03 + force * 0.004);
    if (kind === 'blast' || kind === 'burn') this.soot = Math.min(1, this.soot + amount / 80);
    if (kind === 'crush' || kind === 'vehicle') this.flat = 0.4;
  }
  /** Your own swing just landed. Hold on to that for a moment. */
  onConnect(force: number): void {
    this.freeze = Math.min(0.12, 0.04 + force * 0.005);
  }
  /** Where a swing has got to: winding up, going through, and coming back. Each 0-1. */
  strike(): { id: WeaponId; wind: number; through: number; rest: number } | null {
    const w = this.swing;
    if (!w || w.id === 'button') return null;
    const k = Math.max(0, (w.t - w.hit) / (w.total - w.hit));
    return { id: w.id, wind: Math.min(1, w.t / w.hit), through: Math.min(1, k * 4), rest: Math.max(0, Math.min(1, (k - 0.25) / 0.75)) };
  }
  onTaunt(): void {
    this.taunt = 1.4;
  }
  onGrab(): void {
    this.squash.kick(3.2 * this.temper.bounce);
    this.hatY.kick(1.6);
    this.beak.kick(6);
  }
  onRespawn(): void {
    this.wear = this.soot = this.ruffle = this.pop = this.flat = this.hurt = 0;
    this.swing = null;
    this.fresh = 0.6;
    this.started = false;
    this.squash.x = -0.8;
    this.squash.v = 0;
  }

  /* ---------- every frame ---------- */

  update(dt: number, o: OwlView, s: Surroundings): Omit<OwlPose, 'color' | 'hat'> {
    this.freeze -= dt;
    if (this.freeze > 0 && !s.calm) dt *= 0.12;
    this.time += dt * this.temper.tempo;
    this.age += dt;
    const { last } = this;
    if (!this.started) {
      this.started = true;
      Object.assign(last, { x: o.x, y: o.y, z: o.z });
    }
    // Sitting down is not running, however fast it is going.
    const speed = (o.aboard ?? -1) >= 0 ? 0 : Math.min(20, Math.hypot(o.x - last.x, o.y - last.y) / Math.max(dt, 0.004));
    const vx = (o.x - last.x) / Math.max(dt, 0.004);
    const vy = (o.y - last.y) / Math.max(dt, 0.004);
    const up = lifted(o);
    this.run += ((o.stun || up > 0.1 ? 0 : Math.min(1, speed / 4.5)) - this.run) * Math.min(1, dt * 14);

    // Sideways acceleration tips the hat and leans the body.
    const side = (vx - vy) * 0.7071;
    const was = (last.vx - last.vy) * 0.7071;
    this.hatTilt.kick(Math.max(-3, Math.min(3, (was - side) * 0.16)));
    if (this.high > 0.12 && up <= 0.02) {
      this.squash.kick(8 * this.temper.bounce);
      this.hatY.kick(4);
    }

    for (const k of ['hurt', 'tossT', 'flat', 'taunt', 'fresh'] as const) this[k] = Math.max(0, this[k] - dt);
    this.recoil = Math.max(0, this.recoil - dt * 5.5);
    if (this.sip && ((this.sip.t += dt) > this.sip.of || o.stun || o.dead > 0)) this.sip = null;
    this.ruffle = Math.max(0, this.ruffle - dt * 0.45);
    this.soot = Math.max(0, this.soot - dt * 0.06);
    this.pop = Math.max(0, this.pop - dt * 3.4);
    if (this.swing && (this.swing.t += dt) > this.swing.total) this.swing = null;
    if (o.taunting && this.taunt <= 0) this.taunt = 0.2;
    // Damage shows, and stays until loot or death fixes it.
    const worn = o.hp === null ? 0 : Math.max(0, 1 - o.hp / (HEALTH * 0.85));
    this.wear += (worn - this.wear) * Math.min(1, dt * 6);

    const next = this.choose(o, s, speed);
    if (next !== this.state) {
      this.state = next;
      this.age = 0;
      if (next === 'dashing') this.squash.kick(-6);
      if (next === 'panicking') this.squash.kick(-3);
    }
    this.high = up;
    Object.assign(last, { x: o.x, y: o.y, vx, vy, z: o.z });
    return this.pose(dt, o, s);
  }

  private choose(o: OwlView, s: Surroundings, speed: number): AnimState {
    if (this.fresh > 0) return 'respawning';
    if (s.won) return 'celebrating';
    if (lifted(o) > 0.12) {
      if (o.flopping) return 'flopping';
      if (o.stun || o.floating || !(o.hopping || o.gliding)) return 'launched';
      // In charge of it. That leaves the wings free for hitting people.
      if (this.swing) return this.swing.id === 'button' ? 'pressing' : 'attacking';
      if (this.tossT > 0) return 'throwing';
      if (o.sidestep) return 'dashing';
      return o.gliding ? 'gliding' : 'jumping';
    }
    if (this.flat > 0) return 'flattened';
    if (o.stun) return 'stunned';
    if (this.hurt > 0) return this.hurtHard ? 'hurtHeavy' : 'hurtLight';
    if (this.swing) return this.swing.id === 'button' ? 'pressing' : 'attacking';
    if (this.tossT > 0) return 'throwing';
    if (o.dash) return 'dashing';
    if (this.taunt > 0) return 'taunting';
    if (s.threat && s.threat.eta < 0.45) return 'doomed';
    if (s.threat && s.threat.eta < 1.5 * this.temper.nerve + 0.4) return 'panicking';
    if (o.safe && o.hp !== null && speed < 0.5) return 'recovering';
    if (speed > 4.2) return this.age > 1.1 && this.state === 'running' ? 'sprinting' : this.state === 'sprinting' ? 'sprinting' : 'running';
    if (speed > 0.5) return 'walking';
    return o.weapon ? 'holding' : 'idle';
  }

  private pose(dt: number, o: OwlView, s: Surroundings): Omit<OwlPose, 'color' | 'hat'> {
    const t = this.time;
    const { bounce } = this.temper;
    let turn = turnFrom(o.combat && this.run < 0.15 ? o.aim : o.a);
    let mood: Mood = 'normal';
    let lean = 0;
    let squash = 0;
    let wide = 0;
    let beak = 0;
    let hop = 0;
    let flap = 0.08;
    let gx = Math.sin(turn) * 0.35;
    let gy = 0;
    let sleepy = false;
    let spinning = false;

    // Keep an eye on whatever is most worth watching.
    const watch = s.threat ?? (s.other && Math.sin(t * 0.9) > 0.1 ? s.other : null);
    if (watch) {
      const dx = watch.x - o.x;
      const dy = watch.y - o.y;
      const d = Math.hypot(dx, dy) || 1;
      gx = (dx - dy) / d / 1.2;
      gy = (dx + dy) / d / 1.6;
    }

    switch (this.state) {
      case 'respawning':
        flap = 0.8;
        mood = 'bored';
        hop = this.fresh * 0.5;
        break;
      case 'celebrating':
        mood = Math.sin(t * 1.1) > 0 ? 'smug' : 'happy';
        hop = Math.abs(Math.sin(t * 6)) * 0.35;
        flap = 0.8 + Math.sin(t * 30) * 0.3;
        turn = Math.sin(t * 1.5) * 0.4;
        break;
      case 'launched':
        spinning = true;
        mood = 'scared';
        wide = 1;
        beak = 1;
        flap = 0.9 + Math.sin(t * 45) * 0.4;
        squash = -0.22;
        break;
      case 'jumping':
        mood = 'happy';
        flap = 0.45 + Math.sin(t * 26) * 0.25;
        squash = -0.14;
        break;
      case 'gliding':
        mood = 'happy';
        wide = 0.4;
        beak = 0.4;
        flap = 1.05 + Math.sin(t * 30) * 0.12;
        lean = Math.sin(t * 3) * 0.12;
        break;
      case 'flopping':
        mood = 'happy';
        wide = 1;
        beak = 0.9;
        flap = 1.1;
        squash = 0.4;
        break;
      case 'flattened':
        squash = 1.15;
        mood = 'dizzy';
        break;
      case 'stunned':
        mood = 'dizzy';
        beak = 0.3;
        flap = 0.3;
        break;
      case 'hurtHeavy':
        mood = 'ouch';
        wide = 0.9;
        beak = 0.9;
        flap = 0.7;
        lean = -Math.sin(turn) * 0.35;
        break;
      case 'hurtLight':
        mood = 'strain';
        beak = 0.4;
        lean = -Math.sin(turn) * 0.15;
        break;
      case 'attacking':
        mood = 'angry';
        beak = this.swing && this.swing.t > this.swing.hit ? 0.8 : 0.15;
        turn = turnFrom(o.aim);
        // Rock back, then throw the whole body into it.
        lean = Math.sin(turn) * (this.swing && this.swing.t < this.swing.hit ? -0.24 : 0.34);
        // Down, and then all the way up. The feet leave with it.
        if (this.swing && weapon(this.swing.id).upward) {
          const k = Math.max(0, (this.swing.t - this.swing.hit) / (this.swing.total - this.swing.hit));
          squash = this.swing.t < this.swing.hit ? 0.4 : -0.35 * (1 - k);
          hop = this.swing.t < this.swing.hit ? 0 : 0.34 * Math.sin(Math.min(1, k * 1.5) * Math.PI);
          lean *= 0.3;
        }
        break;
      case 'throwing':
        mood = 'angry';
        turn = turnFrom(o.aim);
        lean = Math.sin(turn) * 0.3;
        beak = 0.6;
        break;
      case 'pressing':
        // Eyes shut, one wing out, hoping.
        mood = this.swing && this.swing.t < this.swing.hit * 0.6 ? 'scared' : 'strain';
        lean = Math.sin(t * 40) * 0.03;
        break;
      case 'dashing':
        mood = 'angry';
        squash = -0.12;
        flap = 0.75 + Math.sin(t * 38) * 0.35;
        break;
      case 'taunting': {
        const beat = Math.floor(t * 3) % 4;
        mood = 'smug';
        turn = [-0.7, 0.7, 0.7, -0.7][beat]!;
        squash = Math.sin(t * 19) * 0.12;
        lean = Math.sin(t * 9.5) * 0.24;
        flap = 0.6;
        break;
      }
      case 'doomed':
        // It has done the maths. Everything stops except the pupils.
        mood = 'scared';
        wide = 1.35;
        squash = -0.18;
        beak = 0.25;
        gy = -0.2;
        break;
      case 'panicking':
        mood = 'scared';
        wide = 0.75;
        beak = 0.45 + Math.sin(t * 25) * 0.25;
        flap = 0.55 + Math.sin(t * 34) * 0.4;
        lean = Math.sin(t * 30) * 0.06;
        break;
      case 'recovering':
        mood = 'bored';
        lean = Math.sin(t * 2.2) * 0.07;
        break;
      case 'sprinting':
        mood = s.leading ? 'smug' : 'angry';
        lean = Math.sin(turn) * 0.13;
        squash = Math.sin(t * 34) * 0.05 * bounce;
        break;
      case 'running':
        squash = Math.sin(t * 34) * 0.05 * bounce;
        if (s.leading) mood = 'smug';
        break;
      case 'walking':
        break;
      default: {
        if (s.leading) mood = 'smug';
        this.idleAt -= dt;
        if (this.idleAt <= 0) {
          if (this.idleFor <= 0) {
            this.idle = IDLES[Math.floor(Math.random() * IDLES.length)]!;
            this.idleFor = 1.6 + Math.random();
          }
          this.idleFor -= dt;
          if (this.idleFor <= 0) this.idleAt = 2 + Math.random() * 4;
          const k = Math.sin(Math.min(1, Math.max(0, this.idleFor)) * Math.PI * 0.5);
          if (this.idle === 'look') turn += Math.sin(t * 2.6) * 0.9 * k;
          else if (this.idle === 'preen') {
            lean = 0.2 * k;
            flap = 0.5 * k;
            gx = 1;
            gy = 0.8;
          } else if (this.idle === 'yawn') {
            beak = k;
            mood = 'strain';
            squash = -0.12 * k;
          } else if (this.idle === 'tap') hop = Math.max(0, Math.sin(t * 15)) * 0.05 * k;
          else if (this.idle === 'hat') this.hatY.kick(dt * 40 * Math.max(0, Math.sin(t * 8)));
          else if (this.idle === 'stretch') {
            flap = 0.9 * k;
            squash = -0.16 * k;
          } else if (this.idle === 'nod') {
            sleepy = true;
            lean = Math.max(0, Math.sin(t * 1.7)) * 0.16 * k;
          }
        }
      }
    }
    if (o.ticking) {
      mood = 'scared';
      wide = 1;
      beak = 0.8;
      flap = 0.8 + Math.sin(t * 50) * 0.4;
      squash += Math.sin(t * 40) * 0.12;
    }
    if (s.calm) hop *= 0.3;

    // In flight: tumble. On the ground: settle back upright the short way round.
    if (spinning) this.spin += dt * (7 + Math.min(12, Math.hypot(this.last.vx, this.last.vy))) * (this.last.vx - this.last.vy >= 0 ? 1 : -1);
    else {
      this.spin = Math.atan2(Math.sin(this.spin), Math.cos(this.spin));
      this.spin *= Math.exp(-dt * 16);
    }

    return {
      turn,
      run: this.run,
      t,
      hop,
      dash: false,
      stun: this.state === 'stunned',
      asleep: o.away,
      sleepy,
      mood,
      squash: Math.max(-0.6, Math.min(1.3, this.squash.to(squash, dt))),
      lean: this.lean.to(lean, dt),
      spin: Math.abs(this.spin) > 0.02 ? (s.calm ? this.spin * 0.3 : this.spin) : 0,
      gaze: { x: clamp(this.gazeX.to(gx, dt)), y: clamp(this.gazeY.to(gy, dt)) },
      wide: Math.max(0, this.wide.to(wide, dt)),
      pop: s.calm ? 0 : Math.sin(Math.min(1, this.pop) * Math.PI * 0.5),
      beak: Math.max(0, Math.min(1.1, this.beak.to(beak, dt))),
      ruffle: this.ruffle,
      wear: this.wear,
      soot: this.soot,
      hatLift: Math.max(-0.02, this.hatY.to(this.run * Math.abs(Math.sin(t * 17)) * 0.05, dt)),
      hatTilt: Math.max(-0.8, Math.min(0.8, this.hatTilt.to(0, dt))),
      flap,
      weapon: this.state === 'pressing' ? 'button' : o.weapon,
      up: !!o.sheltered,
      ...(o.labelled ? { paper: 'front' as const } : o.tagged ? { paper: 'back' as const } : {}),
      aim: screenAngle(o.aim),
      swing: aimed(o.weapon) ? -this.recoil * 0.25 : this.sweep(),
      giant: o.giant,
      charges: o.charges,
    };
  }

  /** Where the weapon is in its arc: back for the wind-up, through, then past. */
  private sweep(): number {
    if (this.tossT > 0) return -0.9 + (1 - this.tossT / 0.3) * 1.8;
    const w = this.swing;
    if (!w || w.id === 'button') return -0.35;
    const reach = w.id === 'bat' ? 2.1 : 1.5;
    if (w.t < w.hit) {
      const k = w.t / w.hit;
      return -0.35 - (reach - 0.35) * (1 - (1 - k) ** 2);
    }
    const k = Math.min(1, (w.t - w.hit) / (w.total - w.hit));
    // Fast through the target, overshoot, drift back.
    const through = Math.min(1, k * 4);
    return -reach + through * reach * 2.1 - Math.max(0, k - 0.45) * reach * 2.2;
  }
}
const clamp = (n: number) => Math.max(-1, Math.min(1, n));
