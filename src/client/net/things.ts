import { MAPS, type StreetMap } from '../../shared/sim/chaos/maps.ts';
import { blocks, footprint, layoutSolids, THING_KINDS, type ThingKind } from '../../shared/sim/chaos/things.ts';
import type { Solid } from '../../shared/sim/arena.ts';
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
  /** Seconds left on the fuse, 0 when unlit. */
  fuse: number;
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

  reset(map: StreetMap = this.map): void {
    this.map = map;
    this.tracks.clear();
    map.layout.forEach((p, id) => {
      const s = { n: 0, x: p.x, y: p.y, z: p.z ?? 0, a: 0 };
      this.tracks.set(id, { id, kind: p.kind, samples: [s], state: p.fixed ? THING_STATE.fixed : 0, fuse: 0, fuseAt: 0, goneAt: Infinity });
    });
    this.solids = layoutSolids(() => 'ok', map.layout);
  }

  apply(rows: readonly ThingRow[], gone: readonly number[], n: number, full: boolean): void {
    if (full) {
      for (const [id] of this.tracks) if (id >= this.map.layout.length && !rows.some((r) => r[0] === id)) this.tracks.delete(id);
    }
    let street = full;
    for (const [id, kind, x, y, z, a, state, fuse] of rows) {
      let t = this.tracks.get(id);
      const s: Sample = { n, x: x / 100, y: y / 100, z: z / 100, a: a / 100 };
      if (!t && state & THING_STATE.fixed) street = true;
      if (!t) this.tracks.set(id, (t = { id, kind: THING_KINDS[kind]!, samples: [], state, fuse: 0, fuseAt: 0, goneAt: Infinity }));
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
        const { x, y } = t.samples.at(-1)!;
        if (blocks({ kind: t.kind }, (t.state & THING_STATE.broken) !== 0)) this.solids.push(footprint({ kind: t.kind, x, y }));
      }
    }
  }

  kindOf(id: number): ThingKind | undefined {
    return this.tracks.get(id)?.kind;
  }
  /** Bolted down again, but not where the map says. */
  private strayed(t: Track): boolean {
    const p = this.map.layout[t.id];
    const s = t.samples.at(-1);
    return !!p && !!s && Math.hypot(s.x - p.x, s.y - p.y) > 0.03;
  }

  /** Everything as it stood at server time t. */
  view(t: number): ThingView[] {
    const out: ThingView[] = [];
    for (const [id, k] of this.tracks) {
      if (t >= k.goneAt) {
        this.tracks.delete(id);
        continue;
      }
      const { samples } = k;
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
      const turn = k.kind === 'taxi' ? Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a)) : b.a - a.a;
      out.push({
        id, kind: k.kind, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, a: a.a + turn * f,
        fixed: (k.state & THING_STATE.fixed) !== 0, broken: (k.state & THING_STATE.broken) !== 0, dented: (k.state & THING_STATE.dented) !== 0,
        thrown: (k.state & THING_STATE.thrown) !== 0, giant: (k.state & THING_STATE.giant) !== 0,
        burning: (k.state & THING_STATE.burning) !== 0, live: (k.state & THING_STATE.live) !== 0, floating: (k.state & THING_STATE.floating) !== 0,
        alive: (k.state & THING_STATE.alive) !== 0, alarm: (k.state & THING_STATE.alarm) !== 0,
        fuse: k.fuse > 0 ? Math.max(0.01, k.fuse - (t - k.fuseAt) / 1000) : 0,
        vx: span > 0 ? ((b.x - a.x) / span) * 1000 : 0, vy: span > 0 ? ((b.y - a.y) / span) * 1000 : 0,
      });
    }
    return out;
  }
}
