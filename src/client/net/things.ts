import { MAPS, type StreetMap } from '../../shared/sim/chaos/maps.ts';
import { CARGO, LOAD_ID, loadSolid, MOODS } from '../../shared/sim/chaos/cargo.ts';
import { TAKE } from '../../shared/sim/chaos/reach.ts';
import { blocks, carried, footprint, layoutSolids, type Line, movers, THING_KINDS, type ThingKind, thingSpec } from '../../shared/sim/chaos/things.ts';
import { TICK_DT } from '../../shared/constants.ts';
import type { Solid } from '../../shared/sim/arena.ts';
import { footing } from '../../shared/sim/ground.ts';
import { THING_STATE, type ThingRow } from '../../shared/sim/round.ts';

export interface ThingView {
  id: number;
  kind: ThingKind;
  x: number;
  y: number;
  z: number;
  a: number;
  fixed: boolean;
  broken: boolean;
  dented: boolean;
  thrown: boolean;
  giant: boolean;
  burning?: boolean;
  /** Carrying current. Do not lean on it. */
  live?: boolean;
  floating?: boolean;
  /** Has eyes, and is using them. */
  alive?: boolean;
  alarm?: boolean;
  /** What sort of mood it is in, for the few things that have moods (scrap.ts). */
  mode?: number;
  /** The height of whatever is under it, for things that can move. Left out means the road. */
  ground?: number;
  /** Seconds left on the fuse, 0 when unlit. */
  fuse: number;
  /** Seconds before it is gone, by the server's clock, for a weapon that somebody left behind. Left out for everything else. */
  left?: number;
  /** Tiles per second as drawn, for skid marks and spin. */
  vx: number;
  vy: number;
}
interface Sample {
  n: number;
  x: number;
  y: number;
  z: number;
  a: number;
}
interface Track {
  id: number;
  kind: ThingKind;
  samples: Sample[];
  state: number;
  fuse: number;
  fuseAt: number;
  goneAt: number;
  /** How many goes are in it, and the server time it stops being there. Free-for-all's weapons only. */
  uses: number;
  until: number;
}
/** A weapon on the street as the server last said, for asking whether it can be had. */
export interface Arm {
  id: number;
  kind: ThingKind;
  x: number;
  y: number;
  z: number;
  uses: number;
  giant: boolean;
  /** Not in the air, not lit, not on its way anywhere. */
  still: boolean;
  /** Seconds left, or null if nobody is counting. */
  left: number | null;
}
const SNAP_MS = 1000 / 15;

/**
 * The street as this client knows it. The server only mentions things that
 * changed, so each one keeps its own short history to be drawn from.
 */
export class ThingStore {
  private readonly tracks = new Map<number, Track>();
  map: StreetMap = MAPS.corner;
  solids: Solid[] = layoutSolids(() => 'ok');
  /** Which way the belts are going, if anybody has ever turned them round. */
  line: Line | null = null;
  /** The round tick of the last word about the load. */
  private loadAt = 0;

  reset(map: StreetMap = this.map): void {
    this.map = map;
    this.tracks.clear();
    this.line = null;
    map.layout.forEach((p, id) => {
      const s = { n: 0, x: p.x, y: p.y, z: p.z ?? 0, a: 0 };
      this.tracks.set(id, { id, kind: p.kind, samples: [s], state: p.fixed ? THING_STATE.fixed : 0, fuse: 0, fuseAt: 0, goneAt: Infinity, uses: 0, until: Infinity });
    });
    this.solids = layoutSolids(() => 'ok', map.layout);
  }

  /** Everything that is somewhere else every tick: floors on the clock, what rides on the belts, and whatever is on the end of the crane. */
  moving(tick: number): Solid[] {
    const out = movers(this.map.layout, tick, this.line);
    const at = this.map.gigs?.cargo;
    const load = at && this.tracks.get(LOAD_ID);
    const s = load?.samples.at(-1);
    if (!at || !load || !s) return out;
    const mood = MOODS[load.state >> 10] ?? 'up';
    const solid = loadSolid(at, mood === 'wind' ? Math.min(at.z, s.z + CARGO.up * TICK_DT * Math.max(0, tick - this.loadAt)) : s.z, mood);
    if (solid) out.push(solid);
    return out;
  }

  apply(rows: readonly ThingRow[], gone: readonly number[], n: number, full: boolean, tick = 0): void {
    if (full) {
      for (const [id] of this.tracks) if (id >= this.map.layout.length && !rows.some((r) => r[0] === id)) this.tracks.delete(id);
    }
    let street = full;
    for (const [id, kind, x, y, z, a, state, fuse, uses = 0, left] of rows) {
      let t = this.tracks.get(id);
      const s: Sample = { n, x: x / 100, y: y / 100, z: z / 100, a: a / 100 };
      if (!t && state & THING_STATE.fixed) street = true;
      if (!t) this.tracks.set(id, (t = { id, kind: THING_KINDS[kind]!, samples: [], state, fuse: 0, fuseAt: 0, goneAt: Infinity, uses, until: Infinity }));
      if (id === LOAD_ID) this.loadAt = tick;
      const last = t.samples.at(-1);
      // It sat still for a while: start the move from just now, not from then.
      if (last && n - last.n > SNAP_MS * 1.6) t.samples = [{ ...last, n: n - SNAP_MS }];
      t.samples.push(s);
      if (t.samples.length > 9) t.samples.shift();
      // The cash van is not part of the street until it stops in the middle of it.
      if (t.state !== state && (id < this.map.layout.length || (t.state ^ state) & THING_STATE.fixed)) street = true;
      t.state = state;
      t.goneAt = Infinity;
      t.fuse = fuse / 1000;
      t.fuseAt = n;
      t.uses = uses;
      t.until = left === undefined ? Infinity : n + left;
    }
    for (const id of gone) {
      const t = this.tracks.get(id);
      if (t) t.goneAt = full ? 0 : n;
      if (id < this.map.layout.length || (t && t.state & THING_STATE.fixed)) street = true;
    }
    if (street) {
      this.solids = layoutSolids((id) => {
        const t = this.tracks.get(id);
        if (!t || t.goneAt < Infinity || !(t.state & THING_STATE.fixed) || this.strayed(t)) return 'gone';
        return t.state & THING_STATE.broken ? 'broken' : 'ok';
      }, this.map.layout);
      for (const t of this.tracks.values()) {
        if ((t.id < this.map.layout.length && !this.strayed(t)) || t.goneAt < Infinity || !(t.state & THING_STATE.fixed)) continue;
        const { x, y, z } = t.samples.at(-1)!;
        if (blocks({ kind: t.kind }, (t.state & THING_STATE.broken) !== 0)) this.solids.push(footprint({ kind: t.kind, x, y, z }));
      }
    }
  }

  kindOf(id: number): ThingKind | undefined {
    return this.tracks.get(id)?.kind;
  }
  /** Every weapon that is lying about, where the server last had it, at server time t. */
  arms(t: number): Arm[] {
    const out: Arm[] = [];
    for (const [id, k] of this.tracks) {
      const s = k.samples.at(-1);
      if (!s || k.goneAt < Infinity || !thingSpec(k.kind).weapon) continue;
      const was = k.samples.at(-2);
      const v = was && t - s.n < SNAP_MS * 2 ? (Math.hypot(s.x - was.x, s.y - was.y) / Math.max(1, s.n - was.n)) * 1000 : 0;
      out.push({
        id, kind: k.kind, x: s.x, y: s.y, z: s.z, uses: k.uses, giant: (k.state & THING_STATE.giant) !== 0,
        still: k.fuse <= 0 && !(k.state & THING_STATE.thrown) && v <= TAKE.still, left: k.until === Infinity ? null : (k.until - t) / 1000,
      });
    }
    return out;
  }
  /** Bolted down again, but not where the map says. */
  private strayed(t: Track): boolean {
    const p = this.map.layout[t.id];
    const s = t.samples.at(-1);
    return !!p && !!s && Math.hypot(s.x - p.x, s.y - p.y, s.z - (p.z ?? 0)) > 0.03;
  }

  /** Everything as it stood at server time t, with the moving floors where they are at a round tick. */
  view(t: number, tick = 0): ThingView[] {
    const out: ThingView[] = [];
    const floors = this.map.tall ? [...this.solids, ...this.moving(tick)] : this.solids;
    for (const [id, k] of this.tracks) {
      if (t >= k.goneAt) {
        this.tracks.delete(id);
        continue;
      }
      const { samples } = k;
      const path = this.map.layout[id]?.path;
      if (path) {
        const p = this.map.layout[id]!;
        const m = carried(path, tick, this.line);
        out.push({ id, kind: k.kind, x: p.x + m.x, y: p.y + m.y, z: (p.z ?? 0) + m.z, a: 0, fixed: true, broken: false, dented: false, thrown: false, giant: false, fuse: 0, vx: m.vx, vy: m.vy });
        continue;
      }
      if (samples[0]!.n > t && samples.length && samples[0]!.n - t > SNAP_MS) continue; // not here yet
      let a = samples[0]!;
      let b = a;
      for (const s of samples) {
        if (s.n <= t) a = s;
        b = s;
        if (s.n >= t) break;
      }
      const span = b.n - a.n;
      const f = span > 0 ? Math.max(0, Math.min(1, (t - a.n) / span)) : 1;
      const turn = k.kind === 'taxi' || k.kind === 'dog' ? Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a)) : b.a - a.a;
      const [x, y, z] = [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f];
      const loose = (k.state & THING_STATE.fixed) === 0;
      out.push({
        id, kind: k.kind, x, y, z, a: a.a + turn * f, ...(loose && z > 0.02 ? { ground: footing(floors, x, y, z + 0.06, 0.04, 0.12).z } : {}),
        fixed: (k.state & THING_STATE.fixed) !== 0, broken: (k.state & THING_STATE.broken) !== 0, dented: (k.state & THING_STATE.dented) !== 0,
        thrown: (k.state & THING_STATE.thrown) !== 0, giant: (k.state & THING_STATE.giant) !== 0,
        burning: (k.state & THING_STATE.burning) !== 0, live: (k.state & THING_STATE.live) !== 0, floating: (k.state & THING_STATE.floating) !== 0,
        alive: (k.state & THING_STATE.alive) !== 0, alarm: (k.state & THING_STATE.alarm) !== 0, ...(k.state >> 10 ? { mode: k.state >> 10 } : {}),
        fuse: k.fuse > 0 ? Math.max(0.01, k.fuse - (t - k.fuseAt) / 1000) : 0, ...(k.until < Infinity ? { left: Math.max(0, (k.until - t) / 1000) } : {}),
        vx: span > 0 ? ((b.x - a.x) / span) * 1000 : 0, vy: span > 0 ? ((b.y - a.y) / span) * 1000 : 0,
      });
    }
    return out;
  }
}
