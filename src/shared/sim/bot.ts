import { ARENA } from './arena.ts';
import type { Toy } from './chaos/toys.ts';
import { VAN, VAN_PHASE } from './chaos/van.ts';
import { SHOW_IDS } from './chaos/shows.ts';
import { THING_KINDS } from './chaos/things.ts';
import { aimed, weapon, weaponFromCode, type WeaponId } from './chaos/weapons.ts';
import { BUTTON, type Input, SPENT } from './movement.ts';
import type { Nav, Step } from './nav.ts';
import { STATUS, type RoundSnapshot, type SnackRow } from './round.ts';

/**
 * A simple owl brain that sees only what a player's screen shows. Used by the
 * title-screen demo, the load test, `npm run bots` and the regulars that a host
 * can invite (server/regulars.ts).
 */
/** Where something is, and how high up if it is not on the ground. */
export type Lying = readonly [x: number, y: number, z?: number];

/** Seconds between urges, roughly, how far it will go for one, and how long before it forgets what it was doing. */
/** How much farther than a coin somebody to hit has to be, before a coin is more interesting. */
const HUNT = [0.2, 0.5, 0.3, 0.8, 0.25, 0.6, 0.35, 0.45] as const;
const WHIM = { every: 11, near: 10, lasts: 6.5 } as const;

export class Bot {
  private stuckFor = 0;
  private lastX = 0;
  private lastY = 0;
  private detour = 0;
  /** Standing in a ring on purpose, not stuck. */
  protected holding = false;
  /** In the air on the way to somewhere, and whether the button was down last tick. */
  protected leap: Step | null = null;
  private sprung = false;
  constructor(
    protected readonly slot: number,
    protected readonly random: () => number = Math.random,
    /** Limits which loot interests this bot, e.g. to keep the demo on screen. */
    private readonly likes: (x: number, y: number) => boolean = () => true,
    /** 1 is as sharp as it gets. More is slower between swings and worse at aiming. */
    protected readonly tipsy = 1,
  ) {}

  /** `gear` is where weapons are lying, in tiles. Only Mayhem has any. `ways` is how to get about, on a street with stairs, and `toys` is what there is to pull on it. */
  think(snap: RoundSnapshot, loot: NonNullable<RoundSnapshot['l']>, dt: number, gear: readonly Lying[] = [], ways: Nav | null = null, toys: readonly Toy[] = []): Input {
    this.ways = ways;
    const input = this.forage(snap, loot, dt, gear, ways, toys);
    if (!snap.q) return input;
    // Both wings on the telephone, and a jump would hang up.
    if ((snap.q.find((r) => r[0] === this.slot)?.[8] ?? 0) & STATUS.calling) return this.report(input, snap);
    this.light = null;
    this.under.clear();
    const out = this.dodge(this.meddle(this.rob(this.fight(input, snap), snap), snap), snap);
    return { ...out, buttons: (out.buttons ?? 0) | this.spring(snap, ways) };
  }

  /** One of the big ones is on. Get out from under it, or into it if there is something in it. Not all of them are paying attention. */
  private dodge(input: Input, snap: RoundSnapshot): Input {
    const h = snap.h;
    const me = snap.p.find((r) => r[0] === this.slot);
    if (!h || !me || (h[0] * 5 + this.slot * 3) % 10 > 7) return input;
    const [dx, dy] = [(me[1] - h[3]) / 100, (me[2] - h[4]) / 100];
    const d = Math.hypot(dx, dy) || 1;
    const away = (x: number, y: number): Input => {
      const n = Math.hypot(x, y) || 1;
      return { ...input, x: x / n, y: y / n, dash: input.dash || (me[7] === 0 && this.random() < 0.08) };
    };
    switch (SHOW_IDS[h[0]]) {
      case 'geese': {
        // Off to whichever side of the line is nearer.
        const a = h[5] / 100;
        const off = -Math.sin(a) * dx + Math.cos(a) * dy;
        return h[1] !== 2 && Math.abs(off) < 4.6 ? away(-Math.sin(a) * (off < 0 ? -1 : 1), Math.cos(a) * (off < 0 ? -1 : 1)) : input;
      }
      case 'laser':
        return d < 4 ? away(dx, dy) : input;
      case 'slipper':
        return h[1] === 1 && d < 4.2 && h[2] < 1100 ? away(dx, dy) : input;
      case 'pigeons':
        // They come to you. All there is to do is keep swinging.
        return h[1] === 1 && !input.buttons && this.random() < 0.07 ? { ...input, buttons: BUTTON.attack } : input;
      case 'parcel':
        if (h[1] !== 1 || d > 12) return input;
        return d > 1.5 ? { ...input, x: -dx / d, y: -dy / d } : { ...input, x: 0, y: 0, aim: Math.atan2(-dy, -dx), buttons: this.random() < 0.25 ? BUTTON.attack : 0 };
      default:
        return input;
    }
  }

  /** Legs. Jump when the way there says so, and hold on to the wings until it is underfoot. */
  protected spring(snap: RoundSnapshot, ways: Nav | null): number {
    const me = snap.p.find((r) => r[0] === this.slot);
    const my = snap.q!.find((r) => r[0] === this.slot);
    let press = false;
    if (me && my && my[9] <= 0) {
      const up = my[2] !== 0;
      if (up) {
        // Falling: worth a flap if there is somewhere to be, or a long way down.
        const left = this.leap ? Math.hypot(this.leap.x - me[1] / 100, this.leap.y - me[2] / 100) : 0;
        // Held from the start, it is a glide. Let go and pressed again, it is a panic, so that is kept for when it is one.
        const short = !!this.leap && my[2] < 0 && left > 0.5 && my[1] / 100 < this.leap.z + 0.25;
        const over = !!ways?.hole(me[1] / 100, me[2] / 100, my[1] / 100);
        press = this.leap ? left > 0.5 : my[2] < -700 || (over && my[2] < 0);
        if ((short || (over && my[1] < 130 && my[2] < 0)) && this.sprung && ((my[11] ?? 0) & SPENT) === 0) press = false;
      } else if (this.want && !this.sprung && me[8] <= 0) {
        press = true;
        this.leap = this.want;
      } else this.leap = null;
      if (!ways && !up) press = false;
    }
    this.sprung = press;
    return press ? BUTTON.jump : 0;
  }
  protected want: Step | null = null;
  /** The last place that was definitely a floor. */
  private firm: [number, number] | null = null;
  /** Where the food was, last anybody mentioned it. */
  protected menu: readonly SnackRow[] = [];
  /** The best it has ever felt. Not a constant: rooms made for testing hand out less. */
  protected most = 1;

  /** A handle it has decided to pull, and how long before it thinks better of it. */
  protected whim: { toy: Toy; left: number } | null = null;
  /** Every so often, whatever is nearest that looks as if it might do something. Nobody has ever been able to leave one alone. */
  private fancy(x: number, y: number, z: number, dt: number, toys: readonly Toy[]): Toy | null {
    if (this.whim && (this.whim.left -= dt) <= 0) this.whim = null;
    if (!this.whim && toys.length && this.random() < dt / WHIM.every) {
      const near = toys.filter((t) => Math.hypot(t.x - x, t.y - y) + Math.abs(t.z - z) * 2.2 < WHIM.near && this.likes(t.x, t.y));
      const toy = near[Math.floor(this.random() * near.length)];
      if (toy) this.whim = { toy, left: WHIM.lasts };
    }
    return this.whim?.toy ?? null;
  }
  /** Within reach of it. Everybody hits it, including the ones who have read the sign. */
  protected meddle(input: Input, snap: RoundSnapshot): Input {
    const toy = this.whim?.toy;
    const me = snap.p.find((r) => r[0] === this.slot);
    const my = snap.q!.find((r) => r[0] === this.slot);
    if (!toy || !me || !my || my[9] > 0 || Math.abs(my[1] / 100 - toy.z) > 0.8 || Math.hypot(toy.x - me[1] / 100, toy.y - me[2] / 100) > toy.r + 1.05) return input;
    const out = { ...input, x: 0, y: 0, dash: false, aim: Math.atan2(toy.y - me[2] / 100, toy.x - me[1] / 100) };
    if (this.cool > 0) return { ...out, buttons: 0 };
    this.cool = 12;
    // Once is enough for most of them. The rest would like to see it again.
    if (this.random() < 0.6) this.whim = null;
    return { ...out, buttons: BUTTON.attack };
  }

  /** Nobody to hit, and a van full of money right there. */
  private rob(input: Input, snap: RoundSnapshot): Input {
    const van = this.van(snap);
    const me = snap.p.find((r) => r[0] === this.slot);
    if (!van || !me || this.cool > 0 || Math.hypot(van[0] - me[1] / 100, van[1] - me[2] / 100) > 1.1) return input;
    this.cool = 7 + Math.floor(this.random() * 9);
    return { ...input, aim: Math.atan2(snap.v![2] / 100 - me[2] / 100, van[0] - me[1] / 100), buttons: BUTTON.attack };
  }
  /** The nearest part of the van while it is stuck, if this bot is the type. */
  private van(snap: RoundSnapshot): readonly [number, number] | null {
    const v = snap.v;
    const me = snap.p.find((r) => r[0] === this.slot);
    if (!v || !me || v[0] !== VAN_PHASE.stopped || (this.slot * 3 + Math.round(v[1])) % 10 > 6) return null;
    const [x, y] = [v[1] / 100, v[2] / 100];
    return [Math.max(x - VAN.w / 2, Math.min(me[1] / 100, x + VAN.w / 2)), Math.max(y - VAN.d / 2, Math.min(me[2] / 100, y + VAN.d / 2))];
  }

  protected cool = 0;
  /** Ticks left on the handle of a plunger. */
  private pumping = 0;
  /** In something with wheels. Point it at somebody, and get out before it finds the end of the street. Most of the time. */
  private joyride(snap: RoundSnapshot, me: RoundSnapshot['p'][number], my: NonNullable<RoundSnapshot['q']>[number]): Input {
    const [x, y] = [me[1] / 100, me[2] / 100];
    const [vx, vy] = [me[3] / 100, me[4] / 100];
    const v = Math.hypot(vx, vy);
    let near = Infinity;
    let to = Math.atan2(vy, vx);
    for (const r of snap.p) {
      const q = snap.q!.find((c) => c[0] === r[0]);
      if (r[0] === this.slot || r[10] !== 0 || !q || q[9] > 0 || (q[12] ?? -1) === (my[12] ?? -1)) continue;
      const d = Math.hypot(r[1] / 100 - x, r[2] / 100 - y);
      if (d < near) [near, to] = [d, Math.atan2(r[2] / 100 - y, r[1] / 100 - x)];
    }
    this.cool--;
    this.aboard++;
    const [ax, ay] = [x + vx * 0.42, y + vy * 0.42];
    const { w, d } = this.ways?.size ?? ARENA;
    const ending = ax > w - 0.6 || ay > d - 0.6 || !!this.ways?.hole(ax, ay, my[1] / 100);
    const out = this.aboard > 12 && ((v < 1.6 && this.aboard > 45) || ending || this.aboard > 210);
    const swing = near < 2.1 && this.cool <= 0;
    if (swing) this.cool = 14;
    return { x: Math.cos(to), y: Math.sin(to), dash: v < 9 && near > 3 && this.random() < 0.05, aim: to, buttons: (out && this.random() < 0.55 ? BUTTON.jump : 0) | (swing ? BUTTON.attack : 0) };
  }
  private aboard = 0;
  private ways: Nav | null = null;
  /** Ticks left of holding an umbrella up. */
  private hiding = 0;
  /** Swing at whoever is close, throw ducks at whoever is not. */
  protected fight(input: Input, snap: RoundSnapshot): Input {
    const me = snap.p.find((r) => r[0] === this.slot);
    const my = snap.q!.find((r) => r[0] === this.slot);
    if (!me || !my || my[9] > 0) return { x: 0, y: 0, dash: false };
    if ((my[12] ?? -1) >= 0) return this.joyride(snap, me, my);
    this.aboard = 0;
    this.cool--;
    const w = weaponFromCode(my[4]);
    let near = Infinity;
    let seen = Infinity;
    let aim = Math.atan2(input.y, input.x);
    for (const r of snap.p) {
      const q = snap.q!.find((c) => c[0] === r[0]);
      if (r[0] === this.slot || r[10] !== 0 || !q || q[9] > 0) continue;
      const dx = (r[1] - me[1]) / 100;
      const dy = (r[2] - me[2]) / 100;
      const d = Math.hypot(dx, dy);
      // They cannot see it either.
      if (q[8] & STATUS.unseen && d > 1.3) continue;
      // Somebody has rung the bell. Nobody else matters.
      const matters = q[8] & STATUS.tolling ? d * 0.25 : d;
      if (matters < seen) {
        seen = matters;
        near = d;
        // Lead the target, badly.
        aim = Math.atan2(dy + (r[4] / 100) * d * 0.05, dx + (r[3] / 100) * d * 0.05) + (aimed(w) ? this.sway() * (w === 'sniper' ? 1.7 : 1) : (this.random() - 0.5) * 0.35 * this.tipsy);
      }
    }
    let buttons = 0;
    if (w !== 'plunger') this.pumping = 0;
    if (w !== 'umbrella') this.hiding = 0;
    // Up, at whoever is nearest, for as long as its nerve holds.
    if (this.hiding > 0) return { ...input, dash: false, aim, buttons: --this.hiding > 0 ? BUTTON.alt : 0 };
    // On the handle. Lets go when it feels full enough, which is a matter of temperament.
    if (this.pumping > 0) return { ...input, dash: false, aim, buttons: --this.pumping > 0 ? BUTTON.alt : 0 };
    // Holding something down until it is ready, and then doing whatever comes next.
    if (this.steady) {
      const { steady } = this;
      if (w !== steady.id || (my[10] ?? -1) >= 0) this.steady = null;
      else {
        steady.n--;
        if (steady.n <= -2) this.steady = null;
        return { ...input, x: input.x * steady.go, y: input.y * steady.go, dash: false, aim, buttons: steady.n > 0 ? steady.hold : steady.then };
      }
    }
    if (this.cool <= 0) {
      const full = (my[10] ?? -1) >= 0;
      if (!full && w && this.point(w, near)) return { ...input, dash: false, aim, buttons: this.steady!.hold };
      if (w === 'plunger' && !full && near > 1.4 && near < 15) {
        // Ties two of them up, and then washes one.
        const tied = snap.ro?.some((r) => r[1] === this.slot) ?? false;
        if (tied || my[5] < 2) {
          this.pumping = Math.round(9 + this.random() * 28);
          this.cool = this.pumping + 24;
          return { ...input, dash: false, aim, buttons: BUTTON.alt };
        }
      }
      if (w === 'umbrella' && near > 1.7 && near < 6.5 && this.random() < 0.09) {
        this.hiding = Math.round(12 + this.random() * 26);
        return { ...input, dash: false, aim, buttons: BUTTON.alt };
      }
      // Up and away: balloons on itself, for no reason at all, or a bottle to hold on to when somebody is just out of reach.
      if (!full && ((w === 'balloons' && near > 3 && this.random() < 0.01) || (w === 'soda' && near > 4 && near < 9 && this.random() < 0.05))) {
        this.cool = 20;
        return { ...input, dash: false, aim, buttons: BUTTON.alt };
      }
      if (!full && w === 'chair' && near > 1.6 && near < 9) {
        this.cool = 24;
        return { ...input, dash: false, aim, buttons: this.random() < 0.7 ? BUTTON.attack : BUTTON.alt };
      }
      // Onto itself when it looks like being needed, and onto somebody else when they are in reach of it.
      if (!full && w === 'label' && near < 5 && this.random() < 0.2) {
        this.cool = 40;
        return { ...input, dash: false, aim, buttons: near < 1.7 && this.random() < 0.6 ? BUTTON.alt : (my[8] & STATUS.labelled) !== 0 ? 0 : BUTTON.attack };
      }
      if (!full && w === 'goose' && near < 10) {
        this.cool = 24;
        return { ...input, dash: false, aim, buttons: this.random() < 0.5 ? BUTTON.attack : BUTTON.alt };
      }
      if (!full && w === 'trolley' && near > 2 && near < 11) {
        // Some of them get in. Some of them have seen what happens.
        this.cool = 24;
        return { ...input, dash: false, aim, buttons: this.random() < 0.6 ? BUTTON.attack : BUTTON.alt };
      }
      if (full ? near < 7.5 : my[1] > 110 && my[2] !== 0 && !w ? near < 3.6 : this.tempted(w, near)) buttons |= BUTTON.attack;
      // Nothing to hand. Something will be.
      else if (!full && !w && this.random() < 0.1) buttons |= BUTTON.interact;
      else if ((w === 'pan' || w === 'duck') && near > 3 && near < 7 && this.random() < 0.06) buttons |= BUTTON.alt;
      if (my[6] > 0 && this.random() < 0.05 && this.wise(weaponFromCode(Math.floor(my[6] / 10)), my[13] ?? 0, near)) buttons |= BUTTON.item;
      if (this.random() < 0.002) buttons |= BUTTON.taunt;
      if (buttons) this.cool = Math.round((6 + Math.floor(this.random() * 14)) * this.tipsy);
    }
    // A dash in the air is a dive. They have to mean it.
    return { ...input, dash: input.dash && my[2] === 0 && this.random() < 0.3, aim, buttons };
  }

  /** Where the end of it is wandering to. Slowly, like anybody's. */
  private wander = 0;
  private sway(): number {
    this.wander += (this.random() - 0.5) * 0.05 - this.wander * 0.12;
    return this.wander * this.tipsy;
  }
  /** Something with a moment in the middle: what is held, for how many ticks, and what comes after. */
  private steady: { id: WeaponId; n: number; hold: number; then: number; go: number } | null = null;
  private point(w: WeaponId, near: number): boolean {
    const { attack, alt } = BUTTON;
    const start = (n: number, hold: number, then = 0, go = 1, rest = 10): boolean => {
      this.steady = { id: w, n: Math.round(n), hold, then, go };
      this.cool = Math.round(n) + Math.round(rest * this.tipsy);
      return true;
    };
    const { random } = this;
    if (w === 'bow' && near > 2 && near < 15) return start(14 + random() * 16, attack, 0, 0.8, 8);
    if (w === 'lance' && near > 2 && near < 22) return start(weapon('lance').windup * 30 + 6, attack, 0, 0.35, 40);
    if (w === 'sniper' && near > 3.5 && near < 26) return start(13 + random() * 12, alt, alt | attack, 0.2, 36);
    if (w === 'aurum' && near < 13) return start(14 + random() * 26, near > 4 ? attack | alt : attack, 0, 0.7, 14);
    // Whatever is lying about between them, and then not.
    if (w === 'graviton' && near > 2.6 && near < 10 && random() < 0.3) return start(16 + random() * 22, alt, attack, 0.6, 12);
    return false;
  }
  /** Is now the time? Some of these are only going to happen once. */
  private wise(id: WeaponId | null, guard: number, near: number): boolean {
    if (id === 'aegis') return guard < 80 && near > 2.5;
    if (id === 'gunship') return near > 5 && near < 30;
    if (id === 'zerohour') return near > 4;
    if (id === 'veil') return near > 3 && near < 14;
    return true;
  }
  /** On the telephone. The light goes to whoever is nearest to it. */
  protected report(input: Input, snap: RoundSnapshot): Input {
    for (const t of snap.o ?? []) if (THING_KINDS[t[1]] === 'chopper' && t[6] >> 10 === this.slot + 1) this.light = [t[2] / 100, t[3] / 100, t[4] / 100];
    const { light } = this;
    if (!light) return { ...input, x: 0, y: 0, dash: false, buttons: 0 };
    let [best, dx, dy] = [Infinity, 0, 0];
    for (const r of snap.p) {
      const q = snap.q!.find((c) => c[0] === r[0]);
      if (r[0] === this.slot || r[10] !== 0 || !q || q[9] > 0 || q[8] & STATUS.unseen || this.under.has(r[0])) continue;
      const [x, y] = [r[1] / 100 + (r[3] / 100) * 0.25 - light[0], r[2] / 100 + (r[4] / 100) * 0.25 - light[1]];
      const d = Math.hypot(x, y);
      if (d < 0.8 && light[2] - q[1] / 100 > 1.2) this.under.add(r[0]);
      else if (d < best) [best, dx, dy] = [d, x, y];
    }
    const k = Math.min(1, best * 0.45) / (best || 1) / this.tipsy;
    return { ...input, x: dx * k, y: dy * k, dash: false, buttons: best < 1.7 ? BUTTON.attack : 0 };
  }
  protected light: [number, number, number] | null = null;
  /** People who have got under something. It can be all day about that. */
  private readonly under = new Set<number>();

  /** Is anybody the right distance away for this? */
  private tempted(w: WeaponId | null, near: number): boolean {
    switch (w) {
      case 'duck':
      case 'soda':
        return near > 2.5 && near < 8;
      case 'disco':
        return near > 1.5 && near < 6;
      case 'plunger':
        return near > 1.4 && near < 10;
      case 'mic':
        return near < 4.4;
      case 'magnum':
        return near < 13;
      case 'piston':
        return near < 5.2;
      case 'maul':
        return near < 2.9;
      case 'comet':
        return near > 2 && near < 9;
      case 'hive':
        return near > 3.5 && near < 10;
      case 'graviton':
        return near < 2.5;
      case 'eyes':
        return near < 9 && this.random() < 0.12;
      case 'bat':
      case 'umbrella':
        return near < 2;
      case 'trolley':
      case 'chair':
      case 'label':
      case 'goose':
      case 'bow':
      case 'lance':
      case 'sniper':
      case 'aurum':
        return false;
      default:
        return near < 1.7;
    }
  }

  protected forage(snap: RoundSnapshot, loot: NonNullable<RoundSnapshot['l']>, dt: number, gear: readonly Lying[], ways: Nav | null, toys: readonly Toy[]): Input {
    const me = snap.p.find((r) => r[0] === this.slot);
    if (!me) return { x: 0, y: 0, dash: false };
    const [mx, my2] = [me[1] / 100, me[2] / 100];

    const my = snap.q?.find((r) => r[0] === this.slot);
    const mz = (my?.[1] ?? 0) / 100;
    let tx = ARENA.w / 3;
    let ty = 3.6;
    let tz = 0;
    let best = Infinity;
    /** Upstairs is farther than it looks. */
    const climb = (z: number) => (ways ? Math.abs(z - mz) * 2.2 : 0);
    for (const l of loot) {
      const [x, y, z] = [l[1] / 100, l[2] / 100, (l[4] ?? 0) / 100];
      if (!this.likes(x, y)) continue;
      const d = (Math.hypot(x - mx, y - my2) + climb(z)) / l[3];
      if (d < best) [best, tx, ty, tz] = [d, x, y, z];
    }
    if (my && !my[4]) {
      for (const [x, y, z = 0] of gear) {
        const d = (Math.hypot(x - mx, y - my2) + climb(z)) * 0.6;
        if (this.likes(x, y) && d < best) [best, tx, ty, tz] = [d, x, y, z];
      }
    }
    // The worse they feel, the farther they will walk for pizza.
    if (snap.f) this.menu = snap.f;
    this.most = Math.max(this.most, my?.[3] ?? 0);
    const ill = my ? 1 - my[3] / this.most : 0;
    if (ill > 0.35) {
      for (const [, , x100, y100, z100, wait] of this.menu) {
        const [x, y, z] = [x100 / 100, y100 / 100, z100 / 100];
        const d = Math.hypot(x - mx, y - my2) + climb(z);
        if (wait > 0 || !this.likes(x, y)) continue;
        if (d * (1.05 - ill) < best) [best, tx, ty, tz] = [d * (1.05 - ill), x, y, z];
      }
    }
    // Most of them cannot resist a ring. The rest know what happens to owls in rings.
    this.holding = false;
    let busy = false;
    const prize = snap.w;
    if (prize && (prize[0] * 7 + this.slot * 3) % 10 < 7) {
      const [x, y] = [prize[1] / 100, prize[2] / 100];
      const d = Math.hypot(x - mx, y - my2);
      if (this.likes(x, y) && d / prize[3] < best) {
        [best, tx, ty, tz] = [d / prize[3], x, y, (prize[8] ?? 0) / 100];
        busy = true;
        this.holding = d < 0.9 && Math.abs(tz - mz) < 0.8;
      }
    }
    const van = this.van(snap);
    if (van) {
      const d = Math.hypot(van[0] - mx, van[1] - my2);
      if (this.likes(van[0], van[1]) && d / 6 < best) {
        [best, tx, ty, tz] = [d / 6, van[0], van[1], 0];
        this.holding = d < 0.75;
      }
    }
    // Armed, in one piece, and with nobody to show it to. Some of them go looking sooner than others, and all of them for whoever is limping.
    if (my && my[4] && ill < 0.55 && !busy && !this.holding && ways) {
      for (const r of snap.p) {
        const q = snap.q!.find((c) => c[0] === r[0]);
        if (r[0] === this.slot || r[10] !== 0 || !q || q[9] > 0 || !this.likes(r[1] / 100, r[2] / 100)) continue;
        const d = (Math.hypot(r[1] / 100 - mx, r[2] / 100 - my2) + climb(q[1] / 100)) * HUNT[this.slot % HUNT.length]! * (0.35 + (0.65 * q[3]) / this.most);
        if (d < best) [best, tx, ty, tz] = [d, r[1] / 100, r[2] / 100, q[1] / 100];
      }
    }
    // Ten seconds. Everybody who has heard it is on their way.
    if (snap.q) for (const q of snap.q) {
      if (q[0] === this.slot || !(q[8] & STATUS.tolling) || (this.slot * 3 + q[0]) % 8 === 0) continue;
      const r = snap.p.find((c) => c[0] === q[0]);
      if (!r) continue;
      [best, tx, ty, tz] = [0, r[1] / 100, r[2] / 100, q[1] / 100];
      busy = true;
      this.holding = false;
    }
    const toy = busy || this.holding || ill > 0.6 ? null : this.fancy(mx, my2, mz, dt, toys);
    if (toy) [best, tx, ty, tz] = [0, toy.x, toy.y, toy.z];
    // Now and then, someone rich and close is more tempting than loot on the ground.
    let dash = false;
    for (const r of snap.p) {
      if (r[0] === this.slot || r[9] < 2 || r[10] !== 0) continue;
      const d = Math.hypot(r[1] / 100 - mx, r[2] / 100 - my2);
      if (d < 1.9 && me[7] === 0 && this.random() < 0.25) {
        [tx, ty] = [r[1] / 100, r[2] / 100];
        tz = mz;
        dash = true;
      }
    }
    return this.walk(snap, dt, [tx, ty, tz], dash, ways);
  }

  protected route(ways: Nav, from: readonly [number, number, number], to: readonly [number, number, number]): Step | null {
    return ways.next(from, to);
  }
  /** Legs, and only legs: one step nearer to there, without falling down anything on the way. */
  protected walk(snap: RoundSnapshot, dt: number, [tx, ty, tz]: readonly [number, number, number], dash: boolean, ways: Nav | null): Input {
    const me = snap.p.find((r) => r[0] === this.slot)!;
    const [mx, my2] = [me[1] / 100, me[2] / 100];
    const my = snap.q?.find((r) => r[0] === this.slot);
    const mz = (my?.[1] ?? 0) / 100;
    this.want = null;
    if (ways && this.leap && my && my[2] !== 0) [tx, ty] = [this.leap.x, this.leap.y];
    else if (ways && !this.holding) {
      const step = this.route(ways, [mx, my2, mz], [tx, ty, tz]);
      if (step) {
        [tx, ty] = [step.x, step.y];
        if (step.jump) this.want = step;
      }
    }

    const moved = Math.hypot(mx - this.lastX, my2 - this.lastY);
    [this.lastX, this.lastY] = [mx, my2];
    this.stuckFor = moved < 0.05 && !this.holding ? this.stuckFor + dt : 0;
    if (this.stuckFor > 0.25) {
      this.detour = (ways ? 0.3 : 0.6 + this.random() * 0.5) * (this.random() < 0.5 ? -1 : 1);
      if (ways) this.want ??= { x: tx, y: ty, z: tz, jump: true };
      this.stuckFor = 0;
    }
    let a = Math.atan2(ty - my2, tx - mx);
    if (Math.abs(this.detour) > 0.05) {
      a += Math.sign(this.detour) * 1.4;
      this.detour -= Math.sign(this.detour) * dt;
    }
    // Look before walking. Leaping is different: that is on purpose.
    if (ways && my && !this.want && !this.leap) {
      const [vx, vy] = [me[3] / 100, me[4] / 100];
      const hole = (x: number, y: number) => ways.hole(x, y, mz);
      const drop = (q: number, far: readonly number[]) => far.some((r) => hole(mx + Math.cos(q) * r, my2 + Math.sin(q) * r));
      if (my[2] === 0) {
        if (!hole(mx, my2)) this.firm = [mx, my2];
        // Where they are pointed, and where they are going anyway.
        if (drop(a, [0.7, 1.3]) || hole(mx + vx * 0.22, my2 + vy * 0.22)) {
          const turn = [0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4].find((q) => !drop(a + q, [0.7, 1.3]));
          a = hole(mx + vx * 0.22, my2 + vy * 0.22) ? Math.atan2(-vy, -vx) : a + (turn ?? Math.PI);
          dash = false;
        } else if (dash && drop(a, [2, 3, 4])) dash = false;
      } else if (this.firm && (hole(mx, my2) || hole(mx + vx * 0.4, my2 + vy * 0.4))) a = Math.atan2(this.firm[1] - my2, this.firm[0] - mx);
    }
    const pace = this.holding ? 0.25 : this.leap && Math.hypot(tx - mx, ty - my2) < 0.35 ? 0.2 : 1;
    return { x: Math.cos(a) * pace, y: Math.sin(a) * pace, dash };
  }
}
