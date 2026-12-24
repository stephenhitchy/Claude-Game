import { TICK_DT } from '../../shared/constants.ts';
import type { Snapshot } from '../../shared/protocol.ts';
import { makeBody, stepBody, type Body, type Input } from '../../shared/sim/movement.ts';
import { FLAG_AWAY, FLAG_SAFE, type LootRow, type PlayerRow, type RoundEvent, type TaxiRow } from '../../shared/sim/round.ts';
import { ServerClock } from './clock.ts';

export interface OwlView {
  slot: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  dash: boolean;
  stun: boolean;
  safe: boolean;
  away: boolean;
  score: number;
  /** 0-1, how much of the dash cooldown is left. */
  cool: number;
}
export interface WorldView {
  owls: OwlView[];
  loot: LootRow[];
  taxi: TaxiRow | null;
}

const TICK_MS = TICK_DT * 1000;
const SNAP_BEYOND = 2.5;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/**
 * Turns snapshots into something smooth to draw.
 *
 * Your own owl is predicted: inputs apply at once using the server's movement
 * code, then get replayed on top of each correction. Everyone else is drawn
 * slightly in the past, blended between two known snapshots.
 */
export class GameClient {
  readonly clock = new ServerClock();
  slot: number | null = null;
  round = -1;
  loot: LootRow[] = [];
  /** Rows from the newest snapshot, for the scoreboard. */
  latest: PlayerRow[] = [];
  /** Set by the app: may this device move an owl right now? */
  playing = false;
  readInput: () => Input = () => ({ x: 0, y: 0, dash: false });
  sendInput: (s: number, i: Input) => void = () => {};
  onEvents: (e: RoundEvent[]) => void = () => {};

  private buf: Snapshot[] = [];
  private seq = 0;
  private pending: Array<{ s: number; i: Input }> = [];
  private body: Body | null = null;
  private prev: Body | null = null;
  private errX = 0;
  private errY = 0;
  private acc = 0;
  private late = 60;
  private lateDev = 20;
  private renderLag = 140;

  /** Forget the round, e.g. on a new connection. Sequence numbers restart too. */
  reset(): void {
    this.buf = [];
    this.pending = [];
    this.body = this.prev = null;
    this.loot = [];
    this.latest = [];
    this.round = -1;
    this.seq = 0;
    this.errX = this.errY = 0;
    this.acc = 0;
  }

  onSnapshot(s: Snapshot, now = Date.now()): void {
    if (s.r < this.round) return;
    if (s.r > this.round) {
      const clean = s.r;
      this.reset();
      this.round = clean;
    }
    const newest = this.buf.at(-1);
    if (newest && s.k < newest.k) return;
    this.buf.push(s);
    if (this.buf.length > 40) this.buf.shift();
    if (s.l) this.loot = s.l;
    this.latest = s.p;

    // Learn how late snapshots tend to arrive, and draw others that far back.
    const late = this.clock.now(now) - s.n;
    this.lateDev += (Math.abs(late - this.late) - this.lateDev) * 0.08;
    this.late += (late - this.late) * 0.08;

    this.reconcile(s);
    if (s.e) this.onEvents(s.e);
  }

  private reconcile(s: Snapshot): void {
    const row = this.slot === null ? undefined : s.p.find((r) => r[0] === this.slot);
    if (!row) {
      this.body = null;
      return;
    }
    const truth = toBody(row);
    const ack = s.a?.find((a) => a[0] === this.slot)?.[1] ?? -1;
    this.pending = this.pending.filter((p) => p.s > ack);
    for (const p of this.pending) stepBody(truth, p.i, TICK_DT);
    if (this.body) {
      // Glide to the corrected spot instead of jumping, unless it is far away.
      const dx = this.body.x - truth.x;
      const dy = this.body.y - truth.y;
      const jump = Math.hypot(dx + this.errX, dy + this.errY) > SNAP_BEYOND;
      this.errX = jump ? 0 : this.errX + dx;
      this.errY = jump ? 0 : this.errY + dy;
      if (this.prev && !jump) {
        this.prev.x -= dx;
        this.prev.y -= dy;
      } else this.prev = { ...truth };
    } else this.prev = { ...truth };
    this.body = truth;
  }

  /** Advance prediction. Call every animation frame. */
  update(dtMs: number): void {
    this.renderLag += (clamp(this.late + this.lateDev * 2.5 + 72, 90, 450) - this.renderLag) * Math.min(1, dtMs / 400);
    const k = Math.exp(-dtMs / 90);
    this.errX *= k;
    this.errY *= k;
    if (!this.playing || !this.body) {
      this.acc = 0;
      return;
    }
    this.acc = Math.min(this.acc + dtMs, TICK_MS * 6);
    while (this.acc >= TICK_MS) {
      this.acc -= TICK_MS;
      const i = this.readInput();
      const s = this.seq++;
      this.pending.push({ s, i });
      if (this.pending.length > 90) this.pending.shift();
      this.prev = { ...this.body };
      stepBody(this.body, i, TICK_DT);
      this.sendInput(s, i);
    }
  }

  view(now = Date.now()): WorldView {
    const t = this.clock.now(now) - this.renderLag;
    let a = this.buf[0];
    let b = a;
    for (const s of this.buf) {
      if (s.n <= t) a = s;
      if (s.n >= t) {
        b = s;
        break;
      }
      b = s;
    }
    if (!a || !b) return { owls: [], loot: this.loot, taxi: null };
    const f = b.n > a.n ? clamp((t - a.n) / (b.n - a.n), 0, 1) : 1;
    const owls = b.p.map((r) => this.owlView(a!.p.find((q) => q[0] === r[0]) ?? r, r, f));
    let taxi: TaxiRow | null = b.c ?? a.c ?? null;
    if (a.c && b.c && a.c[1] === b.c[1]) taxi = [b.c[0], b.c[1], b.c[2], a.c[3] + (b.c[3] - a.c[3]) * f];
    return { owls, loot: this.loot, taxi };
  }

  private owlView(p: PlayerRow, q: PlayerRow, f: number): OwlView {
    const flags = q[10];
    const v: OwlView = {
      slot: q[0],
      x: (p[1] + (q[1] - p[1]) * f) / 100,
      y: (p[2] + (q[2] - p[2]) * f) / 100,
      vx: q[3] / 100,
      vy: q[4] / 100,
      a: lerpAngle(p[5] / 100, q[5] / 100, f),
      dash: q[6] > 0,
      stun: q[8] > 0,
      safe: (flags & FLAG_SAFE) !== 0,
      away: (flags & FLAG_AWAY) !== 0,
      score: q[9],
      cool: q[7] / 1800,
    };
    if (q[0] === this.slot && this.body && this.prev) {
      const m = this.playing ? this.acc / TICK_MS : 1;
      const now = this.body;
      v.x = this.prev.x + (now.x - this.prev.x) * m + this.errX;
      v.y = this.prev.y + (now.y - this.prev.y) * m + this.errY;
      v.vx = now.vx;
      v.vy = now.vy;
      v.a = now.a;
      v.dash = now.dash > 0;
      v.stun = now.stun > 0;
      v.cool = now.cool / 1.8;
      v.score = this.latest.find((r) => r[0] === this.slot)?.[9] ?? v.score;
    }
    return v;
  }

  /** For tests: how far the drawn owl sits from the predicted truth. */
  get correction(): number {
    return Math.hypot(this.errX, this.errY);
  }
}

function toBody(r: PlayerRow): Body {
  const b = makeBody(r[1] / 100, r[2] / 100, r[5] / 100);
  b.vx = r[3] / 100;
  b.vy = r[4] / 100;
  b.dash = r[6] / 1000;
  b.cool = r[7] / 1000;
  b.stun = r[8] / 1000;
  return b;
}

function lerpAngle(a: number, b: number, f: number): number {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * f;
}
