import { Bot, type Lying } from '../bot.ts';
import { type WeaponId, weaponFromCode } from '../chaos/weapons.ts';
import { areaOf, type Toy } from '../chaos/toys.ts';
import { BUTTON, type Input, NO_INPUT } from '../movement.ts';
import type { Nav, Step } from '../nav.ts';
import { FLAG_SAFE, type RoundSnapshot, STATUS } from '../round.ts';
import { EYES } from '../sight.ts';

type At = readonly [x: number, y: number, z: number];
/** Whether one place can be seen from another. The bot does not know what a wall is; it is told what is behind one. */
export type Look = (from: At, to: At) => boolean;

/** How near each weapon wants to be, and how near is near enough. Anything not in here is for hitting people with. */
const RANGE: Partial<Record<WeaponId, readonly [near: number, far: number]>> = {
  mic: [1.5, 3.8], piston: [2, 4.6], magnum: [4.5, 11], aurum: [4, 11], bow: [5, 13], lance: [6, 20], sniper: [9, 24], duck: [3.2, 6.8], soda: [3, 6.8], disco: [2, 5], comet: [3, 7.6],
  hive: [4, 9], plunger: [2.4, 8.5], graviton: [1.6, 6], trolley: [2.5, 9], chair: [2, 8], label: [1, 4], goose: [2, 8.5], eyes: [2, 8],
};
const REACH: readonly [number, number] = [0.6, 1.5];

/** What sort of owl it is, by slot: how soon it picks a fight, how often it goes the long way round, how much it wants the good platform. */
const NERVE = [0.8, 1.15, 0.95, 1.3, 0.85, 1.1, 1, 1.2] as const;
const SLY = [0.5, 0.15, 0.35, 0.6, 0.2, 0.45, 0.1, 0.3] as const;
const GREED = [0.6, 0.9, 0.4, 0.7, 1, 0.5, 0.8, 0.3] as const;

interface Mark {
  at: At;
  /** Its own ticks, since it was last seen, and whether it can be seen now. */
  ago: number;
  plain: boolean;
  hp: number;
  safe: boolean;
}
export type Mood = 'fight' | 'heal' | 'arm' | 'trade' | 'chase' | 'flank' | 'noise' | 'patrol' | 'lever' | 'down';

/**
 * A computer player for free-for-all. It wants somebody to hit. It knows where people are only if it can see them, has
 * just been hit by them or has just heard them, goes to look where it last saw them, picks up something to do it with,
 * leaves when it is losing, comes round the side when it feels like it, and pulls a lever when there is somebody under
 * what the lever does. Everything it reads is on a player's screen.
 */
export class Hunter extends Bot {
  /** What it is up to, for whoever is measuring. */
  mood: Mood = 'patrol';
  /** Ticks since it could last see anybody. */
  lonely = 0;
  private readonly marks = new Map<number, Mark>();
  private n = 0;
  /** Not before this will it take an interest in another lever. */
  private bored = 0;
  private side = 1;
  private turnIn = 0;
  private round: { to: At; left: number } | null = null;
  private beat: { to: At; left: number } | null = null;
  private noise: { at: At; ago: number } | null = null;
  private readonly been = new Map<string, number>();
  /** What it has set out to fetch, and how long before it thinks again. Whatever is nearest changes with every step. */
  private errand: { what: 'heal' | 'arm'; to: At; left: number } | null = null;
  /** Things it has stood next to and could not have, because its pockets are full or its road was not one. Not again for a while. */
  private readonly shunned: Array<{ at: At; until: number }> = [];
  private stood = 0;
  /**
   * For the lab only. What is lying about, by name, and how badly it is wanted: with this, somebody who already has something
   * will go and change it for something better when there is nobody about. The regulars do not, and keep the first thing they get.
   */
  wares: (() => ReadonlyArray<{ at: At; id: WeaponId }>) | null = null;
  worth: (id: WeaponId) => number = () => 0;
  private trade: { to: At; left: number } | null = null;
  constructor(slot: number, private readonly look: Look, random: () => number = Math.random, tipsy = 1) {
    super(slot, random, undefined, tipsy);
  }

  override think(snap: RoundSnapshot, _loot: NonNullable<RoundSnapshot['l']>, dt: number, gear: readonly Lying[] = [], ways: Nav | null = null, toys: readonly Toy[] = []): Input {
    const me = snap.p.find((r) => r[0] === this.slot);
    const my = snap.q?.find((r) => r[0] === this.slot);
    this.n++;
    if (snap.f) this.menu = snap.f;
    if (!me || !my) return NO_INPUT;
    if (my[9] > 0) {
      this.mood = 'down';
      this.marks.clear();
      this.round = this.beat = this.noise = this.whim = this.errand = null;
      return NO_INPUT;
    }
    const at: At = [me[1] / 100, me[2] / 100, my[1] / 100];
    this.sense(snap, at, my[7] / 100);
    this.most = Math.max(this.most, my[3]);
    // It only shoots at what it can see.
    const shown = { ...snap, p: snap.p.filter((r) => r[0] === this.slot || this.marks.get(r[0])?.plain) };
    const w = weaponFromCode(my[4]);
    const [to, dash] = this.decide(at, w, 1 - my[3] / this.most, gear, toys, dt, ways);
    this.holding = false;
    if (my[8] & STATUS.calling) return this.report(NO_INPUT, shown);
    const input = this.walk(snap, dt, to, dash && me[7] === 0 && my[2] === 0, ways);
    const out = this.meddle(this.fight(input, shown), snap);
    // Nobody with nothing in their wings waits their turn.
    if (!w && (out.buttons ?? 0) & 1) this.cool = Math.min(this.cool, 12 + Math.floor(this.random() * 7 * this.tipsy));
    const swap = this.mood === 'trade' && this.n % 3 === 0 && Math.hypot(to[0] - at[0], to[1] - at[1]) < 0.9 && Math.abs(to[2] - at[2]) < 0.7 ? BUTTON.interact : 0;
    let buttons = out.buttons ?? 0;
    // On the way to a weapon is not the time to pick up a box, because with one over its head it can walk across a platform all
    // day and get nothing. If it already has one, E is what the screen says, and E puts the box down and takes the weapon.
    if (this.mood === 'arm') {
      buttons &= ~BUTTON.interact;
      if (my[10] >= 0 && this.n % 3 === 0 && Math.hypot(to[0] - at[0], to[1] - at[1]) < 0.9 && Math.abs(to[2] - at[2]) < 0.7) buttons |= BUTTON.interact;
    }
    return { ...out, buttons: buttons | this.spring(snap, ways) | swap };
  }

  /** Halfway through a jump there is no floor to be routed from, so it goes by the one it is over. Heading straight for a thing two floors down is how you end up hopping about on top of it. */
  protected override route(ways: Nav, from: At, to: At): Step | null {
    for (let z = from[2]; z > from[2] - 4; z -= 0.9) {
      const step = ways.next([from[0], from[1], z], to);
      if (step) return step;
      if (ways.nearest(from[0], from[1], z) >= 0) return null;
    }
    return null;
  }
  protected override walk(snap: RoundSnapshot, dt: number, to: At, dash: boolean, ways: Nav | null): Input {
    const out = super.walk(snap, dt, to, dash, ways);
    // Slow in the air is not stuck.
    if (!this.leap && snap.q?.find((r) => r[0] === this.slot)?.[2] !== 0) this.want = null;
    return out;
  }

  /* ---------- eyes and ears ---------- */

  private sense(snap: RoundSnapshot, at: At, aim: number): void {
    for (const m of this.marks.values()) m.ago++;
    if (this.noise && ++this.noise.ago > 150) this.noise = null;
    const eye: At = [at[0], at[1], at[2] + EYES];
    for (const r of snap.p) {
      const q = snap.q!.find((c) => c[0] === r[0]);
      if (r[0] === this.slot) continue;
      if (!q || q[9] > 0 || r[10] & 2) {
        this.marks.delete(r[0]);
        continue;
      }
      const there: At = [r[1] / 100, r[2] / 100, q[1] / 100];
      const d = Math.hypot(there[0] - at[0], there[1] - at[1], there[2] - at[2]);
      let m = this.marks.get(r[0]);
      // Looking costs something, so everybody gets looked at five times a second and not thirty.
      if ((this.n + r[0]) % 6 === 0) {
        const off = Math.abs(((Math.atan2(there[1] - at[1], there[0] - at[0]) - aim + Math.PI * 5) % (Math.PI * 2)) - Math.PI);
        const facing = d < 4 || off < 0.95 || !!m?.plain || this.random() < 0.22;
        const hidden = (q[8] & STATUS.unseen) !== 0 && d > 1.4;
        const plain = d < 30 && facing && !hidden && this.look(eye, [there[0], there[1], there[2] + EYES]);
        const loud = !hidden && (q[8] & STATUS.swinging) !== 0 && d < 12;
        if (plain || loud) {
          if (!m) this.marks.set(r[0], (m = { at: there, ago: 0, plain, hp: q[3], safe: false }));
          Object.assign(m, { at: there, ago: 0, plain });
        } else if (m) m.plain = false;
      } else if (m?.plain) Object.assign(m, { at: there, ago: 0 });
      if (m) Object.assign(m, { hp: q[3], safe: (r[10] & FLAG_SAFE) !== 0 });
      if (m && m.ago > 240) this.marks.delete(r[0]);
    }
    for (const e of snap.e ?? []) {
      if (e.k === 'hit' && e.p === this.slot && e.by >= 0 && e.by !== this.slot) {
        const r = snap.p.find((c) => c[0] === e.by);
        const q = snap.q!.find((c) => c[0] === e.by);
        if (r && q && !this.marks.get(e.by)?.plain) this.marks.set(e.by, { at: [r[1] / 100, r[2] / 100, q[1] / 100], ago: 0, plain: false, hp: q[3], safe: false });
      } else if ((e.k === 'hit' && e.d >= 12 && e.by !== this.slot) || e.k === 'boom') {
        const there: At = [e.x / 100, e.y / 100, (e.z ?? 0) / 100];
        if (Math.hypot(there[0] - at[0], there[1] - at[1]) < 20) this.noise = { at: there, ago: 0 };
      }
    }
    this.lonely = [...this.marks.values()].some((m) => m.plain) ? 0 : this.lonely + 1;
  }

  /* ---------- what now ---------- */

  private decide(at: At, w: WeaponId | null, ill: number, gear: readonly Lying[], toys: readonly Toy[], dt: number, ways: Nav | null): [At, boolean] {
    const far = (p: At) => Math.hypot(p[0] - at[0], p[1] - at[1]) + Math.abs(p[2] - at[2]) * 2.2;
    const nerve = NERVE[this.slot % 8]!;
    const [near, reach] = (w && RANGE[w]) || REACH;
    let foe: Mark | null = null;
    let least = Infinity;
    for (const m of this.marks.values()) {
      const cost = (far(m.at) + (m.plain ? 0 : 3 + m.ago / 40)) * (0.45 + (0.55 * m.hp) / this.most) + (m.safe ? 9 : 0);
      if (cost < least) [least, foe] = [cost, m];
    }
    const gap = foe ? far(foe.at) : Infinity;
    const close = !!foe?.plain && gap < 5.5;
    const winning = !!foe && foe.hp < (1 - ill) * this.most * nerve;

    // Somebody is standing where something could be made to happen.
    if (this.whim && (this.whim.left -= dt) <= 0) this.whim = null;
    if (!this.whim && this.n % 5 === 0 && this.n > this.bored) {
      for (const toy of toys) {
        const area = areaOf(toy);
        if (!area || far([toy.x, toy.y, toy.z]) > 7) continue;
        const under = [...this.marks.values()].some((m) => m.plain && area(m.at[0], m.at[1], m.at[2])) && !area(...at);
        if (under && gap > 3 && this.random() < 0.25) this.whim = { toy, left: 2.6 };
        // And now and then only to see.
        else if (!foe && this.random() < 0.002) this.whim = { toy, left: 4 };
      }
      if (this.whim) this.bored = this.n + 300 + Math.floor(this.random() * 300);
    }
    if (this.whim) return this.off('lever', [this.whim.toy.x, this.whim.toy.y, this.whim.toy.z], false);

    // Losing, or in a bad way with nobody about. Then bare wings, and something to put in them.
    const walk = (p: At) => (ways ? ways.far(at, p) : far(p));
    if (this.errand && (--this.errand.left <= 0 || far(this.errand.to) < 0.5 || !this.still(this.errand, gear))) this.errand = null;
    if (this.errand) {
      this.stood = Math.hypot(this.errand.to[0] - at[0], this.errand.to[1] - at[1]) < 0.95 && Math.abs(this.errand.to[2] - at[2]) < 0.6 ? this.stood + 1 : 0;
      if (this.stood > 24 && this.errand.what === 'arm') this.shun(this.errand.to, 600);
    }
    const poorly = ill > 0.75 ? !(gap < 2.5 && winning) : ill > 0.55 ? gap > 5 && !winning : ill > 0.3 && !(foe && gap < 14);
    const bare = !w && !(close && (winning || gap < 2.2));
    if (this.errand && !(this.errand.what === 'heal' ? poorly : bare)) this.errand = null;
    if (poorly && this.errand?.what !== 'heal') {
      let [best, to] = [ill > 0.6 ? 32 : ill > 0.45 ? 18 : 9, null as At | null];
      for (const [, kind, x, y, z, wait] of this.menu) {
        const p: At = [x / 100, y / 100, z / 100];
        if (wait > 9000 || far(p) > best + 8) continue;
        const d = walk(p) + Math.max(0, wait / 1000 - walk(p) / 5) * 3 - (kind === 1 && ill > 0.6 ? 8 : 0);
        if (d < best) [best, to] = [d, p];
      }
      if (to) this.errand = { what: 'heal', to, left: 240 };
    }
    if (bare && !this.errand) {
      let [best, to] = [30, null as At | null];
      for (const [x, y, z = 0] of gear) {
        const p: At = [x, y, z];
        if (far(p) > best + 8 || this.shunned.some((q) => q.until > this.n && Math.hypot(q.at[0] - x, q.at[1] - y) < 0.8)) continue;
        const d = walk(p);
        if (d < best) [best, to] = [d, p];
      }
      if (to) this.errand = { what: 'arm', to, left: 240 };
    }
    if (this.errand) return this.off(this.errand.what, this.errand.to, close && this.random() < 0.05);
    if (this.wares && w && !foe?.plain) {
      const mine = this.worth(w);
      const there = this.wares();
      if (this.trade && (--this.trade.left <= 0 || !there.some((q) => this.worth(q.id) > mine && Math.hypot(q.at[0] - this.trade!.to[0], q.at[1] - this.trade!.to[1]) < 0.8))) this.trade = null;
      if (!this.trade && this.n % 15 === 0) {
        let [best, to] = [0, null as At | null];
        for (const q of there) {
          const more = this.worth(q.id) - mine;
          if (more <= 0 || this.shunned.some((s) => s.until > this.n && Math.hypot(s.at[0] - q.at[0], s.at[1] - q.at[1]) < 0.8)) continue;
          // So many tiles for each step better.
          const gain = more * 9 - walk(q.at);
          if (gain > best) [best, to] = [gain, q.at];
        }
        if (to) this.trade = { to, left: 260 };
      }
      if (this.trade) return this.off('trade', this.trade.to, false);
    } else this.trade = null;
    if (foe?.plain) {
      this.beat = this.noise = null;
      // The long way round, for the kind of owl that does that, and only from far enough away to bother.
      if (!this.round && gap > 9 && gap > reach && this.random() < SLY[this.slot % 8]! * 0.03) this.round = { to: this.beside(foe.at, at), left: 90 };
      if (this.round && gap > 5 && --this.round.left > 0 && far(this.round.to) > 1.2) return this.off('flank', this.round.to, false);
      this.round = null;
      const level = Math.abs(foe.at[2] - at[2]);
      const flat = Math.hypot(foe.at[0] - at[0], foe.at[1] - at[1]);
      if (flat > reach * 0.85 || level > (w && RANGE[w] ? 6 : 1.2)) return this.off('fight', foe.at, gap > 2.4 && gap < 6 && this.random() < 0.06);
      // In range. Keep moving: across them, in when there is room, and out when there is not.
      if (--this.turnIn <= 0) [this.side, this.turnIn] = [this.random() < 0.5 ? -1 : 1, 14 + Math.floor(this.random() * 30)];
      const a = Math.atan2(at[1] - foe.at[1], at[0] - foe.at[0]) + this.side * (flat > 3 ? 0.35 : 0.8);
      const r = Math.max(0.7, flat < near ? near + 1 : Math.min(flat, reach * 0.7));
      return this.off('fight', [foe.at[0] + Math.cos(a) * r, foe.at[1] + Math.sin(a) * r, at[2]], flat < near * 0.6 && this.random() < 0.05);
    }
    this.round = null;
    if (foe && far(foe.at) > 1.6) return this.off('chase', foe.at, false);
    if (foe) this.forgetAt(foe);
    if (this.noise && far(this.noise.at) > 3) return this.off('noise', this.noise.at, false);
    this.noise = null;
    return this.off('patrol', this.rounds(at, far), false);
  }
  private shun(at: At, ticks: number): void {
    this.shunned.push({ at, until: this.n + ticks });
    if (this.shunned.length > 6) this.shunned.shift();
    this.errand = null;
    this.stood = 0;
  }
  /** Is what it is fetching still there to be fetched? */
  private still(e: { what: 'heal' | 'arm'; to: At }, gear: readonly Lying[]): boolean {
    if (e.what === 'arm') return gear.some(([x, y, z = 0]) => Math.hypot(x - e.to[0], y - e.to[1]) + Math.abs(z - e.to[2]) < 0.8);
    return this.menu.some(([, , x, y, , wait]) => Math.hypot(x / 100 - e.to[0], y / 100 - e.to[1]) < 0.5 && wait < 9000);
  }
  /** Not where they were any more. */
  private forgetAt(foe: Mark): void {
    for (const [slot, m] of this.marks) if (m === foe) this.marks.delete(slot);
  }
  private off(mood: Mood, to: At, dash: boolean): [At, boolean] {
    this.mood = mood;
    return [to, dash];
  }
  /** Off to one side of somebody. The route finder turns it into somewhere that exists. */
  private beside(foe: At, at: At): At {
    const a = Math.atan2(at[1] - foe[1], at[0] - foe[0]) + (this.random() < 0.5 ? -1 : 1) * (1.2 + this.random() * 0.8);
    return [foe[0] + Math.cos(a) * 5, foe[1] + Math.sin(a) * 5, foe[2]];
  }

  /** Where the platforms are, the good one first. Nobody has to find them twice. */
  pads: readonly At[] | null = null;
  /** Nobody about. Do the rounds: platforms and pizza, whichever has gone longest without a visit and is not too far. */
  private rounds(at: At, far: (p: At) => number): At {
    if (this.beat && --this.beat.left > 0 && far(this.beat.to) > 1.4) return this.beat.to;
    if (this.beat) this.been.set(String(this.beat.to), this.n);
    const places: At[] = [...(this.pads ?? []), ...this.menu.filter((s) => s[0] < 100).map((s): At => [s[2] / 100, s[3] / 100, s[4] / 100])];
    let best: At = [at[0], at[1], at[2]];
    let top = -Infinity;
    places.forEach((p, i) => {
      const n = (Math.min(1200, this.n - (this.been.get(String(p)) ?? -1200)) / 300) * (i === 0 ? 1 + GREED[this.slot % 8]! : 1) * (0.6 + this.random() * 0.8) - far(p) * 0.09;
      if (n > top) [top, best] = [n, p];
    });
    this.beat = { to: best, left: 330 };
    return best;
  }
}
